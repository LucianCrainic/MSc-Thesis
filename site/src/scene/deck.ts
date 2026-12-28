/**
 * The language model as a row behind each socket: for every layer a solid slab, its
 * weights, and in front of it a pile of thin plates, its KV cache.  The colour is that
 * of the memory that holds them.  While a token is computed, the current layer rises
 * and a new plate lands on its pile; while a prompt is read, the piles themselves grow.
 */
import { BoxGeometry, Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Vector3 } from "three";
import { COLOURS } from "../palette";
import { socketX } from "./layout";
import { approach } from "./parts";

export interface DeckView {
  layers: number;
  /** Decks drawn: one per socket that computes. */
  sockets: 1 | 2;
  /** KV cache of one layer relative to its weights. */
  kv: number;
  /** The pass fills the cache, instead of adding one entry to it. */
  fills?: boolean;
  /** Share of a layer in DDR5, or null for a layer that found no room. */
  weights: (layer: number) => number | null;
  /** Layers without memory yet are already bound to this one. */
  bound?: "hbm" | "ddr";
  state: (layer: number) => number | null;
}

export const DECK = { w: 8.2, z: -6.55, weights: 1.25 };
export const KV_Z = -5.2;
const PLATE = { h: 0.07, pitch: 0.1, d: 0.8, most: 18 };
const MOST = 80;
const matrix = new Matrix4();
const place = new Vector3();

export const layerX = (socket: number, layer: number, layers: number) =>
  socketX(socket) + ((layer + 0.5) / layers - 0.5) * DECK.w;

/** Solid colour for weights, pale for the KV cache: the same in the piles, the memories and the traffic. */
export const TONES = {
  weights: { hbm: new Color("#ff9a24"), ddr: new Color("#4a90f0"), none: new Color(COLOURS.absent) },
  kv: { hbm: new Color("#ffe6bd"), ddr: new Color("#cfe3ff"), none: new Color(COLOURS.absent) },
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

/** The weights of every layer. */
class Slabs {
  readonly meshes: InstancedMesh[];
  private readonly now = Array.from({ length: MOST }, () => ({ hbm: 0, ddr: 0, none: 0 }));
  private readonly goal = Array.from({ length: MOST }, () => ({ hbm: 0, ddr: 0, none: 0 }));

  private empty = TONES.weights.none;

  constructor(private readonly socket: number, private readonly z: number) {
    const box = new BoxGeometry(1, 1, 0.8).translate(0, 0.5, 0);
    this.meshes = PIECES.map((piece) => {
      const mesh = new InstancedMesh(box, new MeshStandardMaterial({
        roughness: 0.6, transparent: piece === "none", opacity: piece === "none" ? 0.4 : 1,
      }), MOST);
      mesh.frustumCulled = false;
      mesh.castShadow = piece !== "none";
      for (let i = 0; i < MOST; i++) mesh.setColorAt(i, TONES.weights[piece]);
      return mesh;
    });
  }

  set(layers: number, share: (layer: number) => number | null, height: number, bound?: "hbm" | "ddr") {
    this.empty = TONES.weights[bound ?? "none"];
    this.goal.forEach((g, i) => Object.assign(g, heights(i < layers ? share(i) : 0, i < layers ? height : 0)));
  }

  /** `cursor` is the layer being computed, or null when nothing runs. */
  update(dt: number, layers: number, cursor: number | null) {
    let moving = false;
    const thickness = (DECK.w / layers) * 0.72;
    const colour = new Color();
    this.now.forEach((now, i) => {
      // A crest around the current layer; a longer one for thinner slabs.
      const near = crest(i, layers, cursor);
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
        colour.copy(piece === "none" ? this.empty : TONES.weights[piece]).lerp(LIT, near * 0.45).multiplyScalar(1 - waiting * (1 - near));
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
const crest = (i: number, layers: number, cursor: number | null) =>
  (cursor === null ? 0 : Math.max(0, 1 - Math.abs(i + 0.5 - cursor) / (layers / 26)));

/** The KV cache of every layer: a pile that stands for the text so far, and the plate of the new token. */
class Piles {
  readonly mesh = new InstancedMesh(
    new BoxGeometry(1, 1, PLATE.d).translate(0, 0.5, 0), new MeshStandardMaterial({ roughness: 0.5 }), MOST * PLATE.most,
  );
  private readonly height = Array.from({ length: MOST }, () => 0);
  private readonly goal = Array.from({ length: MOST }, () => 0);
  private tone: (layer: number) => Color = () => TONES.kv.none;
  private fills = false;

  constructor(private readonly socket: number) {
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.setColorAt(0, TONES.kv.none);
  }

  set(layers: number, view: DeckView | null) {
    this.goal.forEach((_, i) => { this.goal[i] = i < layers ? DECK.weights * (view?.kv ?? 0) : 0; });
    this.fills = Boolean(view?.fills);
    this.tone = (i) => {
      const share = view?.state(i) ?? null;
      return TONES.kv[share === null ? "none" : share ? "ddr" : "hbm"];
    };
  }

  update(dt: number, layers: number, cursor: number | null) {
    let moving = false;
    let n = 0;
    const thickness = (DECK.w / layers) * 0.72;
    const colour = new Color();
    this.height.forEach((before, i) => {
      const height = this.height[i] = approach(before, this.goal[i], dt, 7);
      moving ||= before !== height;
      if (i >= layers || height < 1e-3) return;
      const near = crest(i, layers, cursor);
      const passed = cursor === null ? 1 : Math.min(1, Math.max(0, (cursor - i) / (layers / 26)));
      const pile = height * (this.fills ? passed : 1);
      const x = layerX(this.socket, i, layers);
      const put = (y: number, h: number, light: number) => {
        this.mesh.setMatrixAt(n, matrix.makeScale(thickness, h, 1).setPosition(place.set(x, y, KV_Z)));
        colour.copy(this.tone(i)).lerp(LIT, light).multiplyScalar(cursor !== null && !passed ? 0.62 : 1);
        this.mesh.setColorAt(n++, colour);
      };
      for (let y = 0; y < pile - 1e-3; y += PLATE.pitch) put(y + near * 0.12, Math.min(PLATE.h, pile - y), 0);
      if (!this.fills && passed > 0) {
        const top = Math.ceil(pile / PLATE.pitch) * PLATE.pitch;
        put(top + (1 - passed) * 0.7, PLATE.h, 1);
      }
    });
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
    return moving;
  }
}

export class Decks {
  readonly group = new Group();
  private readonly rows = [0, 1].map((socket) => ({
    weights: new Slabs(socket, DECK.z), kv: new Piles(socket),
  }));
  private layers = MOST;
  private cursor: number | null = null;
  private settled = true;

  constructor() {
    for (const { weights, kv } of this.rows) this.group.add(...weights.meshes, kv.mesh);
  }

  set(view: DeckView | null) {
    if (view) this.layers = view.layers;
    this.rows.forEach(({ weights, kv }, socket) => {
      const layers = view && socket < view.sockets ? view.layers : 0;
      weights.set(layers, view?.weights ?? (() => 0), DECK.weights, view?.bound);
      kv.set(layers, view);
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
