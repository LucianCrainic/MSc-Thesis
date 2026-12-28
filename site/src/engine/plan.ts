/**
 * What fits where: the placement arithmetic of the engine's planner.
 *
 * A port of `plan_layers` and its helpers in tools/hybrid_limits.py of the engine
 * repository (revision 6be6533), which reproduce the planner's layer counts, and of the
 * split of the packed copies in src/model/tp.c (revision 4339eb0).  All of it follows from
 * model dimensions and budgets; nothing here is a measurement.  plan.test.ts holds it to
 * the plans recorded in the thesis and to the bytes counted in its measurements.
 */
import type { State } from "../state";

export const GIB = 2 ** 30;

export interface Model {
  name: string; layers: number; dim: number; hidden: number; heads: number; kvHeads: number; headDim: number;
  vocab: number;
}
export const MODELS: Record<State["model"], Model> = {
  "8b": { name: "8B", layers: 32, dim: 4096, hidden: 14336, heads: 32, kvHeads: 8, headDim: 128, vocab: 128256 },
  "70b": { name: "70B", layers: 80, dim: 8192, hidden: 28672, heads: 64, kvHeads: 8, headDim: 128, vocab: 128256 },
};

/** How the engine stores a model, which changed between the two sets of measurements in the thesis. */
export interface Format {
  /** Q8_0: one byte per weight, and one FP32 scale for a group of this many weights. */
  group: 32 | 64;
  /** Bytes per K or V value that decode reads, and how many times that is stored. */
  kvValue: 2 | 4;
  kvStored: number;
  /** Row split: which copy of the weights is split. With the packed one, all KV layers stay in HBM. */
  split: "packed" | "originals";
}
/** The main measurements (engine 4339eb0), which the site shows: the KV cache is kept once, in BF16. */
export const MAIN: Format = { group: 32, kvValue: 2, kvStored: 1, split: "packed" };
/** The earlier hybrid-memory measurements: FP32, and a BF16 copy of it for reading prompts. */
export const EARLIER: Format = { group: 64, kvValue: 4, kvStored: 1.5, split: "originals" };

const bytesPerWeight = (f: Format) => 1 + 4 / f.group;
/** The engine allocates this many positions beyond the filled context, up to the model's limit. */
const HEADROOM = 256;
const LONGEST = 131072;

export interface Layout {
  sockets: 1 | 2;
  ranks: number;
  /** Ranks on one socket. */
  perSocket: number;
  coresPerRank: number;
  /** HBM that one rank may use. */
  budget: number;
  /** A rank that spans four domains spreads its pages over them. */
  spread: boolean;
}

export function layoutOf(s: Pick<State, "sockets" | "cluster" | "unit">): Layout {
  const sockets = Number(s.sockets) as 1 | 2;
  const split = s.cluster === "snc4" && s.unit === "domain";
  const perSocket = split ? 4 : 1;
  return {
    sockets, perSocket, ranks: sockets * perSocket, coresPerRank: 56 / perSocket,
    // 56 GiB on a 64 GiB node; seven eighths of a 16 GiB node, which is the same share.
    budget: (56 / perSocket) * GIB,
    spread: s.cluster === "snc4" && !split,
  };
}

const layerParams = (m: Model) => {
  const q = m.heads * m.headDim;
  const kv = m.kvHeads * m.headDim;
  return m.dim * (q + 2 * kv) + m.dim * q + 2 * m.hidden * m.dim + m.dim * m.hidden;
};
export const layerBytes = (m: Model, ranks: number, f = MAIN) => (layerParams(m) * bytesPerWeight(f)) / ranks;
const vocabBytes = (m: Model, ranks: number, f: Format) => (m.vocab * m.dim * bytesPerWeight(f)) / ranks;
/** Weights read for every token: all layers and the classifier. */
export const weightBytes = (m: Model, ranks = 1, f = MAIN) => m.layers * layerBytes(m, ranks, f) + vocabBytes(m, ranks, f);

/** K and V as decode reads them, one layer of one rank, per position. */
const kvBytes = (m: Model, ranks: number, f: Format) => (2 * m.kvHeads * m.headDim * f.kvValue) / ranks;
/** K and V that every new token reads back. */
export const kvRead = (m: Model, context: number, ranks = 1, f = MAIN) => m.layers * kvBytes(m, ranks, f) * context;

/** Activations, exchange buffers and logits; fitted to plan reports for the 70B, estimated for the 8B. */
const workBytes = (m: Model, layout: Layout, allocated: number) =>
  (m.layers === 80 ? 325.2e6 + (1976.5 * allocated * 2) / layout.sockets : 0.5 * GIB);

