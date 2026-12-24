/** NUMA domains drawn on the board, and measured bandwidth drawn as columns. */
import {
  BoxGeometry, type Color, EdgesGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
  MeshStandardMaterial,
} from "three";
import { COLOURS } from "../palette";
import { DIMM, TILE_TOP, sideX, sideZ, socketX } from "./layout";
import { approach } from "./parts";
import type { Tier } from "./routes";

export type Clustering = "quadrant" | "snc4";

const HALF_W = 4.5;
const HALF_D = 3.75;
/** Tall enough to show between the tiles, so that SNC4 visibly cuts the package. */
const WALL = 0.44;
/** Half the gap between neighbouring domains. */
const GAP = 0.035;

class Outline {
  readonly group = new Group();
  private readonly line = new MeshBasicMaterial({ transparent: true, opacity: 0 });
  private readonly floor = new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  private opacity = 0;
  goal = 0;

  constructor(cx: number, cz: number, w: number, d: number) {
    const bar = (bw: number, bd: number, x: number, z: number) => {
      const mesh = new Mesh(new BoxGeometry(bw, WALL, bd), this.line);
      mesh.position.set(x, WALL / 2, z);
      this.group.add(mesh);
    };
    const t = 0.05;
    bar(w, t, 0, -d / 2);
    bar(w, t, 0, d / 2);
    bar(t, d, -w / 2, 0);
    bar(t, d, w / 2, 0);
    const floor = new Mesh(new BoxGeometry(w, 0.006, d), this.floor);
    floor.position.y = 0.006;
    this.group.add(floor);
    this.group.position.set(cx, 0, cz);
    this.group.visible = false;
  }

  ink(colour: Color) {
    this.line.color.copy(colour);
    this.floor.color.copy(colour);
  }

  update(dt: number) {
    if (this.opacity === this.goal) return false;
    this.opacity = approach(this.opacity, this.goal, dt, 6);
    this.line.opacity = this.opacity * 0.9;
    this.floor.opacity = this.opacity * 0.07;
    // Rises into place, so that a change of clustering reads as a redrawn map.
    this.group.position.y = (1 - this.opacity) * 0.5;
    this.group.visible = this.opacity > 0.01;
    return true;
  }
}

export class Domains {
  readonly group = new Group();
  private readonly whole: Outline[] = [];
  private readonly quarter: Outline[] = [];

  constructor() {
    for (const socket of [0, 1]) {
      const x = socketX(socket);
      this.whole.push(new Outline(x, 0, HALF_W * 2, HALF_D * 2));
      for (let tile = 0; tile < 4; tile++) {
        const w = HALF_W - GAP;
        const d = HALF_D - GAP;
        this.quarter.push(new Outline(
          x + sideX(tile) * (w / 2 + GAP), sideZ(tile) * (d / 2 + GAP), w, d,
        ));
      }
    }
    for (const o of [...this.whole, ...this.quarter]) this.group.add(o.group);
  }

  set(clustering: Clustering | null, sockets: number) {
    this.whole.forEach((o, s) => { o.goal = clustering === "quadrant" && s < sockets ? 1 : 0; });
    this.quarter.forEach((o, i) => { o.goal = clustering === "snc4" && i < sockets * 4 ? 1 : 0; });
  }

  ink(colour: Color) {
    for (const o of [...this.whole, ...this.quarter]) o.ink(colour);
  }

  update(dt: number) {
    let moving = false;
    for (const o of [...this.whole, ...this.quarter]) moving = o.update(dt) || moving;
    return moving;
  }
}

/** Scene units per GB/s; the HBM interface peak becomes 5.4 units tall. */
export const COLUMN_SCALE = 5.4 / 1638.4;
export const COLUMN_BASE = { hbm: TILE_TOP + 0.45, ddr: DIMM.h + 0.12 };
export const columnX = (tier: Tier) => socketX(0) + (tier === "hbm" ? 0 : (DIMM.x[0] + DIMM.x[1]) / 2);

class Column {
  readonly group = new Group();
  private readonly solid: Mesh;
  private readonly frame: LineSegments;
  private height = 0;
  private shown = 0;
  goal = 0;

  constructor(tier: Tier, peak: number) {
    const w = tier === "hbm" ? 1.7 : 1.1;
    const box = new BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0);
    this.solid = new Mesh(box, new MeshStandardMaterial({
      color: tier === "hbm" ? COLOURS.hbm : COLOURS.ddr, roughness: 0.35,
    }));
    this.solid.castShadow = true;
    this.solid.scale.set(w, 0.001, w);
    this.frame = new LineSegments(
      new EdgesGeometry(box), new LineBasicMaterial({ transparent: true }),
    );
    this.frame.scale.set(w + 0.06, peak * COLUMN_SCALE, w + 0.06);
    this.group.add(this.solid, this.frame);
    this.group.position.set(columnX(tier), COLUMN_BASE[tier], 0);
    this.group.visible = false;
  }

  ink(colour: Color) {
    (this.frame.material as LineBasicMaterial).color.copy(colour);
  }

  update(dt: number) {
    const height = this.goal * COLUMN_SCALE;
    const shown = this.goal > 0 ? 1 : 0;
    if (this.height === height && this.shown === shown) return false;
    this.height = approach(this.height, height, dt, 5);
    this.shown = approach(this.shown, shown, dt, 6);
    this.solid.scale.y = Math.max(0.001, this.height);
    (this.frame.material as LineBasicMaterial).opacity = this.shown * 0.75;
    this.group.visible = this.shown > 0.02;
    return true;
  }
}

export class Columns {
  readonly group = new Group();
  private readonly hbm = new Column("hbm", 1638.4);
  private readonly ddr = new Column("ddr", 307.2);

  constructor() {
    this.group.add(this.hbm.group, this.ddr.group);
  }

  set(rates: { hbm: number; ddr: number } | null) {
    this.hbm.goal = rates?.hbm ?? 0;
    this.ddr.goal = rates?.ddr ?? 0;
  }

  /** The frame stands against the background, so it changes with it. */
  ink(colour: Color) {
    this.hbm.ink(colour);
    this.ddr.ink(colour);
  }

  update(dt: number) {
    const a = this.hbm.update(dt);
    return this.ddr.update(dt) || a;
  }
}
