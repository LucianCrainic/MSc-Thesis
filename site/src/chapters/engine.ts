/** Part 2, the engine: how TinyLlama.c uses the two memories.  Pure functions of the state. */
import { Box3 } from "three";
import { GIB, crossingBytes, kvRead, plan, sum, weightBytes, type Holding, type Plan } from "../engine/plan";
import { rank } from "./rank";
import { ddrTeam, speed, type Speed } from "../engine/speed";
import { DECK, KV_Z, layerX, type DeckView } from "../scene/deck";
import { CORES, CORES_PER_TILE, DIMM, HBM_LAYERS, sideX, sideZ, socketX } from "../scene/layout";
import type { Tier } from "../scene/routes";
import type { Content, SocketLook } from "../scene/socket";
import type { Label, Pass, SceneView } from "../scene/stage";
import { allTiles, type Exchange, type Flow } from "../scene/traffic";
import { CONTEXT_STOPS, DDR_CORE_STOPS, type EngineId, type State } from "../state";
import {
  ONE, QUADRANT, S0, V, base, idleLook, pick, range, type Capacity, type Control, type Fact, type Stat, type View,
} from "../view";

const number = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });
const fine = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const amount = (x: number) => (x < 10 ? fine : number).format(x);
const gib = (bytes: number) => amount(bytes / GIB);
const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

/** Milliseconds of engine time that last one second on screen. */
const MS_PER_SECOND: Record<State["model"], number> = { "8b": 10, "70b": 60 };

const THESIS = {
  engine: "Thesis, chapter “Design of a Memory-Placement-Aware CPU Inference Engine”",
  planner: "Thesis, section “Placement planner and hybrid mechanism”; the arithmetic is that of the engine’s planner",
  hybrid: "Thesis, chapter “Hybrid HBM+DDR Placement and Concurrent Tier Reads under Capacity Pressure”",
  bound: "Placeholder speeds: bytes read per token over the read rates of part 1, after the thesis’s bound on decode",
  ranks: "TinyLlama.c, docs/research/snc4-design.md, sections 4.3 to 4.6",
  exchange: "TinyLlama.c, docs/architecture.md, section 8",
};
const PLACEHOLDER = "A speed marked as a placeholder is an estimate, because the thesis did not measure that configuration. It comes from the "
  + "memory rates in part 1, or from HBM alone where a plan reads the same bytes. What goes where is the engine’s real planning.";
/** The placeholder text if any of these speeds needs it, and where all of them come from. */
const marks = (...list: Speed[]) => (list.every((v) => v.source) ? undefined : PLACEHOLDER);
const origins = (...list: Speed[]) => [...new Set(list.map((v) => v.source ?? THESIS.bound))];

const MODEL_8B: Fact = { icon: "everything", text: "Llama 3.1 8B" };
const SHORT_TEXT: Fact = { icon: "text", text: "8,192 tokens" };

/* ---- Controls ------------------------------------------------------------------ */

const MODEL: Control = {
  kind: "choice", key: "model", label: "Model",
  options: [{ value: "8b", label: "Llama 3.1 8B" }, { value: "70b", label: "Llama 3.1 70B" }],
};
const SOCKETS: Control = {
  kind: "choice", key: "sockets", label: "Sockets",
  options: [{ value: "1", label: "One", icon: "oneSocket" }, { value: "2", label: "Two", icon: "twoSockets" }],
};
const CLUSTER: Control = {
  kind: "choice", key: "cluster", label: "Clustering",
  options: [{ value: "quad", label: "Quadrant", icon: "quadrant" }, { value: "snc4", label: "SNC4", icon: "snc4" }],
};
const UNIT: Control = {
  kind: "choice", key: "unit", label: "One rank is",
  options: [{ value: "domain", label: "A domain", icon: "snc4" }, { value: "socket", label: "A socket", icon: "oneSocket" }],
};
const context = (s: State): Control => ({
  kind: "slider", key: "context", label: "Text so far", stops: CONTEXT_STOPS[s.model],
  text: `${number.format(s.context)} tokens`,
});
function ddrCores(s: State): Control {
  const p = plan(s);
  const n = ddrTeam(s.ddrCores, p);
  return {
    kind: "slider", key: "ddrCores", label: "Cores that read DDR5", stops: DDR_CORE_STOPS,
    text: (p.layout.perSocket === 1 ? `${n} of 56` : `${n} of 14 per domain`) + (s.ddrCores ? "" : ", the engine’s choice"),
  };
}

