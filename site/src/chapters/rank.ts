/**
 * Inside a rank: how its threads share the work of one layer, and when the ranks talk
 * to each other.  Every step is a script of beats that follows the engine's own order
 * of work for one written token.  Pure functions of the state.
 */
import { Box3 } from "three";
import { GIB, MODELS, crossingBytes, layoutOf, partialBytes, weightBytes, type Layout } from "../engine/plan";
import { CORES_PER_TILE, CORE_TOP, SUM, coreCentre, sideX, sideZ, socketX } from "../scene/layout";
import { addRoute, signalRoute, upiRoute, writeRoute } from "../scene/routes";
import type { SocketLook } from "../scene/socket";
import type { Beat, Label, SceneView } from "../scene/stage";
import { allTiles, type Flow, type Signal } from "../scene/traffic";
import type { Sums } from "../scene/vectors";
import type { State, Step } from "../state";
import { S0, V, base, idleLook, pick, range, type Control, type PanelView, type Stat, type Table, type View } from "../view";

const M = MODELS["8b"];
const number = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });
const fine = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });
const KIB = 2 ** 10;

/** The engine wakes a team in groups of this size (LLAMA_TEAM_FANOUT). */
export const FANOUT = 8;

/** The parts of one layer in the order of work; the ranks meet in two of them. */
export const PARTS_OF_LAYER = [
  { name: "Q K V", meets: false }, { name: "Attention", meets: false }, { name: "Wo", meets: false },
  { name: "Add up", meets: true }, { name: "W1 W3", meets: false }, { name: "W2", meets: false }, { name: "Add up", meets: true },
] as const;
const [QKV, ATTENTION, WO, ADD, FFN, W2, ADD_AGAIN] = range(PARTS_OF_LAYER.length);

const SOURCES = {
  team: "TinyLlama.c, src/system/workers.c: team_run, worker_main",
  layer: "TinyLlama.c, src/model/tp.c: forward_q8, project_reduce_fn",
  sum: "TinyLlama.c, src/system/workers.c: exchange_reduce_two_level_flags, exchange_reduce_add_flags",
  design: "TinyLlama.c, docs/research/snc4-design.md, section 4.4; docs/architecture.md, sections 6 and 8",
};

/* ---- Who is where -------------------------------------------------------------- */

const everyRank = (l: Layout) => range(l.ranks);
const socketOf = (l: Layout, r: number) => Math.floor(r / l.perSocket);
const coreOf = (l: Layout, r: number, thread: number) =>
  ({ socket: socketOf(l, r), index: (r % l.perSocket) * CORES_PER_TILE + thread });
/** The rank and thread that run on a core. */
const threadOn = (l: Layout, socket: number, index: number) =>
  ({ r: socket * l.perSocket + Math.floor(index / l.coresPerRank), thread: index % l.coresPerRank });
const slice = (l: Layout, r: number, j: number, along = 0) => ({ perSocket: l.perSocket, rank: r, slice: j, along });
/** Threads that the leader wakes itself; the others hear it from the head of their group. */
export const wokenBy = (thread: number) => (thread < FANOUT || thread % FANOUT === 0 ? 0 : thread - (thread % FANOUT));

type Work = ReturnType<SocketLook["cores"]>;
/** Cores by rank and thread; ranks beyond `who` stay idle. */
const cores = (l: Layout, who: number[], work: (thread: number, r: number) => Work): Beat["cores"] => (socket) => (index) => {
  const { r, thread } = threadOn(l, socket, index);
  return who.includes(r) ? work(thread, r) : null;
};

/* ---- The state of the sum ------------------------------------------------------- */

const NOTHING: Sums = () => 0;
const own = (l: Layout, who = everyRank(l)): Sums => (r) => (who.includes(r) ? 1 / l.ranks : 0);
/** The rank's own slice holds its socket's sum, the other slices only what the rank computed itself. */
const inSocket = (l: Layout): Sums => (r, j) => (j === r % l.perSocket ? l.perSocket / l.ranks : 1 / l.ranks);
const ownWhole = (l: Layout): Sums => (r, j) => (j === r % l.perSocket ? 1 : 1 / l.ranks);
const WHOLE: Sums = () => 1;

/* ---- Beats ----------------------------------------------------------------------- */

const beat = (part: number, seconds: number, caption: string, change: Partial<Beat> & Pick<Beat, "cores" | "sums">): Beat =>
  ({ part, seconds, caption, flows: [], signals: [], upi: false, ...change });

