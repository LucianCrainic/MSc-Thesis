/** Part 2, the engine: how TinyLlama.c uses the two memories.  Pure functions of the state. */
import { Box3 } from "three";
import { GIB, crossingBytes, kvRead, layoutOf, plan, sum, weightBytes, type Holding, type Plan } from "../engine/plan";
import { ddrTeam, speed, type Speed } from "../engine/speed";
import { DECK, layerX, type DeckView } from "../scene/deck";
import { CORES, CORES_PER_TILE, sideX, sideZ, socketX } from "../scene/layout";
import type { Tier } from "../scene/routes";
import type { SocketLook } from "../scene/socket";
import type { Label, Pass, SceneView } from "../scene/stage";
import { allTiles, type Exchange, type Flow } from "../scene/traffic";
import { CONTEXT_STOPS, DDR_CORE_STOPS, type EngineId, type State } from "../state";
import {
  S0, V, base, idleLook, pick, range, type Capacity, type Control, type Stat, type View,
} from "../view";

const number = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });
const fine = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const amount = (x: number) => (x < 10 ? fine : number).format(x);
const gib = (bytes: number) => amount(bytes / GIB);
const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

/** Milliseconds of engine time that last one second on screen. */
const MS_PER_SECOND: Record<State["model"], number> = { "8b": 5, "70b": 20 };

const THESIS = {
  engine: "Thesis, chapter “Design of a Memory-Placement-Aware CPU Inference Engine”",
  planner: "Thesis, section “Placement planner and hybrid mechanism”; the arithmetic is that of the engine’s planner",
  hybrid: "Thesis, chapter “Hybrid HBM+DDR Placement and Concurrent Tier Reads under Capacity Pressure”",
  bound: "Placeholder speeds: bytes read per token over the read rates of part 1, after the thesis’s bound on decode",
  ranks: "TinyLlama.c, docs/research/snc4-design.md, sections 4.3 to 4.6",
  exchange: "TinyLlama.c, docs/architecture.md, section 8",
};
const PLACEHOLDER = "Speeds are placeholders: an estimate from the memory rates in part 1, until the engine’s own benchmarks "
  + "are in. What goes where is the engine’s real planning.";

/* ---- Controls ------------------------------------------------------------------ */