const USES: Record<State["use"], { label: string; tone: Tier }> = {
  hbm: { label: "HBM only", tone: "hbm" },
  ddr: { label: "DDR5 only", tone: "ddr" },
  layers: { label: "Both, layer by layer", tone: "hbm" },
  rows: { label: "Both, row by row", tone: "hbm" },
};
/** Every way of using the two memories, with its speed. */
function uses(s: State, which: State["use"][], label: string): Control {
  const rows = which.map((use) => ({ use, ...outcome({ ...s, use }) }));
  return {
    kind: "bars", key: "use", label, unit: "tokens per second",
    options: rows.map(({ use, p, v }) => ({
      value: use, label: USES[use].label, tone: USES[use].tone, placeholder: !v.source,
      amount: p.fits ? v.tokensPerSecond : 0, text: p.fits ? amount(v.tokensPerSecond) : "does not fit",
    })),
  };
}

const outcome = (s: State) => {
  const p = plan(s);
  return { p, v: speed(s, p) };
};
const writes = (p: Plan, v: Speed): Stat[] => (p.fits
  ? [{ label: "Writes", value: amount(v.tokensPerSecond), unit: "tokens/s", icon: "write", placeholder: !v.source }] : []);

/* ---- The scene ----------------------------------------------------------------- */

function boxFor(sockets: number) {
  const back = DECK.z - 0.5;
  return sockets === 2 ? new Box3(V(-9.5, 0, back), V(9.5, 1.9, 3.8)) : new Box3(V(S0 - 4.95, 0, back), V(S0 + 4.95, 1.8, 4.2));
}

/** Which core of a socket reads which memory while `stretch` of the pass runs. */
function coresOf(s: State, p: Plan, mostly: Tier): SocketLook["cores"] {
  const team = p.layout.coresPerRank;
  const hbmTeam = team - ddrTeam(s.ddrCores, p);
  return splits(p) ? (i) => (i % team < hbmTeam ? "hbm" : "ddr") : () => mostly;
}

/** A row split that needs no DDR5 is the plan with everything in HBM. */
const splits = (p: Plan) => p.ddrShare > 0;

function passOf(s: State, p: Plan, v: Speed): Pass {
  const { perSocket, sockets, coresPerRank: team, spread } = p.layout;
  const nd = ddrTeam(s.ddrCores, p);
  const flow = (socket: number, tier: Tier, kv: boolean, gbs: number): Flow => {
    const [first, members] = !splits(p) ? [0, team] : tier === "hbm" ? [0, team - nd] : [team - nd, nd];
    return {
      gbs: gbs * perSocket, tier, kv, from: allTiles(socket),
      // A domain rank reads its own tile; a socket rank reads all four.
      to: (from) => ({ socket, index: (perSocket === 4 && !spread ? from.tile * CORES_PER_TILE : 0) + first + pick(members) }),
    };
  };
  return {
    msPerSecond: MS_PER_SECOND[s.model], placeholder: !v.source, context: p.context,
    stretches: v.stretches.map((x) => ({
      from: x.from, to: x.to, seconds: (x.seconds * 1000) / MS_PER_SECOND[s.model],
      flows: range(sockets).flatMap((socket) => [
        flow(socket, "hbm", false, x.hbm - x.kvHbm), flow(socket, "hbm", true, x.kvHbm),
        flow(socket, "ddr", false, x.ddr - x.kvDdr), flow(socket, "ddr", true, x.kvDdr),
      ].filter((f) => f.gbs > 1e-6)),
      cores: (socket) => (socket < sockets ? coresOf(s, p, x.hbm >= x.ddr ? "hbm" : "ddr") : () => null),
    })),
  };
}

