/**
 * The language model as a row of slabs behind each socket: one slab per layer, its
 * weights at the back and its KV state in front, coloured by the memory that holds
 * them.  While a token is computed, the current layer rises.
 */
import { BoxGeometry, Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Vector3 } from "three";
import { COLOURS } from "../palette";
import { socketX } from "./layout";
import { approach } from "./parts";

export interface DeckView {
  layers: number;
  /** Decks drawn: one per socket that computes. */
  sockets: 1 | 2;
  /** KV state of one layer relative to its weights. */
  kv: number;
  /** Share of a layer in DDR5, or null for a layer that found no room. */
  weights: (layer: number) => number | null;
  state: (layer: number) => number | null;
}

export const DECK = { w: 8.2, z: -5.75, weights: 1.25, front: 0.72 };
const MOST = 80;
const matrix = new Matrix4();
const place = new Vector3();

export const layerX = (socket: number, layer: number, layers: number) =>
  socketX(socket) + ((layer + 0.5) / layers - 0.5) * DECK.w;

const TONES = {
  hbm: new Color(COLOURS.hbmLight), ddr: new Color(COLOURS.ddrLight), none: new Color(COLOURS.absent),
};
const LIT = new Color("#ffffff");

/** Heights of the pieces of one layer: in HBM, in DDR5, nowhere. */
type Piece = "hbm" | "ddr" | "none";
const PIECES: Piece[] = ["hbm", "ddr", "none"];
const heights = (share: number | null, height: number): Record<Piece, number> => ({
  hbm: share === null ? 0 : height * (1 - share),
  ddr: share === null ? 0 : height * share,
  none: share === null ? height : 0,
});

class Row {
  readonly meshes: InstancedMesh[];
  private readonly now = Array.from({ length: MOST }, () => ({ hbm: 0, ddr: 0, none: 0 }));
  private readonly goal = Array.from({ length: MOST }, () => ({ hbm: 0, ddr: 0, none: 0 }));

  constructor(private readonly socket: number, private readonly z: number, depth: number, private readonly pale: number) {
    const box = new BoxGeometry(1, 1, depth).translate(0, 0.5, 0);
    this.meshes = PIECES.map((piece) => {
      const mesh = new InstancedMesh(box, new MeshStandardMaterial({
        roughness: 0.6, transparent: piece === "none", opacity: piece === "none" ? 0.4 : 1,
      }), MOST);
      mesh.frustumCulled = false;
      mesh.castShadow = piece !== "none";
      for (let i = 0; i < MOST; i++) mesh.setColorAt(i, TONES[piece]);
      return mesh;
    });
  }

  set(layers: number, share: (layer: number) => number | null, height: number) {
    this.goal.forEach((g, i) => Object.assign(g, heights(i < layers ? share(i) : 0, i < layers ? height : 0)));
  }

  /** `cursor` is the layer being computed, or null when nothing runs. */
  update(dt: number, layers: number, cursor: number | null) {
    let moving = false;
    const thickness = (DECK.w / layers) * 0.72;
    const colour = new Color();
    this.now.forEach((now, i) => {
      // A crest around the current layer; a longer one for thinner slabs.
      const near = cursor === null ? 0 : Math.max(0, 1 - Math.abs(i + 0.5 - cursor) / (layers / 26));
      let y = near * 0.2;
      PIECES.forEach((piece, p) => {
        const before = now[piece];
        now[piece] = approach(before, this.goal[i][piece], dt, 7);
        moving ||= before !== now[piece];
        const height = now[piece];
        place.set(layerX(this.socket, i, layers), y, this.z);
        matrix.makeScale(thickness, Math.max(1e-4, height), 1).setPosition(place);
        this.meshes[p].setMatrixAt(i, height > 1e-3 && i < layers ? matrix : HIDDEN);
        const waiting = cursor !== null && i + 0.5 > cursor ? 0.42 : 0;
        colour.copy(TONES[piece]).lerp(LIT, this.pale + near * 0.45).multiplyScalar(1 - waiting * (1 - near));
        this.meshes[p].setColorAt(i, colour);
        y += height;
      });
    });
    for (const mesh of this.meshes) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
    return moving;
  }
}
const HIDDEN = new Matrix4().makeScale(0, 0, 0);

export class Decks {
  readonly group = new Group();
  private readonly rows = [0, 1].map((socket) => ({
    weights: new Row(socket, DECK.z, 0.8, 0), kv: new Row(socket, DECK.z + DECK.front, 0.42, 0.28),
  }));
  private layers = MOST;
  private cursor: number | null = null;
  private settled = true;

  constructor() {
    for (const { weights, kv } of this.rows) this.group.add(...weights.meshes, ...kv.meshes);
  }

  set(view: DeckView | null) {
    if (view) this.layers = view.layers;
    this.rows.forEach(({ weights, kv }, socket) => {
      const layers = view && socket < view.sockets ? view.layers : 0;
      weights.set(layers, view?.weights ?? (() => 0), DECK.weights);
      kv.set(layers, view?.state ?? (() => 0), DECK.weights * (view?.kv ?? 0));
    });
    this.settled = false;
  }

  update(dt: number, cursor: number | null) {
    if (this.settled && cursor === this.cursor) return false;
    this.cursor = cursor;
    let moving = false;
    for (const { weights, kv } of this.rows) {
      moving = weights.update(dt, this.layers, cursor) || moving;
      moving = kv.update(dt, this.layers, cursor) || moving;
    }
    this.settled = !moving;
    return true;
  }
}