const MODEL: Control = {
  kind: "choice", key: "model", label: "Model",
  options: [{ value: "8b", label: "Llama 3.1 8B" }, { value: "70b", label: "Llama 3.1 70B" }],
};
const SOCKETS: Control = {
  kind: "choice", key: "sockets", label: "Sockets",
  options: [{ value: "1", label: "One" }, { value: "2", label: "Two" }],
};
const CLUSTER: Control = {
  kind: "choice", key: "cluster", label: "Clustering",
  options: [{ value: "quad", label: "Quadrant" }, { value: "snc4", label: "SNC4" }],
};
const UNIT: Control = {
  kind: "choice", key: "unit", label: "One rank is",
  options: [{ value: "domain", label: "A domain" }, { value: "socket", label: "A socket" }],
};
const context = (s: State): Control => ({
  kind: "slider", key: "context", label: "Text so far", stops: CONTEXT_STOPS[s.model],
  text: `${number.format(s.context)} tokens`,
});
function ddrCores(s: State): Control {
  const { coresPerRank, perSocket } = layoutOf(s);
  const n = ddrTeam(s.ddrCores, coresPerRank);
  return {
    kind: "slider", key: "ddrCores", label: "Cores that read DDR5", stops: DDR_CORE_STOPS,
    text: perSocket === 1 ? `${n} of 56` : `${n} of 14 in each domain`,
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
  ? [{ label: "Writes", value: amount(v.tokensPerSecond), unit: "tokens/s", placeholder: !v.source }] : []);

/* ---- The scene ----------------------------------------------------------------- */

function boxFor(sockets: number) {
  const back = DECK.z - 0.5;
  return sockets === 2 ? new Box3(V(-9.5, 0, back), V(9.5, 1.9, 3.8)) : new Box3(V(S0 - 4.95, 0, back), V(S0 + 4.95, 2.5, 4.2));
}

/** Which core of a socket reads which memory while `stretch` of the pass runs. */
function coresOf(s: State, p: Plan, mostly: Tier): SocketLook["cores"] {
  const team = p.layout.coresPerRank;
  const hbmTeam = team - ddrTeam(s.ddrCores, team);
  return s.use === "rows" ? (i) => (i % team < hbmTeam ? "hbm" : "ddr") : () => mostly;
}

function passOf(s: State, p: Plan, v: Speed): Pass {
  const { perSocket, sockets, coresPerRank: team, spread } = p.layout;
  const nd = ddrTeam(s.ddrCores, team);
  const flow = (socket: number, tier: Tier, gbs: number): Flow => {
    const [first, members] = s.use !== "rows" ? [0, team] : tier === "hbm" ? [0, team - nd] : [team - nd, nd];
    return {
      gbs: gbs * perSocket, tier, from: allTiles(socket),
      // A domain rank reads its own tile; a socket rank reads all four.
      to: (from) => ({ socket, index: (perSocket === 4 && !spread ? from.tile * CORES_PER_TILE : 0) + first + pick(members) }),
    };
  };
  return {
    msPerSecond: MS_PER_SECOND[s.model],
    stretches: v.stretches.map((x) => ({
      from: x.from, to: x.to, seconds: (x.seconds * 1000) / MS_PER_SECOND[s.model],
      flows: range(sockets).flatMap((socket) => [
        ...(x.hbm > 0 ? [flow(socket, "hbm", x.hbm)] : []), ...(x.ddr > 0 ? [flow(socket, "ddr", x.ddr)] : []),
      ]),
      cores: (socket) => (socket < sockets ? coresOf(s, p, x.hbm >= x.ddr ? "hbm" : "ddr") : () => null),
    })),
  };
}

function deckOf(p: Plan): DeckView {
  const { layers } = p.model;
  // A refused plan still shows how far it would have got.
  const room = p.fits ? layers : Math.floor((layers * p.layout.budget) / sum(p.hbm));
  const weights = (i: number) => (p.use === "rows" ? p.ddrShare : i < p.weightLayers ? 0 : 1);
  return {
    layers, sockets: p.layout.sockets, kv: kvRead(p.model, p.context) / weightBytes(p.model),
    weights: (i) => (i < room ? weights(i) : null), state: (i) => (i < room ? (i < p.kvLayers ? 0 : 1) : null),
  };
}

function deckLabels(p: Plan): Label[] {
  const { layers } = p.model;
  const top = DECK.weights + 0.35;
  const over = (from: number, to: number) => V((layerX(0, from, layers) + layerX(0, to - 1, layers)) / 2, top, DECK.z);
  const half = p.layout.ranks === 1 ? "" : `, 1/${p.layout.ranks} of each on every rank`;
  if (!p.fits) return [{ id: "deck", title: `${layers} layers: no room for all`, at: over(0, layers) }];
  if (p.use === "rows") {
    return [{ id: "deck", title: `All ${layers} layers, split by rows`, at: over(0, layers),
      detail: `${Math.round((1 - p.ddrShare) * 100)}% in HBM, ${Math.round(p.ddrShare * 100)}% in DDR5${half}` }];
  }
  const labels: Label[] = [];
  if (p.weightLayers) {
    labels.push({ id: "deck", tone: "hbm", title: `${p.weightLayers === layers ? "All " : ""}${p.weightLayers} layers in HBM`,
      detail: `weights${half}`, at: over(0, p.weightLayers) });
  }
  if (p.weightLayers < layers) {
    labels.push({ id: "deck-ddr", tone: "ddr", title: `${p.weightLayers ? "" : "All "}${layers - p.weightLayers} layers in DDR5`,
      detail: `weights${half}`, at: over(p.weightLayers, layers) });
  }
  return labels;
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
      hbm: () => read.weightsHbm + read.kvHbm > 0, ddr: () => read.weightsDdr + read.kvDdr > 0,
    }),
    deck: deckOf(p), pass: p.fits ? passOf(s, p, v) : undefined, exchange: p.fits ? exchangeOf(p) : undefined,
    labels: deckLabels(p),
    ...change,
  };
}