function deckOf(p: Plan): DeckView {
  const { layers } = p.model;
  // A refused plan still shows how far it would have got.
  const room = p.fits ? layers : Math.floor((layers * p.layout.budget) / sum(p.hbm));
  const weights = (i: number) => (splits(p) ? p.ddrShare : i < p.weightLayers ? 0 : 1);
  return {
    layers, sockets: p.layout.sockets, kv: kvRead(p.model, p.context) / weightBytes(p.model),
    weights: (i) => (i < room ? weights(i) : null), state: (i) => (i < room ? (i < p.kvLayers ? 0 : 1) : null),
  };
}

/** Labels on the two rows of layers: what they are, and which memory holds them. */
function deckLabels(p: Plan): Label[] {
  const { layers } = p.model;
  const middle = (from: number, to: number) => (layerX(0, from, layers) + layerX(0, to - 1, layers)) / 2;
  const slabs = (from: number, to: number) => V(middle(from, to), DECK.weights + 0.35, DECK.z);
  const half = p.layout.ranks === 1 ? "" : `, 1/${p.layout.ranks} of each on every rank`;
  if (!p.fits) return [{ id: "deck", title: `${layers} layers: no room for all`, at: slabs(0, layers) }];

  const { weightLayers, kvLayers } = p;
  const some = (n: number) => `${n === layers ? "" : `${n} of `}${layers} layers${half}`;
  const weights: Label[] = splits(p)
    ? [{ id: "deck", title: "Weights in both, split by rows", at: slabs(0, layers),
      detail: `${Math.round((1 - p.ddrShare) * 100)}% in HBM, ${Math.round(p.ddrShare * 100)}% in DDR5${half}` }]
    : [
      ...(weightLayers ? [{ id: "deck", tone: "hbm" as const, title: "Weights in HBM", detail: some(weightLayers),
        at: slabs(0, weightLayers), lean: weightLayers === layers ? 0.5 : 0.75 }] : []),
      ...(weightLayers < layers ? [{ id: "deck-ddr", tone: "ddr" as const, title: "Weights in DDR5", detail: some(layers - weightLayers),
        at: slabs(weightLayers, layers), lean: weightLayers ? 0.1 : 0.5 }] : []),
    ];
  // At the outer ends of the row, where they cover neither the piles nor the machine.
  const pile = (left: boolean) => V(S0 + (left ? -1 : 1) * (DECK.w / 2 + 0.15), 0.15, KV_Z + 0.4);
  const detail = (n: number) => (n === layers ? "one entry more per token" : `${n} of ${layers} layers`);
  return [
    ...weights,
    ...(kvLayers ? [{ id: "kv", tone: "hbm" as const, title: "KV cache in HBM", detail: detail(kvLayers),
      at: pile(true), below: true, lean: 0.45 }] : []),
    ...(kvLayers < layers ? [{ id: "kv-ddr", tone: "ddr" as const, title: "KV cache in DDR5", detail: detail(layers - kvLayers),
      at: pile(false), below: true, lean: 0.15 }] : []),
  ];
}

function exchangeOf(p: Plan): Exchange | undefined {
  const { ranks, perSocket, sockets } = p.layout;
  if (ranks === 1) return undefined;
  const member = (socket: number, domain: number) =>
    ({ socket, index: perSocket === 4 ? domain * CORES_PER_TILE + pick(CORES_PER_TILE) : pick(CORES) });
  return {
    perSecond: 14 * (ranks > 2 ? 2 : 1),
    pair: () => {
      const socket = pick(sockets);
      const domain = pick(perSocket);
      const across = sockets === 2 && (perSocket === 1 || Math.random() < 0.4);
      return across
        ? [member(socket, domain), member(1 - socket, domain)]
        : [member(socket, domain), member(socket, (domain + 1 + pick(3)) % 4)];
    },
  };
}