/** Weights or KV cache, from a rank's own memory to all of its threads.  For the path, not the rate. */
function reads(l: Layout, who: number[], kv: boolean): Flow[] {
  return who.map((r) => {
    const socket = socketOf(l, r);
    const tile = r % l.perSocket;
    return {
      gbs: l.perSocket === 1 ? 110 : 50, tier: "hbm", kv, from: l.perSocket === 1 ? allTiles(socket) : [{ socket, tile }],
      to: () => coreOf(l, r, pick(l.coresPerRank)),
    };
  });
}

function wake(l: Layout, who: number[], part: number, sums: Sums): Beat[] {
  const team = range(l.coresPerRank);
  const direct = team.filter((t) => t > 0 && wokenBy(t) === 0);
  const passed = team.filter((t) => wokenBy(t) > 0);
  const hop = (r: number, from: number, to: number): Signal =>
    ({ path: signalRoute(coreOf(l, r, from), coreOf(l, r, to)), at: 0.1, seconds: 0.8 });
  const last = l.coresPerRank - 1;
  const heads = l.perSocket === 1 ? "Threads 8, 16, 24, 32, 40 and 48 pass it on" : `Thread 8 passes it on to threads 9 to ${last}`;
  return [
    beat(part, 1.5, "Thread 0 prepares the input alone; the others wait", { sums, cores: cores(l, who, (t) => (t ? null : "shown")) }),
    beat(part, 1, l.perSocket === 1 ? "It announces the job to 13 threads" : "It announces the job to threads 1 to 8",
      { sums, still: true, cores: cores(l, who, (t) => (t ? null : "shown")), signals: who.flatMap((r) => direct.map((t) => hop(r, 0, t))) }),
    beat(part, 1, heads, { sums, cores: cores(l, who, (t) => (t === 0 ? "shown" : wokenBy(t) ? null : "busy")),
      signals: who.flatMap((r) => passed.map((t) => hop(r, wokenBy(t), t))) }),
    beat(part, 1.6, `All ${l.coresPerRank} threads are at work, also thread 0`, { sums, cores: cores(l, who, (t) => (t ? "busy" : "shown")) }),
  ];
}

/** Wo or W2: each thread writes its rows of the rank's partial sum, and flags them. */
function project(l: Layout, who: number[], part: number, name: string, seconds: number): Beat[] {
  const team = l.coresPerRank;
  const alone = l.ranks === 1;
  const early = (t: number) => t % 3 !== 1;
  const write = (some: (t: number) => boolean): Signal[] => who.flatMap((r) => range(team).filter(some).map((t) => {
    const at = ((t + 0.5) / team) * l.perSocket;
    const j = Math.floor(at);
    return { path: writeRoute(coreOf(l, r, t), slice(l, r, j, (at - j) * 2 - 1)), at: 0.05 + (t % 4) * 0.06, seconds: 0.9 };
  }));
  return [
    beat(part, seconds, alone ? `${name}: one rank holds all columns` : `${name}: every rank holds only its own columns`,
      { sums: NOTHING, flows: reads(l, who, false), cores: cores(l, who, () => "hbm") }),
    beat(part, 1.2, alone ? "Each thread adds its rows straight to the result" : "Each thread writes its rows of the rank’s partial sum",
      { sums: NOTHING, still: true, cores: cores(l, who, (t) => (early(t) ? "done" : "hbm")), signals: write(early) }),
    beat(part, 1.2, alone ? "The result is complete: there is no other rank" : "Then it raises a flag: my rows are ready",
      { sums: own(l, who), cores: cores(l, who, () => "done"), signals: write((t) => !early(t)) }),
  ];
}

const pairs = (l: Layout) => everyRank(l).flatMap((r) => range(l.perSocket).filter((m) => m !== r % l.perSocket)
  .map((m) => ({ r, j: r % l.perSocket, m, peer: socketOf(l, r) * l.perSocket + m })));

function addInSocket(l: Layout, part: number): Beat[] {
  const all = everyRank(l);
  if (l.perSocket === 1) {
    return [beat(part, 2.4, l.ranks === 1 ? "One rank in all: nothing to add" : "One rank per socket: nothing to add inside",
      { sums: own(l), still: true, cores: cores(l, all, () => "done") })];
  }
  const signals = pairs(l).flatMap(({ r, j, m, peer }) => range(2).map((k): Signal => ({
    path: addRoute(slice(l, peer, j, k - 0.5), coreOf(l, r, (m * 4 + k * 7) % CORES_PER_TILE), slice(l, r, j, k - 0.5)),
    at: 0.05 + k * 0.3, seconds: 1.9,
  })));
  return [
    beat(part, 2.3, "Each rank adds up one quarter for its whole socket", { sums: own(l), still: true, signals, cores: cores(l, all, () => "busy") }),
    beat(part, 1.2, l.sockets === 1 ? "That quarter is complete" : "That quarter now holds 4 of the 8 partial sums",
      { sums: inSocket(l), cores: cores(l, all, () => "busy") }),
  ];
}