/** What one socket holds in each memory, against its budget. */
function capacity(p: Plan): Capacity[] {
  const parts = (h: Holding) => {
    const scale = p.layout.perSocket / GIB;
    return [
      { label: "Weights", gib: h.weights * scale }, { label: "KV state", gib: h.kv * scale },
      { label: "Copy for prompts", gib: h.packed * scale }, { label: "Working space", gib: h.work * scale },
    ].filter((x) => x.gib > 0.05);
  };
  const total = (h: Holding) => (sum(h) * p.layout.perSocket) / GIB;
  return [
    { name: "HBM", tone: "hbm", used: total(p.hbm), limit: 56, over: !p.fits, parts: parts(p.hbm) },
    { name: "DDR5", tone: "ddr", used: total(p.ddr), limit: 512, over: false, parts: parts(p.ddr) },
  ];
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
    options: [{ value: "answer", label: "Writing" }, { value: "prompt", label: "Reading" }],
  };
  const scene = engineScene(s, p, v);
  if (prompt) {
    return {
      scene: {
        ...scene,
        pass: { msPerSecond: null, stretches: [{
          from: 0, to: p.model.layers, seconds: 4, cores: () => () => "busy",
          flows: [{ gbs: 110, tier: "hbm", from: allTiles(0), to: () => ({ socket: 0, index: pick(CORES) }) }],
        }] },
      },
      panel: {
        title: "Reading the prompt",
        body: "TinyLlama.c is the inference engine built for this thesis. It first reads the prompt, and since all of its "
          + "words are known, up to 1,024 tokens go through the layers together.",
        controls: [phase],
        stats: [
          { label: "Tokens per pass", value: number.format(BATCH), unit: "" },
          { label: "Weights read per token", value: amount(weights / BATCH / 2 ** 20), unit: "MiB", tone: "hbm" },
        ],
        finding: "Each weight is read once and used 1,024 times. The cores and their matrix units (AMX) set the pace, "
          + "not the memory.",
        note: "The motion only illustrates the order of work; its speed is not a measurement.",
        sources: [THESIS.engine, "TinyLlama.c, docs/configuration.md: LLAMA_PREFILL_BATCH"],
      },
    };
  }
  return {
    scene: {
      ...scene,
      labels: [...scene.labels, { id: "kv", title: "KV state", detail: "what the model remembers of the text",
        at: V(S0 - 3.4, 0, DECK.z + DECK.front + 0.3), below: true, lean: 0.75 }],
    },
    panel: {
      title: "One token, one walk through memory",
      body: "TinyLlama.c is the inference engine built for this thesis. To write one token it goes through all "
        + `${p.model.layers} layers of the model, and must read every weight from memory on the way.`,
      controls: [phase, context(s)],
      stats: [
        { label: "Weights read per token", value: gib(weights), unit: "GiB", tone: "hbm" },
        { label: "KV state read per token", value: gib(kvRead(p.model, s.context)), unit: "GiB" },
        ...writes(p, v),
      ],
      finding: s.context > 16384
        ? "A long text costs as much as the model itself: its KV state has to be read back for every new token."
        : "One token uses each weight once, so there is little to compute and a lot to fetch. Memory sets the pace.",
      placeholder: v.source ? undefined : PLACEHOLDER,
      note: "Llama 3.1 8B with 8-bit weights, in the HBM of one socket.",
      sources: [THESIS.engine, THESIS.bound],
    },
  };
}

/* ---- 2. Placement -------------------------------------------------------------- */

function placementFinding(p: Plan) {
  const { layers, name } = p.model;
  if (!p.fits) {
    return `HBM alone would have to hold ${gib(sum(p.hbm))} GiB, and the engine may use 56. It refuses to start, `
      + "rather than let pages land wherever there is room.";
  }
  if (p.use === "ddr") return "DDR5 holds everything with room to spare, and every byte now comes at the slower rate.";
  if (p.use === "hbm") return "Everything fits in HBM, even the second copy of the weights that is used to read prompts.";
  if (p.weightLayers === layers && p.kvLayers === layers) {
    return `The ${name} needs no help from DDR5 to write: only the copy of the weights for reading prompts moves there.`;
  }
  const state = p.kvLayers ? `then the KV state of ${count(p.kvLayers, "layer")}` : "and then there is no room for KV state";
  return `HBM fills up in order: the weights of ${p.weightLayers} layers, ${state}. The rest is read from DDR5, for every token.`;
}

function placement(given: State): View {
  const s: State = { ...given, sockets: "1", cluster: "quad", use: given.use === "rows" ? "layers" : given.use };
  const { p, v } = outcome(s);
  return {
    scene: engineScene(s, p, v),
    panel: {
      title: "The engine decides where everything lives",
      body: "Before it loads a model, the engine plans every large block of memory: which one, which socket, how big. "
        + "Then it checks that each page really landed there.",
      controls: [MODEL, {
        kind: "choice", key: "use", label: "Use",
        options: [{ value: "hbm", label: "HBM" }, { value: "ddr", label: "DDR5" }, { value: "layers", label: "Both" }],
      }, context(s)],
      stats: writes(p, v),
      capacity: capacity(p),
      finding: placementFinding(p),
      placeholder: v.source || !p.fits ? undefined : PLACEHOLDER,
      note: "One socket, Quadrant clustering, 8-bit weights.",
      sources: [THESIS.planner, THESIS.bound],
    },
  };
}