function engineScene(s: State, p: Plan, v: Speed, change: Partial<SceneView> = {}): SceneView {
  const { sockets } = p.layout;
  const { read } = p;
  return {
    ...base(), dusk: true, shot: `engine-${sockets}`, sockets, box: boxFor(sockets),
    direction: sockets === 2 ? V(-0.08, 1.05, 1) : V(-0.3, 0.92, 1),
    clustering: s.cluster === "snc4" ? "snc4" : "quadrant",
    look: () => idleLook({
      holds: contents(p),
      // A little air between the dies, so that their contents can be told apart.
      raise: (part, _, die) => (part === "hbm" && die >= 0 ? (die + 1) * 0.05 : 0),
      hbm: () => read.weightsHbm + read.kvHbm > 0, ddr: () => read.weightsDdr + read.kvDdr > 0,
    }),
    deck: deckOf(p), holds: p.fits ? { hbm: inWords(p, 0), ddr: inWords(p, 1) } : undefined, pass: p.fits ? passOf(s, p, v) : undefined, exchange: p.fits ? exchangeOf(p) : undefined,
    labels: [...deckLabels(p), ...(p.fits ? memoryLabels(p) : [])],
    ...change,
  };
}

/** What one socket holds in each memory, against its budget. */
function capacity(p: Plan): Capacity[] {
  const parts = (h: Holding) => {
    const scale = p.layout.perSocket / GIB;
    return [
      { label: "Weights", gib: h.weights * scale }, { label: "KV cache", gib: h.kv * scale },
      { label: "Second copy", gib: h.packed * scale }, { label: "Working space", gib: h.work * scale },
    ].filter((x) => x.gib > 0.05);
  };
  const total = (h: Holding) => (sum(h) * p.layout.perSocket) / GIB;
  return [
    { name: "HBM", tone: "hbm", used: total(p.hbm), limit: 56, over: !p.fits, parts: parts(p.hbm) },
    { name: "DDR5", tone: "ddr", used: total(p.ddr), limit: 512, over: false, parts: parts(p.ddr) },
  ];
}

/** What a memory holds, for the label on it and for the pointer: weights and KV cache first, the rest only without them. */
function inWords(p: Plan, memory: 0 | 1) {
  const { parts } = capacity(p)[memory];
  const model = parts.filter((x) => x.label === "Weights" || x.label === "KV cache");
  const shown = model.length ? model : parts.slice(0, 1);
  return shown.map((x) => `${x.label} ${amount(x.gib)} GiB`).join(", ") || "Holds nothing of the model";
}

/** In front of the board, next to a stack and a module, so that they cover nothing. */
const memoryLabels = (p: Plan): Label[] => [
  { id: "in-hbm", tone: "hbm", title: "HBM", detail: inWords(p, 0), at: V(S0 - 0.4, 0, 4.25), below: true, lean: 0.5 },
  { id: "in-ddr", tone: "ddr", title: "DDR5", detail: inWords(p, 1), at: V(S0 + DIMM.x[1], 0, 4.05), below: true, lean: 0.2 },
];

/** The same contents as dies of a stack and chips of a module, an eighth of the memory each; whatever is there gets at least one. */
function contents(p: Plan): SocketLook["holds"] {
  const units = (h: Holding, size: number): (Content | null)[] => {
    const eighths = (bytes: number) => (bytes * p.layout.perSocket * HBM_LAYERS) / (size * GIB);
    const parts: [Content, number][] = [["weights", eighths(h.weights)], ["kv", eighths(h.kv)], ["rest", eighths(h.packed + h.work)]];
    const shown = parts.map(([what, x]) => ({ what, n: x < 0.005 ? 0 : Math.max(1, Math.round(x)) }));
    while (shown.reduce((n, x) => n + x.n, 0) > HBM_LAYERS) shown.reduce((a, b) => (b.n > a.n ? b : a)).n--;
    const list = shown.flatMap(({ what, n }) => Array<Content>(n).fill(what));
    return range(HBM_LAYERS).map((i) => list[i] ?? null);
  };
  return p.fits ? { hbm: units(p.hbm, 64), ddr: units(p.ddr, 512) } : undefined;
}

