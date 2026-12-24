/**
 * How fast one configuration writes: a measured rate when there is one, and until
 * then a PLACEHOLDER, which the page marks as such wherever it appears.
 *
 * The placeholder is the thesis's bandwidth bound (bytes read per token over the read
 * rate of each memory) with the rates measured in part 1.  It moves in the right
 * direction when a control changes, and it is not a result of the engine.
 */
import { curves, measured } from "../data";
import raw from "../data/engine-results.json";
import type { State } from "../state";
import type { Plan } from "./plan";

export interface Measured { tokensPerSecond: number; src: string }
type Run = Pick<State, "model" | "context" | "use" | "sockets" | "cluster" | "unit" | "ddrCores">;

export const cellOf = (s: Run) => [
  s.model, `${s.sockets}s`, s.cluster === "quad" ? "quad" : `snc4-${s.unit}`,
  s.use === "rows" ? `rows-c${s.ddrCores}` : s.use, `d${s.context}`,
].join("-");

function along(curve: [number, number][], x: number) {
  const i = Math.max(1, curve.findIndex(([px]) => px >= x));
  const [[x0, y0], [x1, y1]] = [curve[i - 1], curve[i]];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}

/** The engine's rule: the given number of a socket's 56 cores, scaled to the team, at least one. */
export const ddrTeam = (ddrCores: number, team: number) => Math.max(1, Math.floor((ddrCores * team + 28) / 56));

/** GB/s that one rank reads from each memory with the given numbers of cores. */
function rates(plan: Plan, cluster: State["cluster"], hbmCores: number, ddrCores: number) {
  const { perSocket, spread } = plan.layout;
  const quad = cluster === "quad";
  let hbmTop = measured(quad ? "quad.hbm.read56" : "snc4.hbm.read56").value / perSocket;
  const ddrTop = measured(quad ? "quad.ddr.read56" : "snc4.ddr.read56").value / perSocket;
  // A socket-wide rank under SNC4 finds three quarters of its pages on other tiles.
  if (spread) {
    const near = measured("distance.own.read").value;
    hbmTop *= (near + measured("distance.d1.read").value + measured("distance.d2.read").value
      + measured("distance.d3.read").value) / (4 * near);
  }
  const [hbmCurve, ddrCurve] = perSocket === 4
    ? [curves["snc4.hbm.domain"], curves["snc4.ddr.domain"]] : [curves["quad.hbm"], curves["quad.ddr"]];
  const hbm = hbmCores ? Math.min(hbmTop, along(hbmCurve, hbmCores)) : 0;
  const ddr = ddrCores ? Math.min(ddrTop, along(ddrCurve, ddrCores)) : 0;
  // Together the two memories never deliver more than HBM alone.
  const squeeze = Math.min(1, hbmTop / (hbm + ddr));
  return { hbm: hbm * squeeze, ddr: ddr * squeeze };
}

export interface Stretch {
  from: number; to: number;
  /** Seconds for these layers, and the mean GB/s one rank reads from each memory meanwhile. */
  seconds: number; hbm: number; ddr: number;
  /** The part of each rate that fetches the KV cache. */
  kvHbm: number; kvDdr: number;
}
export interface Speed {
  tokensPerSecond: number;
  /** Where the number comes from; null while it is a placeholder. */
  source: string | null;
  /** One token, as stretches of layers that behave alike. */
  stretches: Stretch[];
}

export function speed(s: Run, p: Plan, results: Record<string, Measured> = raw.cells): Speed {
  const team = p.layout.coresPerRank;
  const { layers } = p.model;
  const whole = { hbm: rates(p, s.cluster, team, 0).hbm * 1e9, ddr: rates(p, s.cluster, 0, team).ddr * 1e9 };
  const nd = ddrTeam(s.ddrCores, team);
  const shared = rates(p, s.cluster, team - nd, nd);

  const weights = (p.read.weightsHbm + p.read.weightsDdr) / layers;
  const kv = (p.read.kvHbm + p.read.kvDdr) / layers;
  const edges = [...new Set([0, p.use === "rows" ? layers : p.weightLayers, p.kvLayers, layers])].sort((a, b) => a - b);
  const stretches = edges.slice(1).map((to, i): Stretch => {
    const from = edges[i];
    const share = p.use === "rows" ? p.ddrShare : from < p.weightLayers ? 0 : 1;
    const kvHbm = from < p.kvLayers ? kv : 0;
    const wh = weights * (1 - share);
    const wd = weights * share;
    const time = (p.use === "rows"
      ? Math.max(wh / (shared.hbm * 1e9), wd / (shared.ddr * 1e9)) : wh / whole.hbm + wd / whole.ddr)
      + kvHbm / whole.hbm + (kv - kvHbm) / whole.ddr;
    return {
      from, to, seconds: time * (to - from),
      hbm: (wh + kvHbm) / time / 1e9, ddr: (wd + kv - kvHbm) / time / 1e9,
      kvHbm: kvHbm / time / 1e9, kvDdr: (kv - kvHbm) / time / 1e9,
    };
  });
  const bound = 1 / stretches.reduce((t, x) => t + x.seconds, 0);
  const known = results[cellOf(s)];
  if (!known) return { tokensPerSecond: bound, source: null, stretches };
  // A measured rate also sets the pace of the animation.
  const slower = bound / known.tokensPerSecond;
  return {
    tokensPerSecond: known.tokensPerSecond, source: known.src,
    stretches: stretches.map((x) => ({
      ...x, seconds: x.seconds * slower,
      hbm: x.hbm / slower, ddr: x.ddr / slower, kvHbm: x.kvHbm / slower, kvDdr: x.kvDdr / slower,
    })),
  };
}
