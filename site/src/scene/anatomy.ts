/**
 * The inside of one piece: a core lifted out of its tile and enlarged, and the
 * vertical connections of one HBM stack.  Blocks and their sizes follow the thesis,
 * section "Cores and caches"; their arrangement is schematic.
 */
import { BoxGeometry, Color, Group, Mesh, MeshPhysicalMaterial, MeshBasicMaterial, Object3D, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { COLOURS } from "../palette";
import { CORE, CORES_PER_TILE, CORE_TOP, HBM, HBM_LAYERS, PACKAGE, coreCentre, hbmCentre } from "./layout";
import { approach } from "./parts";

interface Block { id: string; title: string; detail: string; x: number; z: number; w: number; d: number; colour: string;
  /** Height above the base once the core is open. */
  lift: number; lean: number }

/** Width of the enlarged core, and how far it rises. */
export const INSIDE = { size: 2.3, rise: 1.25 };
const PLATE = 0.12;
const THICK = 0.2;

export const BLOCKS: Block[] = [
  { id: "l2", title: "L2 cache", detail: "2 MiB, private", x: -0.72, z: 0, w: 0.66, d: 2.06, colour: "#c4556f", lift: 0.16, lean: 0.9 },
  { id: "l1", title: "L1 data cache", detail: "48 KiB", x: -0.02, z: -0.62, w: 0.58, d: 0.8, colour: "#f0a7a4", lift: 0.42, lean: 0.5 },
  { id: "vector-a", title: "Two vector units", detail: "512 bits each", x: 0.7, z: -0.8, w: 0.68, d: 0.42, colour: "#f3d3a0", lift: 0.42, lean: 0 },
  { id: "vector-b", title: "", detail: "", x: 0.7, z: -0.32, w: 0.68, d: 0.42, colour: "#f3d3a0", lift: 0.42, lean: 0 },
  { id: "amx", title: "Matrix unit (AMX)", detail: "8 registers of 1 KiB", x: 0.34, z: 0.52, w: 1.36, d: 0.94, colour: "#9b78cf", lift: 0.16, lean: 0 },
];
const REGISTERS = 8;

/** Where a block of the enlarged core ends up, at its top. */
export function blockTop(core: number, block: Block) {
  const home = coreCentre(0, core);
  return new Vector3(home.x + block.x, CORE_TOP + INSIDE.rise + PLATE + block.lift + THICK, home.z + block.z);
}

export class CoreInside {
  readonly group = new Group();
  readonly pickable: Object3D[] = [];
  private readonly body = new Group();
  private readonly blocks: Mesh[];
  private readonly thread: Mesh;
  private readonly home = new Vector3();
  private core: number | null = null;
  private t = 0;
  private goal = 0;

  constructor(private readonly socket: number) {
    const lacquer = (colour: string) => new MeshPhysicalMaterial({ color: colour, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25 });
    const slab = (w: number, h: number, d: number, colour: string) => {
      const mesh = new Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.03).translate(0, h / 2, 0), lacquer(colour));
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.hit = () => ({ part: "cores", socket, tile: Math.floor((this.core ?? 0) / CORES_PER_TILE), index: this.core ?? 0 });
      this.pickable.push(mesh);
      return mesh;
    };
    const plate = slab(INSIDE.size, PLATE, INSIDE.size, COLOURS.tile);
    this.blocks = BLOCKS.map((b) => slab(b.w, THICK, b.d, b.colour));
    const amx = this.blocks[this.blocks.length - 1];
    for (let i = 0; i < REGISTERS; i++) {
      const register = new Mesh(new BoxGeometry(0.11, 0.03, 0.7), lacquer("#e4d6fb"));
      register.position.set((i - (REGISTERS - 1) / 2) * 0.155, THICK + 0.012, 0);
      amx.add(register);
    }
    this.body.add(plate, ...this.blocks);
    this.thread = new Mesh(
      new BoxGeometry(CORE.size, 1, CORE.size).translate(0, 0.5, 0),
      new MeshBasicMaterial({ color: new Color(COLOURS.gold), transparent: true, opacity: 0.22, depthWrite: false }),
    );
    this.group.add(this.body, this.thread);
    this.group.visible = false;
  }

  set(core: number | null) {
    this.goal = core === null ? 0 : 1;
    if (core === null || core === this.core) return;
    this.core = core;
    this.t = 0;
    this.home.copy(coreCentre(this.socket, core)).setY(CORE_TOP);
  }

  update(dt: number) {
    if (this.t === this.goal) return false;
    this.t = approach(this.t, this.goal, dt, 4.5);
    const { t } = this;
    const small = CORE.size / INSIDE.size;
    this.body.scale.setScalar(small + (1 - small) * t);
    this.body.position.copy(this.home);
    this.body.position.y += t * INSIDE.rise;
    // The blocks leave the plate once the core is well out of its tile.
    const apart = Math.max(0, (t - 0.45) / 0.55);
    this.blocks.forEach((mesh, i) => mesh.position.set(BLOCKS[i].x, PLATE + apart * BLOCKS[i].lift, BLOCKS[i].z));
    this.thread.position.copy(this.home);
    this.thread.scale.y = Math.max(1e-3, t * INSIDE.rise);
    this.group.visible = t > 0.01;
    return true;
  }
}

/** How far the dies of a stack are drawn apart, one from the next. */
export const DIE_GAP = 0.2;
export const stackTop = (gap = DIE_GAP) => PACKAGE.h + HBM.base + HBM_LAYERS * HBM.layer + HBM_LAYERS * gap;

export class Vias {
  readonly group = new Group();
  private readonly columns: Mesh[] = [];
  private t = 0;
  private goal = 0;
  private tile: number | null = null;

  constructor(private readonly socket: number) {
    const gold = new MeshPhysicalMaterial({ color: "#fff0cf", metalness: 0.4, roughness: 0.3 });
    for (const x of [-0.45, -0.27, -0.09, 0.09, 0.27, 0.45]) for (const z of [-0.12, 0.12]) {
      const column = new Mesh(new BoxGeometry(0.035, 1, 0.035).translate(0, 0.5, 0), gold);
      column.position.set(x, 0, z);
      this.columns.push(column);
    }
    this.group.add(...this.columns);
    this.group.visible = false;
  }

  set(tile: number | null) {
    this.goal = tile === null ? 0 : 1;
    if (tile === null || tile === this.tile) return;
    this.tile = tile;
    this.t = 0;
    this.group.position.copy(hbmCentre(this.socket, tile)).setY(PACKAGE.h);
  }

  update(dt: number) {
    if (this.t === this.goal) return false;
    this.t = approach(this.t, this.goal, dt, 6);
    for (const column of this.columns) column.scale.y = Math.max(1e-3, (stackTop(DIE_GAP * this.t) - PACKAGE.h - HBM.layer));
    this.group.visible = this.t > 0.02;
    return true;
  }
}