/* ---- 1. One token -------------------------------------------------------------- */

const BATCH = 1024;

function token(given: State): View {
  const s: State = { ...given, model: "8b", use: "hbm", sockets: "1", cluster: "quad" };
  const { p, v } = outcome(s);
  const prompt = s.phase === "prompt";
  const weights = weightBytes(p.model);
  const phase: Control = {
    kind: "choice", key: "phase", label: "The engine is",
    options: [{ value: "answer", label: "Writing", icon: "write" }, { value: "prompt", label: "Reading", icon: "read" }],
  };
  const scene = engineScene(s, p, v);
  if (prompt) {
    return {
      scene: {
        ...scene,
        deck: { ...scene.deck!, fills: true },
        labels: scene.labels.map((l) => (l.id === "kv" ? { ...l, title: "KV cache fills up", detail: "all tokens at once" } : l)),
        pass: { msPerSecond: null, context: s.context, fills: true, stretches: [{
          from: 0, to: p.model.layers, seconds: 4, cores: () => () => "busy",
          flows: [{ gbs: 110, tier: "hbm", kv: false, from: allTiles(0), to: () => ({ socket: 0, index: pick(CORES) }) }],
        }] },
      },
      panel: {
        title: "Reading the prompt",
        body: "All tokens of a prompt are known in advance, so up to 1,024 pass through the layers together and fill the KV cache.",
        controls: [phase],
        stats: [
          { label: "Tokens per pass", value: number.format(BATCH), unit: "", icon: "text" },
          { label: "Weights read per token", value: amount(weights / BATCH / 2 ** 20), unit: "MiB", tone: "hbm" },
        ],
        finding: "Each weight is read once and used 1,024 times. The cores set the pace, not the memory.",
        facts: [MODEL_8B, ONE],
        note: "The cores compute with their matrix units (AMX). The motion only illustrates the order of work; its speed is not a "
          + "measurement.",
        sources: [THESIS.engine, "TinyLlama.c, docs/configuration.md: LLAMA_PREFILL_BATCH"],
      },
    };
  }
  return {
    scene,
    panel: {
      title: "One token, one walk through memory",
      body: `To write one token, TinyLlama.c reads the weights of all ${p.model.layers} layers, and the KV cache: what it `
        + "remembers of the text so far.",
      controls: [phase, context(s)],
      stats: [
        { label: "Weights read per token", value: gib(weights), unit: "GiB", tone: "hbm" },
        { label: "KV cache read per token", value: gib(kvRead(p.model, s.context)), unit: "GiB", icon: "state" },
        ...writes(p, v),
      ],
      finding: s.context > 32768
        ? "A long text costs as much as the model itself: its KV cache is read back for every token."
        : "Little to compute and a lot to fetch: memory sets the pace.",
      placeholder: marks(v),
      facts: [MODEL_8B, ONE],
      note: "TinyLlama.c is the engine built for this thesis. Llama 3.1 8B with 8-bit weights, in the HBM of one socket. In the "
        + "text above the model, a word stands for a token.",
      sources: [THESIS.engine, ...origins(v)],
    },
  };
}

/* ---- 2. Placement -------------------------------------------------------------- */

function placementFinding(p: Plan) {
  const { layers, name } = p.model;
  if (!p.fits) {
    return `HBM would have to hold ${gib(sum(p.hbm))} GiB, and the engine may use 56. It refuses to start.`;
  }
  if (p.use === "ddr") return "DDR5 has room for everything, and every byte now comes at the slower rate.";
  if (p.use === "hbm") return "Everything fits in HBM, even a second copy of the weights that only loading needs.";
  if (p.weightLayers === layers && p.kvLayers === layers) {
    return `The ${name} needs no help from DDR5 to write: only a second copy of the weights, which loading needs, moves there.`;
  }
  const state = p.kvLayers ? `then the KV cache of ${count(p.kvLayers, "layer")}` : "and then there is no room for KV cache";
  return `HBM fills in order: the weights of ${p.weightLayers} layers, ${state}. DDR5 takes the rest.`;
}