function addAcross(l: Layout, part: number): Beat[] {
  const all = everyRank(l);
  if (l.sockets === 1) {
    return [beat(part, 2.4, "One socket: nothing crosses", { sums: inSocket(l), still: true, cores: cores(l, all, () => "done") })];
  }
  const each = l.perSocket === 1 ? 12 : 4;
  const signals = all.flatMap((r) => range(each).map((k): Signal => {
    const j = r % l.perSocket;
    const along = ((k + 0.5) / each) * 2 - 1;
    const other = (r + l.perSocket) % l.ranks;
    return { path: upiRoute(slice(l, r, j, along), slice(l, other, j, along), l.perSocket === 1 ? k % 4 : j), at: (k * 0.8) / each, seconds: 2.4 };
  }));
  return [
    beat(part, 3.2, l.perSocket === 1 ? "Each socket reads the other’s partial sum" : "Each rank swaps its quarter with its partner in the other socket",
      { sums: inSocket(l), still: true, upi: true, signals, cores: cores(l, all, () => "busy") }),
    beat(part, 1.3, l.perSocket === 1 ? "Both sockets hold the same complete result" : "The quarters are complete, and the links rest",
      { sums: ownWhole(l), cores: cores(l, all, () => "busy") }),
  ];
}

function copyBack(l: Layout, part: number): Beat[] {
  if (l.perSocket === 1) return [];
  const all = everyRank(l);
  const signals = pairs(l).flatMap(({ r, m, peer }) => range(2).map((k): Signal => ({
    path: addRoute(slice(l, peer, m, k - 0.5), coreOf(l, r, (m * 4 + k * 7) % CORES_PER_TILE), slice(l, r, m, k - 0.5)),
    at: 0.05 + k * 0.3, seconds: 1.9,
  })));
  return [
    beat(part, 2.3, "Each rank copies the three quarters it lacks", { sums: ownWhole(l), still: true, signals, cores: cores(l, all, () => "busy") }),
    beat(part, 1.2, "All ranks hold the same complete result", { sums: WHOLE, cores: cores(l, all, () => "busy") }),
  ];
}

/** Every thread reports to its leader, who then goes on with the next job. */
function join(l: Layout, who: number[], part: number): Beat[] {
  const signals = who.flatMap((r) => range(l.coresPerRank).slice(1).map((t): Signal =>
    ({ path: signalRoute(coreOf(l, r, t), coreOf(l, r, 0)), at: 0.1 + (t % 5) * 0.08, seconds: 0.9 })));
  return [
    beat(part, 1.5, "Every thread reports to thread 0: done", { sums: WHOLE, still: true, signals, cores: cores(l, who, (t) => (t ? "done" : "shown")) }),
    beat(part, 1, "Thread 0 goes on to the next job", { sums: WHOLE, cores: cores(l, who, (t) => (t ? null : "shown")) }),
  ];
}

function layer(l: Layout): Beat[] {
  const all = everyRank(l);
  const alone = (part: number, caption: string) =>
    beat(part, 0.8, caption, { sums: WHOLE, cores: cores(l, all, (t) => (t ? null : "shown")) });
  const read = (part: number, caption: string, kv = false) =>
    beat(part, 2, caption, { sums: WHOLE, flows: reads(l, all, kv), cores: cores(l, all, () => "hbm") });
  const meet = (part: number) => [
    ...(l.perSocket > 1 ? addInSocket(l, part) : []), ...(l.sockets > 1 ? addAcross(l, part) : []), ...copyBack(l, part),
    ...(l.ranks === 1 ? addInSocket(l, part) : []),
  ];
  return [
    alone(QKV, "In every rank, thread 0 prepares the input"),
    read(QKV, "Q, K, V: each rank computes its own attention heads"),
    read(ATTENTION, "Attention: each rank reads only its own KV cache", true),
    ...project(l, all, WO, "Wo", 1.4), ...meet(ADD),
    alone(FFN, "In every rank, thread 0 prepares the next input"),
    read(FFN, "W1 and W3: the largest share of the weights"),
    ...project(l, all, W2, "W2", 1.6), ...meet(ADD_AGAIN),
  ];
}

