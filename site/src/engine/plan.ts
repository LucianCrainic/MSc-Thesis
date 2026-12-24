/**
 * What fits where: the placement arithmetic of the engine's planner.
 *
 * A port of `plan_layers` and its helpers in tools/hybrid_limits.py of the engine
 * repository (revision 6be6533), which reproduce the planner's layer counts.  All
 * of it follows from model dimensions and budgets; nothing here is a measurement.
 * plan.test.ts holds it to the counts recorded in the thesis.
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

/** Q8_0 with groups of 64: one byte per weight and one FP32 scale per group. */
const BYTES_PER_WEIGHT = 1 + 4 / 64;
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
export const layerBytes = (m: Model, ranks: number) => (layerParams(m) * BYTES_PER_WEIGHT) / ranks;
const vocabBytes = (m: Model, ranks: number) => (m.vocab * m.dim * BYTES_PER_WEIGHT) / ranks;
/** Weights read for every token: all layers and the classifier. */
export const weightBytes = (m: Model, ranks = 1) => m.layers * layerBytes(m, ranks) + vocabBytes(m, ranks);

/** K and V in FP32, one layer of one rank, per position. */
const kvBytes = (m: Model, ranks: number) => (2 * m.kvHeads * m.headDim * 4) / ranks;
/** K and V that every new token reads back. */
export const kvRead = (m: Model, context: number, ranks = 1) => m.layers * kvBytes(m, ranks) * context;

/** Activations, exchange buffers and logits; fitted to plan reports for the 70B, estimated for the 8B. */
const workBytes = (m: Model, layout: Layout, allocated: number) =>
  (m.layers === 80 ? 325.2e6 + (1976.5 * allocated * 2) / layout.sockets : 0.5 * GIB);

/** The last rows of the seven matrices of every layer, in whole blocks of 32 rows. */
function rowsInDdr(m: Model, ranks: number, fraction: number) {
  const q = m.heads * m.headDim;
  const kv = m.kvHeads * m.headDim;
  const shapes = [
    [q / ranks, m.dim], [kv / ranks, m.dim], [kv / ranks, m.dim], [m.dim, q / ranks],
    [m.hidden / ranks, m.dim], [m.hidden / ranks, m.dim], [m.dim, m.hidden / ranks],
  ];
  const cells = shapes.reduce((sum, [rows, columns]) => sum + Math.floor((fraction * rows) / 32) * 32 * columns, 0);
  return cells * BYTES_PER_WEIGHT * m.layers;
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

export function plan(s: Pick<State, "model" | "context" | "use" | "sockets" | "cluster" | "unit">): Plan {
  const m = MODELS[s.model];
  const layout = layoutOf(s);
  const { ranks, budget } = layout;
  const allocated = Math.min(LONGEST, s.context + HEADROOM);

  const layer = layerBytes(m, ranks);
  const vocab = vocabBytes(m, ranks);
  const norms = (2 * m.layers + 1) * m.dim * 4;
  const work = workBytes(m, layout, allocated);
  /** K, V and the BF16 copy of both that prefill reads: three equal slices. */
  const kvLayer = kvBytes(m, ranks) * allocated * 1.5;
  const packed = m.layers * layer;
  const readKv = kvBytes(m, ranks) * s.context;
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

  // Row split: the same KV layers in HBM, and the smallest share of rows in DDR5 that makes room.
  const spill = all * layer + kvLayers * kvLayer - free;
  let rows = rowsInDdr(m, ranks, 0.2);
  if (spill > 0) {
    for (let f = 0; f <= 0.9; f += 0.001) {
      rows = rowsInDdr(m, ranks, f);
      if (rows >= spill) break;
    }
  }
  return build(all, kvLayers, rows, false);
}

export const sum = (h: Holding) => h.weights + h.kv + h.packed + h.work;

/** FP32 partial sums that cross between the sockets for one token: two reductions per layer, both directions. */
export const partialBytes = (m: Model) => m.dim * 4;
export const crossingBytes = (m: Model) => 2 * m.layers * 2 * partialBytes(m);