function placement(given: State): View {
  const s: State = { ...given, sockets: "1", cluster: "quad", use: given.use === "rows" ? "layers" : given.use };
  const { p, v } = outcome(s);
  return {
    scene: engineScene(s, p, v),
    panel: {
      title: "The engine decides where everything lives",
      body: "Before it loads a model, the engine plans every large block of memory. Then it checks that each page landed there.",
      controls: [MODEL, {
        kind: "choice", key: "use", label: "Use",
        options: [{ value: "hbm", label: "HBM", icon: "hbm" }, { value: "ddr", label: "DDR5", icon: "ddr" }, { value: "layers", label: "Both", icon: "together" }],
      }, context(s)],
      stats: writes(p, v),
      capacity: capacity(p),
      finding: placementFinding(p),
      placeholder: p.fits ? marks(v) : undefined,
      facts: [ONE, QUADRANT],
      note: "One socket, Quadrant clustering, 8-bit weights.",
      sources: [THESIS.planner, ...origins(v)],
    },
  };
}

/* ---- 3. Both memories ---------------------------------------------------------- */

function togetherFinding(s: State, p: Plan) {
  if (!splits(p)) {
    const left = p.model.layers - p.weightLayers;
    return `HBM waits while the last ${left} layers are read from DDR5. Watch the traffic change colour.`;
  }
  const { coresPerRank, perSocket } = p.layout;
  const nd = ddrTeam(s.ddrCores, p);
  const who = perSocket === 1 ? `${nd} cores read` : `In each domain, ${count(nd, "core")} read${nd === 1 ? "s" : ""}`;
  return `${Math.round(p.ddrShare * 100)}% of every layer is in DDR5. ${who} it while the other ${coresPerRank - nd} read HBM, `
    + "so both memories work at once.";
}

function together(given: State): View {
  const s: State = { ...given, model: "70b", sockets: "1", unit: "domain", use: given.use === "rows" ? "rows" : "layers" };
  const { p, v } = outcome(s);
  const shown = (["layers", "rows"] as const).map((use) => outcome({ ...s, use }).v);
  return {
    scene: engineScene(s, p, v),
    panel: {
      title: s.use === "rows" ? "Both memories at the same time" : "One memory after the other",
      body: "The 70B model outgrows one socket’s HBM. The engine can move whole layers to DDR5, or a slice of every layer.",
      controls: [
        uses(s, ["layers", "rows"], "Share the model"),
        ...(s.use === "rows" ? [ddrCores(s)] : []), CLUSTER, context(s),
      ],
      stats: [],
      finding: togetherFinding(s, p),
      placeholder: marks(...shown),
      facts: [{ icon: "everything", text: "Llama 3.1 70B" }, ONE],
      note: "One socket. In the row split only the weights are shared; the KV cache stays in HBM and is read by all cores afterwards.",
      sources: [THESIS.planner, THESIS.hybrid, ...origins(...shown)],
    },
  };
}

/* ---- 4. Two sockets ------------------------------------------------------------ */