export function beatsOf(l: Layout, step: Step): Beat[] {
  const first = [0];
  switch (step) {
    case "wake": return wake(l, first, QKV, NOTHING);
    case "read": return [
      beat(QKV, 3, "Q, K, V: each thread reads its own rows", { sums: NOTHING, still: true, flows: reads(l, first, false), cores: cores(l, first, () => "hbm") }),
      beat(ATTENTION, 3, "Attention: the same threads read the rank’s KV cache", { sums: NOTHING, flows: reads(l, first, true), cores: cores(l, first, () => "hbm") }),
    ];
    case "part": return [...project(l, first, WO, "Wo", 2), beat(WO, 1.2, l.ranks === 1 ? "The result is complete: there is no other rank" : "What this rank has is only a part of the sum",
      { sums: own(l, first), cores: cores(l, first, () => "done") })];
    case "socket": return addInSocket(l, ADD);
    case "upi": return addAcross(l, ADD);
    case "copy": return [...copyBack(l, ADD), ...join(l, everyRank(l), ADD)];
    case "layer": return layer(l);
  }
}

/* ---- The picture ------------------------------------------------------------------ */

type Scope = "rank" | "socket" | "node";
const scopeOf = (l: Layout, step: Step): Scope => {
  if (step === "wake" || step === "read" || step === "part") return l.perSocket === 1 ? "socket" : "rank";
  if (step === "socket" || step === "copy") return "socket";
  return l.sockets === 2 ? "node" : "socket";
};
const BOXES: Record<Scope, Box3> = {
  rank: new Box3(V(S0 - 2.2, 0, -4.1), V(S0 + 0.1, SUM.h + 0.6, 0)),
  socket: new Box3(V(S0 - 2.7, 0, -4.1), V(S0 + 2.7, SUM.h + 0.4, 4.1)),
  node: new Box3(V(-7.7, 0, -4.1), V(7.7, SUM.h, 4.1)),
};

function labels(l: Layout, step: Step, scope: Scope): Label[] {
  const { perSocket } = l;
  const vector = (r: number, title: string, detail?: string): Label => {
    const tile = r % perSocket;
    const back = perSocket > 1 && sideZ(tile) < 0;
    const x = perSocket === 1 ? socketX(socketOf(l, r)) : socketX(socketOf(l, r)) + sideX(tile) * 1.07;
    return { id: `rank-${r}`, title, detail, at: V(x, back ? 0.42 + SUM.h : 0, back ? -SUM.z : SUM.z + 0.2), below: !back,
      // With both sockets in the picture, neighbours lean away from each other.
      lean: scope === "node" && perSocket > 1 ? (sideX(tile) < 0 ? 0.85 : 0.15) : 0.5 };
  };
  if (step === "wake" || step === "read" || step === "part") {
    const top = (thread: number) => coreCentre(0, thread).setY(CORE_TOP + 0.02);
    const numbers: Label[] = scope === "rank"
      ? range(CORES_PER_TILE).slice(1).map((t) => ({ id: `t-${t}`, title: String(t), at: top(t), small: true, lean: 0.5 })) : [];
    return [
      ...numbers,
      { id: "leader", title: "Thread 0", detail: "leads the team", at: top(0).add(V(-0.24, 0, 0)), lean: 1 },
      vector(0, step === "part" ? (l.ranks === 1 ? "Result" : "Partial sum of rank 0") : "Rank 0",
        step === "part" ? (l.ranks === 1 ? "complete" : `1 of ${l.ranks}`) : `${l.coresPerRank} threads, one per core`),
    ];
  }
  const ranks = everyRank(l).filter((r) => scope === "node" || socketOf(l, r) === 0);
  return [
    ...ranks.map((r) => vector(r, `Rank ${r}`)),
    ...(scope === "node" ? [{ id: "links", title: "UPI links", at: V(0, 0, 0.55), below: true }] : []),
  ];
}

