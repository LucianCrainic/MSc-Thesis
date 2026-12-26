/** What the moving picture says in words and numbers.  Pure: the page only shows the results. */
import type { Hit } from "./scene/socket";
import type { SceneView } from "./scene/stage";
import type { Tier } from "./scene/routes";

export const MEMORY: Record<Tier, string> = { hbm: "HBM", ddr: "DDR5" };
const TIERS: Tier[] = ["hbm", "ddr"];

export type LiveKind = "flows" | "reads" | "pass" | "beats" | "none";
export const kindOf = (scene: SceneView): LiveKind =>
  scene.pass ? "pass" : scene.beats ? "beats" : scene.reads.length ? "reads" : scene.flows.length ? "flows" : "none";

/** Measured rate of each memory that is being read, over all streams. */
export const ratesOf = (scene: SceneView) =>
  TIERS.map((tier) => ({ tier, gbs: scene.flows.filter((f) => f.tier === tier).reduce((sum, f) => sum + f.gbs, 0) }))
    .filter((r) => r.gbs > 0);

/** Data read so far: the rate, times the seconds a visitor has watched. */
export function moved(gbs: number, seconds: number) {
  const gb = gbs * seconds;
  return gb < 999.5 ? `${Math.round(gb)} GB` : `${(gb / 1000).toFixed(gb < 99950 ? 2 : 0)} TB`;
}

/**
 * What a part does at this moment.  Rates are given only for measured streams: the
 * engine's traffic follows from its plan and its speed, so there the picture names no number.
 */
export function doing(scene: SceneView, hit: Hit, cores: { hbm: number; ddr: number }): string | null {
  if (hit.part === "cores" || hit.part === "tiles") {
    const active = TIERS.filter((t) => cores[t] > 0).map((t) => `${cores[t]} read ${MEMORY[t]}`);
    return active.length ? `Now: ${active.join(", ")}` : null;
  }
  if (hit.part === "bridges" || hit.part === "lid") return null;
  if (scene.holds) return scene.holds[hit.part];
  const here = (d: { socket: number; tile: number }) => d.socket === hit.socket && d.tile === hit.tile;
  const read = scene.reads.find((r) => r.device.tier === hit.part && here(r.device));
  if (read) return `Now: answers in ${Math.round(read.ns)} ns`;
  if (!scene.flows.length) return null;
  const gbs = scene.flows.filter((f) => f.tier === hit.part && f.from.some(here))
    .reduce((sum, f) => sum + f.gbs / f.from.length, 0);
  if (!gbs) return "Now: not read";
  const all = ratesOf(scene).find((r) => r.tier === hit.part)!.gbs;
  const share = Math.round(all / gbs);
  return share === 1 ? `Now: ${Math.round(gbs)} GB/s` : `Now: about ${Math.round(gbs)} GB/s, an even share of ${Math.round(all)}`;
}