/* ---- 3. Both memories ---------------------------------------------------------- */

function togetherFinding(s: State, p: Plan) {
  if (s.use !== "rows") {
    const left = p.model.layers - p.weightLayers;
    return `While the last ${left} layers are read from DDR5, HBM has nothing to do. Watch the traffic change colour as the `
      + "token passes from one memory to the other.";
  }
  const { coresPerRank, perSocket } = p.layout;
  const nd = ddrTeam(s.ddrCores, coresPerRank);
  const who = perSocket === 1 ? `${nd} cores read` : `In each domain, ${count(nd, "core")} read${nd === 1 ? "s" : ""}`;
  return `Every layer keeps ${Math.round(p.ddrShare * 100)}% of its rows in DDR5. ${who} those while the other `
    + `${coresPerRank - nd} read HBM, so both memories work at once. Cores given to DDR5 are lost to HBM: that is the trade.`;
}

function together(given: State): View {
  const s: State = { ...given, model: "70b", sockets: "1", unit: "domain", use: given.use === "rows" ? "rows" : "layers" };
  const { p, v } = outcome(s);
  return {
    scene: engineScene(s, p, v),
    panel: {
      title: s.use === "rows" ? "Both memories at the same time" : "One memory after the other",
      body: "The 70B model is larger than one socket’s HBM, so some of it has to live in DDR5. The engine can place whole "
        + "layers there, or a slice of every layer.",
      controls: [
        uses(s, ["layers", "rows"], "Share the model"),
        ...(s.use === "rows" ? [ddrCores(s)] : []), CLUSTER, context(s),
      ],
      stats: [],
      finding: togetherFinding(s, p),
      placeholder: v.source ? undefined : PLACEHOLDER,
      note: "One socket. In the row split only the weights are shared; the KV state is read by all cores afterwards.",
      sources: [THESIS.planner, THESIS.hybrid, THESIS.bound],
    },
  };
}

/* ---- 4. Two sockets ------------------------------------------------------------ */