function sceneOf(l: Layout, s: State): SceneView {
  const scope = scopeOf(l, s.step);
  const focus = scope === "rank";
  return {
    ...base(), dusk: true, shot: `team-${scope}-${l.sockets}`, sockets: l.sockets, box: BOXES[scope],
    direction: focus ? V(-0.12, 1.25, 1) : V(-0.06, 1.15, 1),
    clustering: s.cluster === "snc4" ? "snc4" : "quadrant",
    look: (socket) => idleLook({
      // Close up, only the rank in question keeps its colours.
      lit: (part, i) => !focus || part === "bridges"
        || (socket === 0 && (part === "cores" ? i < CORES_PER_TILE : part === "ddr" ? false : i === 0)),
    }),
    beats: beatsOf(l, s.step), vectors: { sockets: l.sockets, perSocket: l.perSocket }, labels: labels(l, s.step, scope),
  };
}

/* ---- The text ---------------------------------------------------------------------- */

const LAYOUT: Control[] = [
  { kind: "choice", key: "cluster", label: "One rank is",
    options: [{ value: "snc4", label: "A domain", icon: "snc4" }, { value: "quad", label: "A socket", icon: "oneSocket" }] },
  { kind: "choice", key: "sockets", label: "Sockets",
    options: [{ value: "1", label: "One", icon: "oneSocket" }, { value: "2", label: "Two", icon: "twoSockets" }] },
];
const STEP: Control = {
  kind: "steps", key: "step", label: "One layer, step by step",
  options: [
    { value: "wake", label: "Wake the team", where: "in a rank" },
    { value: "read", label: "Read and multiply", where: "in a rank" },
    { value: "part", label: "Write a partial sum", where: "in a rank" },
    { value: "socket", label: "Add up in the socket", where: "between ranks" },
    { value: "upi", label: "Cross the UPI links", where: "between sockets" },
    { value: "copy", label: "Copy back and report", where: "between ranks" },
    { value: "layer", label: "The whole layer", where: "all steps" },
  ],
};

type Words = Pick<PanelView, "title" | "body" | "stats" | "finding" | "split" | "table">;

function words(l: Layout, step: Step): Words {
  const { ranks, perSocket, sockets, coresPerRank: team } = l;
  const kib = partialBytes(M) / KIB;
  const stat = (label: string, value: string, unit = "", more: Partial<Stat> = {}): Stat => ({ label, value, unit, ...more });
  const crossing = stat("Crosses per token", sockets === 1 ? "0" : fine.format(crossingBytes(M) / KIB ** 2), "MiB", { icon: "twoSockets" });
  switch (step) {
    case "wake": return {
      title: "A rank is a team of threads",
      body: `Rank 0 has ${team} threads, one on each core. Thread 0 leads: it prepares the input and hands out one job at a time.`,
      stats: [stat("Threads in the rank", String(team), "", { icon: "cores" }), stat("Jobs per layer", "5")],
      finding: "The threads never go to sleep between jobs. They watch for the next one, because a token needs about 160 of them.",
    };
    case "read": return {
      title: "Every thread reads its own rows",
      body: `The rank owns ${ranks === 1 ? "all" : `1/${ranks} of the`} rows of these matrices, in its own HBM. Its threads split them evenly.`,
      stats: [
        stat("Rank reads per token", fine.format(weightBytes(M, ranks) / GIB), "GiB", { tone: "hbm" }),
        stat("Rows of W1 per thread", number.format(M.hidden / ranks / team)),
      ],
      finding: "No thread needs a number from another one here, so all of them read at full speed.",
      split: { by: "rows", ranks, threads: team, title: "Q, K, V, W1 and W3 are split by rows", result: ranks === 1 ? "the whole result" : `finished numbers, 1/${ranks} of them` },
    };
    case "part": return {
      title: ranks === 1 ? "One rank needs no partial sums" : "A partial sum is not yet a result",
      body: ranks === 1
        ? "The rank holds every column of Wo and W2, so each thread adds its rows straight to the result."
        : `Wo and W2 are split by columns. Each rank gets a value for all ${number.format(M.dim)} outputs, but only from its own inputs.`,
      stats: [
        stat("Columns of Wo per rank", number.format(M.dim / ranks)),
        stat("Outputs per thread, about", number.format(M.dim / team)),
      ],
      finding: ranks === 1
        ? "Nothing to exchange. In return, this one rank has to read every weight itself."
        : "This is why ranks must talk. The flags let others start on finished rows without waiting for the whole team.",
      split: { by: "columns", ranks, threads: team, title: "Wo and W2 are split by columns",
        result: ranks === 1 ? "the whole result" : `all numbers, but 1 of ${ranks} parts of each` },
    };
    case "socket": return perSocket === 1 ? {
      title: "Nothing to add inside the socket",
      body: `${ranks === 1 ? "The only rank covers" : "Each rank covers"} a whole socket, so there is no neighbour to add up with.`,
      stats: [stat("Ranks per socket", "1", "", { icon: "oneSocket" })],
      finding: ranks === 1 ? "Switch to two sockets, or make a rank a domain, to see ranks meet." : "The two partial sums meet in the next step, over the UPI links.",
    } : {
      title: "First, add up inside the socket",
      body: "The vector is cut into four quarters. Rank 0 adds the first quarter of all four ranks, rank 1 the second, and so on.",
      stats: [
        stat("Numbers per rank", number.format(M.dim / perSocket)),
        stat("Per thread, about", number.format(M.dim / perSocket / team)),
      ],
      finding: "The height of a bar shows how many ranks are already in the sum. All of this stays inside the package.",
    };
    case "upi": return sockets === 1 ? {
      title: "One socket never uses the UPI links",
      body: "All ranks sit in the same package, so every partial sum is already within reach.",
      stats: [crossing],
      finding: "Switch to two sockets to see the crossing.",
    } : {
      title: "Now the sockets talk, over UPI",
      body: perSocket === 1
        ? "Each socket reads the partial sum of the other and adds both in the same order."
        : "Rank 0 swaps its quarter with rank 4, rank 1 with rank 5, and so on. Each quarter crosses once in each direction.",
      stats: [stat("Each way, per addition", number.format(kib), "KiB", { icon: "twoSockets" }), crossing],
      finding: perSocket === 1
        ? "This happens twice per layer. Weights and KV cache never cross."
        : `This happens twice per layer. If every rank read every partial sum, ${flatRatio(l)} times as much would cross.`,
    };
    case "copy": return {
      title: perSocket === 1 ? "The team reports, and goes on" : "Copy the rest, report, go on",
      body: perSocket === 1
        ? "Every thread raises its own flag for thread 0. When all are up, the next job starts."
        : "Each rank copies the three quarters it lacks from its neighbours. Then every thread reports to its thread 0.",
      stats: [
        ...(perSocket === 1 ? [] : [stat("Copied per rank", number.format((kib * (perSocket - 1)) / perSocket), "KiB")]),
        stat("Additions per layer", ranks === 1 ? "0" : "2"),
      ],
      finding: ranks === 1 ? "With a single rank, a layer is just five jobs in a row."
        : "All ranks add in the same order, so their copies are equal to the last bit.",
    };
    case "layer": return {
      title: "One layer, from start to end",
      body: `The model has ${M.layers} of these. The ranks work alone almost all the time, and meet ${ranks === 1 ? "never, as there is only one" : "only after Wo and W2"}.`,
      stats: [stat("Meetings per layer", ranks === 1 ? "0" : "2"), crossing],
      finding: sockets === 2 ? "Watch the links in the middle: they light up twice, and rest for everything else."
        : "Everything stays in one socket: the links have nothing to do.",
      table: tableOf(l),
    };
  }
}