/** The last rows of the seven matrices of every layer, in whole blocks of 32 rows. */
function rowsInDdr(m: Model, ranks: number, fraction: number, f: Format) {
  const q = m.heads * m.headDim;
  const kv = m.kvHeads * m.headDim;
  const shapes = [
    [q / ranks, m.dim], [kv / ranks, m.dim], [kv / ranks, m.dim], [m.dim, q / ranks],
    [m.hidden / ranks, m.dim], [m.hidden / ranks, m.dim], [m.dim, m.hidden / ranks],
  ];
  const cells = shapes.reduce((sum, [rows, columns]) => sum + Math.floor((fraction * rows) / 32) * 32 * columns, 0);
  return cells * bytesPerWeight(f) * m.layers;
}

export interface Holding { weights: number; kv: number; packed: number; work: number }
export interface Plan {
  model: Model;
  layout: Layout;
  use: State["use"];
  context: number;
  /** False when the engine refuses to start: the HBM charge exceeds the budget. */
  fits: boolean;
  /** Layers, counted from the first, whose weights and KV cache are in HBM. */
  weightLayers: number;
  kvLayers: number;
  /** Row split: share of every layer's rows in DDR5. */
  ddrShare: number;
  /** Bytes one rank reserves in each memory. */
  hbm: Holding;
  ddr: Holding;
  /** Bytes one rank reads for one token. */
  read: { weightsHbm: number; weightsDdr: number; kvHbm: number; kvDdr: number };
}

export function plan(s: Pick<State, "model" | "context" | "use" | "sockets" | "cluster" | "unit">, f = MAIN): Plan {
  const m = MODELS[s.model];
  const layout = layoutOf(s);
  const { ranks, budget } = layout;
  const allocated = Math.min(LONGEST, s.context + HEADROOM);

  const layer = layerBytes(m, ranks, f);
  const vocab = vocabBytes(m, ranks, f);
  const norms = (2 * m.layers + 1) * m.dim * 4;
  const work = workBytes(m, layout, allocated);
  const kvLayer = kvBytes(m, ranks, f) * allocated * f.kvStored;
  const packed = m.layers * layer;
  const readKv = kvBytes(m, ranks, f) * s.context;
  const all = m.layers;

  const build = (weightLayers: number, kvLayers: number, ddrRows: number, packedInHbm: boolean): Plan => {
    const inHbm = s.use !== "ddr";
    const weightsHbm = inHbm ? weightLayers * layer - ddrRows + vocab : 0;
    const weightsDdr = all * layer + vocab - weightsHbm;
    const hbm: Holding = {
      weights: weightsHbm + (inHbm ? norms : 0), kv: kvLayers * kvLayer,
      packed: packedInHbm ? packed : 0, work: inHbm ? work + (packedInHbm ? vocab : 0) : 0,
    };
    return {
      model: m, layout, use: s.use, context: s.context,
      fits: sum(hbm) <= budget, weightLayers, kvLayers, ddrShare: ddrRows / (all * layer), hbm,
      ddr: {
        weights: weightsDdr + (inHbm ? 0 : norms), kv: (all - kvLayers) * kvLayer,
        packed: packedInHbm ? 0 : packed, work: (inHbm ? 0 : work) + (packedInHbm ? 0 : vocab),
      },
      read: { weightsHbm, weightsDdr, kvHbm: kvLayers * readKv, kvDdr: (all - kvLayers) * readKv },
    };
  };

  if (s.use === "ddr") return build(0, 0, 0, false);
  if (s.use === "hbm") return build(all, all, 0, true);

  // The planner's order: classifier, then as many weight layers as fit, then KV layers.
  const free = budget - work - vocab - norms;
  const weightLayers = Math.max(0, Math.min(all, Math.floor(free / layer)));
  const kvLayers = Math.max(0, Math.min(all, Math.floor((free - weightLayers * layer) / kvLayer)));
  if (s.use === "layers") return build(weightLayers, kvLayers, 0, false);

  // Row split: the smallest share of rows in DDR5 that makes room.  The split of the packed copies
  // keeps every KV layer in HBM; the earlier one kept the KV layers of the plan above, and moved
  // a fifth of the rows even when everything fitted.
  const keptKv = f.split === "packed" ? all : kvLayers;
  const spill = all * layer + keptKv * kvLayer - free;
  let rows = f.split === "packed" ? 0 : rowsInDdr(m, ranks, 0.2, f);
  if (spill > 0) {
    for (let x = 0; x <= 0.9; x += 0.001) {
      rows = rowsInDdr(m, ranks, x, f);
      if (rows >= spill) break;
    }
  }
  return build(all, keptKv, rows, false);
}

export const sum = (h: Holding) => h.weights + h.kv + h.packed + h.work;

/** FP32 partial sums that cross between the sockets for one token: two reductions per layer, both directions. */
export const partialBytes = (m: Model) => m.dim * 4;
export const crossingBytes = (m: Model) => 2 * m.layers * 2 * partialBytes(m);