function exchange(given: State): View {
  const s: State = { ...given, cluster: "quad", use: "layers", context: 4096 };
  const { p, v } = outcome(s);
  const two = s.sockets === "2";
  const home = p.read.weightsHbm + p.read.weightsDdr;
  const scene = engineScene(s, p, v);
  return {
    scene: {
      ...scene,
      labels: two ? [
        { id: "half-0", title: "Socket 0: half of every layer", at: V(S0, DECK.weights + 0.35, DECK.z), tone: "hbm" },
        { id: "half-1", title: "Socket 1: the other half", at: V(-S0, DECK.weights + 0.35, DECK.z), tone: "hbm" },
        { id: "sums", title: "Partial sums", detail: "twice per layer, both ways", at: V(0, 0.7, 0) },
      ] : scene.labels,
    },
    panel: {
      title: two ? "Two sockets, one token" : "One socket does it all",
      body: two
        ? "Each socket owns half of every weight matrix and reads only that half, from its own memory. After each half step the "
          + "two add up their partial results, which are tiny next to the weights."
        : "One socket holds the whole model and reads all of it. A second socket would bring its own HBM and its own cores.",
      controls: [SOCKETS, MODEL],
      stats: [
        { label: two ? "Each socket reads" : "The socket reads", value: gib(home), unit: "GiB per token", tone: "hbm" },
        ...(two ? [{ label: "Crosses the links", value: amount(crossingBytes(p.model) / 2 ** 20), unit: "MiB per token" }] : []),
        ...writes(p, v),
      ],
      finding: two
        ? `For every byte that crosses, about ${number.format(Math.round((home * 2) / crossingBytes(p.model) / 100) * 100)} stay at home. `
          + "Part 1 showed why: across the links, HBM is more than ten times slower."
        : s.model === "70b"
          ? `Only ${p.weightLayers} of the ${p.model.layers} layers fit in this socket’s HBM. With two sockets, all of them do.`
          : "The 8B fits here. The question is only how fast 56 cores can read it.",
      placeholder: v.source ? undefined : PLACEHOLDER,
      note: "Quadrant clustering, a text of 4,096 tokens. The pale dots show the path of the partial sums, not their number.",
      sources: [THESIS.exchange, THESIS.engine, THESIS.bound],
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
  const s: State = { ...given, model: "8b", context: 4096, use: given.use === "ddr" ? "ddr" : "hbm" };
  const { p, v } = outcome(s);
  const snc = s.cluster === "snc4";
  const { ranks: n, coresPerRank, spread, budget } = p.layout;
  const scene = engineScene(s, p, v);
  return {
    scene: { ...scene, labels: rankLabels(p) },
    panel: {
      title: !snc ? "Quadrant: a rank is a socket" : spread ? "SNC4, used the old way" : "SNC4: a rank is a domain",
      body: !snc
        ? "The engine splits a model into ranks. Each rank has its own team of cores, its own share of the weights and its own "
          + "memory. Under Quadrant, a socket is one memory, so it is one rank."
        : spread
          ? "Here a rank still covers a whole socket, so its pages are spread over all four domains. This is the control: "
            + "software that does not know about SNC4."
          : "SNC4 cuts the socket into four memories, and the engine follows: one rank per domain. Each has 14 cores that read "
            + "only their own HBM stack or their own two DDR5 channels.",
      controls: [CLUSTER, ...(snc ? [UNIT] : []), SOCKETS, {
        kind: "choice", key: "use", label: "Read from",
        options: [{ value: "hbm", label: "HBM" }, { value: "ddr", label: "DDR5" }],
      }],
      stats: [
        { label: "Ranks", value: String(n), unit: "" },
        { label: "Cores each", value: String(coresPerRank), unit: "" },
        { label: "HBM budget each", value: gib(budget), unit: "GiB", tone: "hbm" },
        ...writes(p, v),
      ],
      finding: spread
        ? "Three of every four reads leave the tile, and part 1 measured what that costs."
        : snc
          ? "No weight ever leaves its tile. The price is capacity: each rank must live within a quarter of the HBM, "
            + "and more ranks have to add up their results."
          : "Simple, and every core can use all 64 GiB of HBM, but reads go to all four tiles.",
      table: {
        head: ["Layout", "Ranks per socket", "Cores", "HBM budget"],
        rows: [
          ["Quadrant", "1", "56", "56 GiB"],
          ["SNC4, a rank is a domain", "4", "14", "14 GiB"],
          ["SNC4, a rank is a socket", "1", "56", "56 GiB, spread"],
        ],
      },
      placeholder: v.source ? undefined : PLACEHOLDER,
      note: "Llama 3.1 8B, a text of 4,096 tokens. The pale dots are partial sums between ranks; with several ranks per socket, "
        + "they are added inside each socket first, so the links carry no more than before.",
      sources: [THESIS.ranks, THESIS.exchange, THESIS.bound],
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
  const starred = !v.source;
  return {
    scene: engineScene(s, p, v),
    panel: {
      title: "Choose your own configuration",
      body: "Every choice from this part in one place. Change one thing at a time and watch where the bytes come from.",
      controls: [
        MODEL, SOCKETS, CLUSTER, ...(s.cluster === "snc4" ? [UNIT] : []),
        uses(s, all, "Use of memory"), ...(s.use === "rows" ? [ddrCores(s)] : []), context(s),
      ],
      stats: [],
      capacity: capacity(p),
      finding: placementOrSplit(s, p),
      table: {
        head: ["Tokens per second", "Quadrant", "SNC4"],
        rows: all.map((use) => [USES[use].label, cell(use, "quad"), cell(use, "snc4")]),
      },
      placeholder: starred ? `${PLACEHOLDER} Placeholders carry a star in the table.` : undefined,
      note: "Flat mode, 8-bit weights. The memory shown is that of one socket.",
      sources: [THESIS.planner, THESIS.ranks, THESIS.hybrid, THESIS.bound],
    },
  };
}
function placementOrSplit(s: State, p: Plan) {
  if (s.use === "rows") return togetherFinding(s, p);
  if (p.fits) return placementFinding(p);
  return `HBM alone would have to hold ${gib(sum(p.hbm) * p.layout.perSocket)} GiB per socket, and the engine may use 56. `
    + "It refuses to start.";
}

export function describeEngine(s: State, chapter: EngineId): View {
  switch (chapter) {
    case "token": return token(s);
    case "placement": return placement(s);
    case "together": return together(s);
    case "exchange": return exchange(s);
    case "ranks": return ranks(s);
    case "results": return results(s);
  }
}