/** Partials that would cross with every rank reading all others, against the quarters that do. */
export const flatRatio = (l: Layout) => (l.ranks * l.perSocket) / 2;

function tableOf(l: Layout): Table {
  const meeting = l.ranks === 1 ? "nothing to add" : "add up, all ranks";
  const upi = l.sockets === 2 ? `${number.format((2 * partialBytes(M)) / KIB)} KiB` : "quiet";
  const what = ["read rows, own HBM", "read own KV cache", "write partial sums", meeting, "read rows, own HBM", "write partial sums", meeting];
  return { head: ["Part", "Threads", "UPI"],
    rows: PARTS_OF_LAYER.map((p, i) => [p.name, l.ranks === 1 && (i === WO || i === W2) ? "add to the result" : what[i], p.meets ? upi : "quiet"]) };
}

export function rank(given: State): View {
  const s: State = { ...given, model: "8b", unit: "domain" };
  const l = layoutOf(s);
  return {
    scene: sceneOf(l, s),
    panel: {
      ...words(l, s.step),
      controls: [STEP, ...LAYOUT],
      facts: [{ icon: "everything", text: "Llama 3.1 8B" }, { icon: "write", text: "Writing one token" },
        { icon: s.cluster === "snc4" ? "snc4" : "quadrant", text: s.cluster === "snc4" ? "SNC4" : "Quadrant" }],
      note: "The motion shows the order of work, not its speed: the additions take far less time than the reading. While the engine "
        + "reads a prompt, the ranks meet at the same two points, with the numbers of many tokens at once.",
      sources: [SOURCES.team, SOURCES.layer, SOURCES.sum, SOURCES.design],
    },
  };
}