function exchange(given: State): View {
  const two = given.sockets === "2";
  // The plan that the thesis measured for each case; the 70B outgrows the HBM of one socket.
  const use = given.model === "8b" ? "hbm" : two ? "layers" : "rows";
  const s: State = { ...given, cluster: "quad", use, context: 8192, ddrCores: 0 };
  const { p, v } = outcome(s);
  const home = p.read.weightsHbm + p.read.weightsDdr;
  const scene = engineScene(s, p, v);
  return {
    scene: {
      ...scene,
      labels: two ? [
        { id: "half-0", title: "Socket 0: one half", at: V(S0, DECK.weights + 0.35, DECK.z), tone: "hbm", detail: "of every layer" },
        { id: "half-1", title: "Socket 1: other half", at: V(-S0, DECK.weights + 0.35, DECK.z), tone: "hbm", detail: "of every layer" },
        { id: "sums", title: "Partial sums", detail: "twice per layer, both ways", at: V(0, 0.7, 0) },
      ] : scene.labels,
    },
    panel: {
      title: two ? "Two sockets, one token" : "One socket does it all",
      body: two
        ? "Each socket reads only its own half of every weight matrix. Twice per layer, the two add up their partial results."
        : "One socket holds the whole model and reads all of it. A second one would bring its own HBM and cores.",
      controls: [SOCKETS, MODEL],
      stats: [
        { label: two ? "Each socket reads" : "The socket reads", value: gib(home), unit: "GiB per token", tone: "hbm" },
        ...(two ? [{ label: "Crosses the links", value: amount(crossingBytes(p.model) / 2 ** 20), unit: "MiB per token", icon: "twoSockets" as const }] : []),
        ...writes(p, v),
      ],
      finding: two
        ? `For every byte that crosses, about ${number.format(Math.round((home * 2) / crossingBytes(p.model) / 100) * 100)} stay at home.`
        : s.model === "70b"
          ? `${Math.round(p.ddrShare * 100)}% of the weights do not fit in this socket’s HBM. With two sockets, all of them do.`
          : "The 8B fits here. The question is only how fast 56 cores can read it.",
      placeholder: marks(v),
      facts: [QUADRANT, SHORT_TEXT],
      note: "Quadrant clustering, a text of 8,192 tokens. Part 1 showed why the weights stay at home: across the links, HBM is more "
        + "than ten times slower. The pale dots show the path of the partial sums, not their number.",
      sources: [THESIS.exchange, THESIS.engine, ...origins(v)],
    },
  };
}

/* ---- 5. Ranks and domains ------------------------------------------------------ */

function rankLabels(p: Plan): Label[] {
  const { perSocket, sockets } = p.layout;
  if (perSocket === 1) {
    return range(sockets).map((k) => ({ id: `rank-${k}`, title: `Rank ${k}`, detail: "56 cores", at: V(socketX(k), 0, 3.85), below: true }));
  }
  return range(sockets * 4).map((k) => {
    const [socket, d] = [k >> 2, k % 4];
    return { id: `rank-${k}`, title: `Rank ${k}`, detail: sockets === 1 ? "14 cores, 14 GiB of HBM" : undefined,
      below: sideZ(d) > 0,
      at: V(socketX(socket) + sideX(d) * (sideZ(d) < 0 ? 3.4 : 1.7), sideZ(d) < 0 ? 1.05 : 0, sideZ(d) < 0 ? -3.3 : 3.5) };
  });
}

