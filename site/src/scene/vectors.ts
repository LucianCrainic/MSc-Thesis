/**
 * The vector that the ranks add up, drawn next to each rank and cut into slices.  The
 * height of a slice is the share of all ranks whose partial sums it already contains, so
 * a full green slice is a finished one.
 */
import { BoxGeometry, Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial } from "three";
import { COLOURS } from "../palette";
import { SUM, sliceCentre } from "./layout";
import { approach } from "./parts";

export interface VectorView { sockets: 1 | 2; perSocket: number }
/** Share of the ranks' partial sums in a slice of a rank's copy, from 0 to 1. */
export type Sums = (rank: number, slice: number) => number;

const MOST = 2 * 4 * 4;
const PARTIAL = new Color(COLOURS.partial);
const HALF = new Color(COLOURS.sums);
const WHOLE = new Color(COLOURS.done);
const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const matrix = new Matrix4();
const colour = new Color();

export class Vectors {
  readonly group = new Group();
  private readonly fill: InstancedMesh;
  /** The full height, as an empty glass. */
  private readonly glass: InstancedMesh;
  private readonly now = new Array<number>(MOST).fill(0);
  private readonly goal = new Array<number>(MOST).fill(0);
  private view: VectorView | null = null;
  private shown = 0;
  private settled = true;

  constructor() {
    const box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    this.fill = new InstancedMesh(box, new MeshStandardMaterial({ roughness: 0.45 }), MOST);
    this.glass = new InstancedMesh(box, new MeshStandardMaterial({
      color: COLOURS.sums, transparent: true, opacity: 0.16, depthWrite: false,
    }), MOST);
    for (const mesh of [this.fill, this.glass]) mesh.frustumCulled = false;
    this.fill.castShadow = true;
    this.fill.setColorAt(0, PARTIAL);
    this.group.add(this.fill, this.glass);
    this.group.visible = false;
  }

  set(view: VectorView | null) {
    if (view?.sockets !== this.view?.sockets || view?.perSocket !== this.view?.perSocket) {
      this.now.fill(0);
      this.shown = 0;
    }
    this.view = view;
    this.group.visible = view !== null;
    this.settled = false;
  }

  pour(sums: Sums) {
    if (!this.view) return;
    const { sockets, perSocket } = this.view;
    for (let r = 0; r < sockets * perSocket; r++) for (let j = 0; j < perSocket; j++) this.goal[r * perSocket + j] = sums(r, j);
    this.settled = false;
  }

  update(dt: number) {
    if (this.settled || !this.view) return false;
    const { sockets, perSocket } = this.view;
    const count = sockets * perSocket * perSocket;
    let moving = this.shown !== (this.shown = approach(this.shown, 1, dt, 5));
    for (let i = 0; i < MOST; i++) {
      if (i >= count) {
        this.fill.setMatrixAt(i, HIDDEN);
        this.glass.setMatrixAt(i, HIDDEN);
        continue;
      }
      const before = this.now[i];
      // A new sum starts from nothing at once; adding to one takes a moment.
      const now = this.now[i] = this.goal[i] === 0 ? 0 : approach(before, this.goal[i], dt, 6);
      moving ||= before !== now;
      const at = sliceCentre(perSocket, Math.floor(i / perSocket), i % perSocket);
      const width = SUM.width(perSocket) * 0.9;
      const height = SUM.h * this.shown;
      this.fill.setMatrixAt(i, now > 1e-3 ? matrix.makeScale(width * 0.94, height * now, SUM.d * 0.9).setPosition(at) : HIDDEN);
      this.glass.setMatrixAt(i, matrix.makeScale(width, height, SUM.d).setPosition(at));
      colour.copy(PARTIAL).lerp(HALF, Math.min(1, now * 2));
      if (now > 0.9) colour.lerp(WHOLE, (now - 0.9) * 10);
      this.fill.setColorAt(i, colour);
    }
    for (const mesh of [this.fill, this.glass]) mesh.instanceMatrix.needsUpdate = true;
    this.fill.instanceColor!.needsUpdate = true;
    this.settled = !moving;
    return true;
  }
}
