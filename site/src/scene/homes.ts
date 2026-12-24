/**
 * Dotted lines from the layer being computed to the memories that hold it: from its
 * weights, and from its KV cache.  Every rank spreads or splits a layer over all four
 * tiles, so each line ends at all four stacks, or at the modules of all four tiles.
 */
import { Color, InstancedMesh, Matrix4, MeshBasicMaterial, QuadraticBezierCurve3, SphereGeometry, Vector3 } from "three";
import { DECK, KV_Z, TONES, type DeckView } from "./deck";
import { DIMM, HBM_TOP, TILES, dimmCentre, hbmCentre, socketX } from "./layout";
import type { Tier } from "./routes";

const BEADS = 30;
const LINES = 2 * 2 * 2 * TILES;
const matrix = new Matrix4();
const point = new Vector3();

function end(socket: number, tile: number, tier: Tier) {
  return tier === "hbm" ? hbmCentre(socket, tile).setY(HBM_TOP + 0.45)
    : dimmCentre(socket, tile, 0).lerp(dimmCentre(socket, tile, 1), 0.5).setY(DIMM.h + 0.05);
}

export class Homes {
  readonly mesh = new InstancedMesh(new SphereGeometry(0.042, 8, 6), new MeshBasicMaterial({ toneMapped: false }), LINES * BEADS);
  private view: DeckView | null = null;

  constructor() {
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.setColorAt(0, new Color());
  }

  set(view: DeckView | null) {
    this.view = view;
  }

  update(cursor: number | null) {
    let n = 0;
    const { view } = this;
    if (view && cursor !== null) {
      const layer = Math.min(view.layers - 1, Math.floor(cursor));
      const x = (cursor / view.layers - 0.5) * DECK.w;
      const tiers = (share: number | null): Tier[] =>
        (share === null ? [] : [...(share < 1 ? ["hbm" as const] : []), ...(share > 0 ? ["ddr" as const] : [])]);
      for (let socket = 0; socket < view.sockets; socket++) {
        const lines = (from: Vector3, share: number | null, tones: Record<Tier, Color>) => {
          for (const tier of tiers(share)) for (let tile = 0; tile < TILES; tile++) {
            const to = end(socket, tile, tier);
            const top = from.clone().lerp(to, 0.45).setY(Math.max(from.y, to.y) + 0.35 + 0.13 * from.distanceTo(to));
            const curve = new QuadraticBezierCurve3(from, top, to);
            for (let k = 0; k < BEADS; k++) {
              curve.getPoint((k + 0.5) / BEADS, point);
              this.mesh.setMatrixAt(n, matrix.makeTranslation(point));
              this.mesh.setColorAt(n++, tones[tier]);
            }
          }
        };
        lines(new Vector3(socketX(socket) + x, DECK.weights + 0.2, DECK.z), view.weights(layer), TONES.weights);
        lines(new Vector3(socketX(socket) + x, DECK.weights * view.kv + 0.25, KV_Z), view.state(layer), TONES.kv);
      }
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }
}