function ranks(given: State): View {
  const s: State = { ...given, model: "8b", context: 8192, use: given.use === "ddr" ? "ddr" : "hbm" };
  const { p, v } = outcome(s);
  const snc = s.cluster === "snc4";
  const { ranks: n, coresPerRank, spread, budget } = p.layout;
  const scene = engineScene(s, p, v);
  return {
    scene: { ...scene, labels: rankLabels(p) },
    panel: {
      title: !snc ? "Quadrant: a rank is a socket" : spread ? "SNC4, used the old way" : "SNC4: a rank is a domain",
      body: !snc
        ? "The engine splits a model into ranks, each with its own cores, weights and memory. Under Quadrant, a socket is one rank."
        : spread
          ? "A rank still covers a whole socket, so its pages spread over all four domains, as with software that ignores SNC4."
          : "One rank per domain: 14 cores that read only their own HBM stack, or their own two DDR5 channels.",
      controls: [CLUSTER, ...(snc ? [UNIT] : []), SOCKETS, {
        kind: "choice", key: "use", label: "Read from",
        options: [{ value: "hbm", label: "HBM", icon: "hbm" }, { value: "ddr", label: "DDR5", icon: "ddr" }],
      }],
      stats: [
        { label: "Ranks", value: String(n), unit: "", icon: snc && !spread ? "snc4" : "oneSocket" },
        { label: "Cores each", value: String(coresPerRank), unit: "", icon: "cores" },
        { label: "HBM budget each", value: gib(budget), unit: "GiB", tone: "hbm" },
        ...writes(p, v),
      ],
      finding: spread
        ? "Three of every four reads leave the tile. Part 1 measured what that costs."
        : snc
          ? "No weight leaves its tile. The price: each rank must fit in a quarter of the HBM."
          : "Simple, with all of the HBM in one pool, but reads go to all four tiles.",
      reference: {
        head: ["Layout", "Ranks per socket", "Cores", "HBM budget"],
        rows: [
          ["Quadrant", "1", "56", "56 GiB"],
          ["SNC4, a rank is a domain", "4", "14", "14 GiB"],
          ["SNC4, a rank is a socket", "1", "56", "56 GiB, spread"],
        ],
      },
      placeholder: marks(v),
      facts: [MODEL_8B, SHORT_TEXT],
      note: "Llama 3.1 8B, a text of 8,192 tokens. The pale dots are partial sums between ranks; with several ranks per socket, "
        + "they are added inside each socket first, so the links carry no more than before.",
      sources: [THESIS.ranks, THESIS.exchange, ...origins(v)],
    },
  };
}

/* ---- 6. Try it ----------------------------------------------------------------- */

function results(s: State): View {
  const { p, v } = outcome(s);
  const all: State["use"][] = ["hbm", "ddr", "layers", "rows"];
  const cell = (use: State["use"], cluster: State["cluster"]) => {
    const o = outcome({ ...s, use, cluster });
    return o.p.fits ? `${amount(o.v.tokensPerSecond)}${o.v.source ? "" : "*"}` : "does not fit";
  };
  const shown = (["quad", "snc4"] as const).flatMap((cluster) => all.map((use) => outcome({ ...s, use, cluster })))
    .filter((o) => o.p.fits).map((o) => o.v);
  const placeholder = marks(...shown);
  return {
    scene: engineScene(s, p, v),
    panel: {
      title: "Choose your own configuration",
      body: "Change one thing at a time and watch where the bytes come from.",
      controls: [
        MODEL, SOCKETS, CLUSTER, ...(s.cluster === "snc4" ? [UNIT] : []),
        uses(s, all, "Use of memory"), ...(splits(p) ? [ddrCores(s)] : []), context(s),
      ],
      stats: [],
      capacity: capacity(p),
      finding: placementOrSplit(s, p),
      table: {
        head: ["Tokens per second", "Quadrant", "SNC4"],
        rows: all.map((use) => [USES[use].label, cell(use, "quad"), cell(use, "snc4")]),
      },
      placeholder: placeholder && `${placeholder} Placeholders carry a star in the table and a hatched bar.`,
      facts: [{ icon: "flat", text: "Flat mode" }],
      note: "Flat mode, 8-bit weights. The memory shown is that of one socket.",
      sources: [THESIS.planner, THESIS.ranks, THESIS.hybrid, ...origins(v), ...(placeholder && v.source ? [THESIS.bound] : [])],
    },
  };
}
function placementOrSplit(s: State, p: Plan) {
  if (splits(p)) return togetherFinding(s, p);
  if (p.fits) return placementFinding(p);
  return `HBM would have to hold ${gib(sum(p.hbm) * p.layout.perSocket)} GiB per socket, and the engine may use 56. It refuses to start.`;
}

export function describeEngine(s: State, chapter: EngineId): View {
  switch (chapter) {
    case "token": return token(s);
    case "placement": return placement(s);
    case "together": return together(s);
    case "exchange": return exchange(s);
    case "ranks": return ranks(s);
    case "rank": return rank(s);
    case "results": return results(s);
  }
}
