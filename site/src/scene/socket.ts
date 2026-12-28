/** One socket: board, package, tiles, cores, HBM stacks and DIMMs.  Drawn after the banner in the README. */
import {
  BoxGeometry, CanvasTexture, Color, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PlaneGeometry,
  SRGBColorSpace, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { COLOURS } from "../palette";
import {
  BOARD_DEPTH, CORE, CORES, CORES_PER_TILE, DIMM, HBM, HBM_LAYERS, PACKAGE, SOCKET_HALF, TILE, TILES,
  TILE_TOP, coreCentre, dimmCentre, hbmCentre, sideX, sideZ, socketX, tileCentre,
} from "./layout";
import { CoreInside, Vias } from "./anatomy";
import { TONES } from "./deck";
import { Part, approach } from "./parts";
import type { Tier } from "./routes";

export type PartId = "tiles" | "cores" | "hbm" | "ddr" | "bridges";
/** `index` counts the pieces of that kind in the socket: cores 0 to 55, modules 0 to 7, else the tile. */
/** What the engine keeps in a memory; the rest is its copy for prompts and its working space. */
export type Content = "weights" | "kv" | "rest";
export interface Hit { part: PartId | "lid"; socket: number; tile: number; index: number }

export interface SocketLook {
  lid: boolean;
  /** Height of a piece above its place; `layer` counts the dies of an HBM stack from the bottom, the base is -1. */
  raise: (part: PartId, index: number, layer: number) => number;
  /** Pieces that keep their colour, while the others step back. */
  lit: (part: PartId, index: number) => boolean;
  /** Tiles and cores turn to glass, to show what lies under them. */
  glass: boolean;
  /** What the eight dies of each stack and the eight chips of each module hold, from the bottom and from the back. */
  holds?: Record<Tier, (Content | null)[]>;
  /** One core or one stack, opened up. */
  inside: { part: "cores" | "hbm"; index: number } | null;
  /** What each core reads from, "busy" for background load, "shown" as the subject, "done" with its share, or null when idle. */
  cores: (index: number) => Tier | "busy" | "shown" | "done" | null;
  /** HBM stacks and DDR5 channels in use, by tile. */
  hbm: (tile: number) => boolean;
  ddr: (tile: number) => boolean;
  /** HBM acts as a cache: drawn translucent, because software cannot address it. */
  cached: boolean;
}

const colour = (hex: string) => new Color(hex);
/** Changes with the light around the model: see `setDim`. */
const DIM = colour("#dcc3ba");
export const setDim = (hex: string) => DIM.set(hex);
const HBM_A = colour(COLOURS.hbm);
const HBM_B = colour(COLOURS.hbmLight);
const DDR = colour(COLOURS.ddr);
const DDR_DARK = colour(COLOURS.ddrDark);
const CORE_IDLE = colour(COLOURS.core);
const pale = (c: Color, amount: number) => c.clone().lerp(DIM, amount);
const CORE_ON = { hbm: colour("#ffd9a6"), ddr: colour("#b5d5ff"), busy: colour("#f0dcd8"), shown: colour("#ff7f93"), done: colour(COLOURS.done) };
/** The moment data arrive at a core. */
const ARRIVED = { hbm: colour("#ff8a12"), ddr: colour("#1f7dff") };
const WHITE = colour("#ffffff");

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const CHIPS = 8;

const REST: Record<Tier, Color> = { hbm: colour("#b9601f"), ddr: colour("#7f8fd8") };

export class Socket {
  readonly group = new Group();
  readonly pickable: Object3D[] = [];
  /** Part of the model, but nothing to look into. */
  readonly inert: Object3D[] = [];
  private readonly parts: Record<string, Part>;
  private readonly lid: Group;
  private readonly lidMaterials: MeshStandardMaterial[] = [];
  private readonly hbmMaterial = matte({ transparent: true, roughness: 0.42 });
  private readonly hbmTopMaterial = matte({ transparent: true, roughness: 0.42, map: balls() });
  private readonly boardMaterial = matte({ roughness: 0.6 });
  private look: SocketLook | null = null;
  private readonly tileMaterial = glossy();
  private readonly coreMaterial = matte({ roughness: 0.4, map: coreFace() });
  private readonly core: CoreInside;
  private readonly vias: Vias;
  /** 0 with the lid on, 1 without it. */
  private open = 0;
  private hbmOpacity = 1;
  private solid = 1;

  constructor(readonly index: number) {
    const s = index;
    const x = socketX(s);
    const rounded = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 2, r);

    const board = new Mesh(rounded(SOCKET_HALF * 2, 0.16, BOARD_DEPTH, 0.05), this.boardMaterial);
    board.position.set(x, -0.08, 0);
    board.receiveShadow = true;
    const frame = new Mesh(
      rounded(PACKAGE.w + 0.34, 0.1, PACKAGE.d + 0.14, 0.04), matte({ color: COLOURS.metal, metalness: 0.65, roughness: 0.32 }),
    );
    frame.position.set(x, 0.05, 0);
    const substrate = new Mesh(rounded(PACKAGE.w, PACKAGE.h, PACKAGE.d, 0.05), glossy({ color: COLOURS.package }));
    substrate.position.set(x, PACKAGE.h / 2, 0);
    for (const mesh of [frame, substrate]) mesh.castShadow = mesh.receiveShadow = true;
    const print = new Mesh(new PlaneGeometry(PACKAGE.w, PACKAGE.d), matte({ map: printing(), transparent: true, depthWrite: false }));
    print.rotation.x = -Math.PI / 2;
    print.position.set(x, PACKAGE.h + 0.004, 0);
    print.receiveShadow = true;
    this.group.add(board, frame, substrate, print);
    this.inert.push(board, frame, substrate);

    // EMIB: between neighbouring tiles, and between each tile and its stack.
    const bridges: Vector3[] = [];
    for (const z of [-1.55, -0.6, 0.6, 1.55]) bridges.push(new Vector3(x, PACKAGE.h, z));
    for (const dx of [-1.55, -0.6, 0.6, 1.55]) bridges.push(new Vector3(x + dx, PACKAGE.h, 0));
    for (const t of range(TILES)) {
      bridges.push(new Vector3(tileCentre(s, t).x, PACKAGE.h, sideZ(t) * (TILE.offset + TILE.d / 2 + 0.15)));
    }

    const layers = range(TILES * HBM_LAYERS);
    const channels = range(TILES * 2);
    const chips = range(TILES * 2 * CHIPS);
    this.parts = {
      bridges: new Part(rounded(0.5, 0.04, 0.5, 0.015), matte({ metalness: 0.45, roughness: 0.3 }), bridges, () => colour(COLOURS.gold)),
      tiles: new Part(
        rounded(TILE.w, TILE.h, TILE.d, 0.04), this.tileMaterial,
        range(TILES).map((t) => tileCentre(s, t).setY(PACKAGE.h + TILE.h / 2)),
        () => colour(COLOURS.tile),
      ),
      cores: new Part(
        rounded(CORE.size, CORE.h, CORE.size, 0.03), this.coreMaterial,
        range(CORES).map((i) => coreCentre(s, i).setY(TILE_TOP + CORE.h / 2)),
        () => CORE_IDLE,
      ),
      hbmBase: new Part(
        rounded(HBM.w + 0.08, HBM.base, HBM.d + 0.08, 0.02), matte(),
        range(TILES).map((t) => hbmCentre(s, t).setY(PACKAGE.h + HBM.base / 2)),
        () => colour(COLOURS.tile),
      ),
      hbm: new Part(
        rounded(HBM.w, HBM.layer * 0.8, HBM.d, 0.015), this.hbmMaterial,
        layers.map((i) => hbmCentre(s, Math.floor(i / HBM_LAYERS))
          .setY(PACKAGE.h + HBM.base + ((i % HBM_LAYERS) + 0.5) * HBM.layer)),
        (i) => (i % 2 ? HBM_B : HBM_A),
      ),
      hbmTop: new Part(
        rounded(HBM.w, 0.012, HBM.d, 0.004), this.hbmTopMaterial,
        range(TILES).map((t) => hbmCentre(s, t).setY(PACKAGE.h + HBM.base + HBM_LAYERS * HBM.layer)),
        () => HBM_B,
      ),
      ddr: new Part(
        rounded(DIMM.w * 0.45, DIMM.h, DIMM.d, 0.02), glossy(),
        channels.map((i) => dimmCentre(s, i >> 1, i & 1).setY(DIMM.h / 2)), () => DDR,
      ),
      chips: new Part(
        rounded(DIMM.w, DIMM.h * 0.5, (DIMM.d / CHIPS) * 0.72, 0.015), matte({ roughness: 0.3 }),
        chips.map((i) => {
          const c = Math.floor(i / CHIPS);
          const p = dimmCentre(s, c >> 1, c & 1).setY(DIMM.h * 0.54);
          p.z += ((i % CHIPS) - (CHIPS - 1) / 2) * (DIMM.d / CHIPS);
          return p;
        }),
        () => DDR_DARK,
      ),
      contacts: new Part(
        rounded(DIMM.w * 0.7, 0.07, DIMM.d * 0.94, 0.01), matte({ metalness: 0.5, roughness: 0.3 }),
        channels.map((i) => dimmCentre(s, i >> 1, i & 1).setY(0.17)), () => colour(COLOURS.gold),
      ),
    };
    this.group.add(...this.boardDetail());

    const pick = (name: string, part: PartId, index: (i: number) => number, tile = index) => {
      const mesh = this.parts[name].mesh;
      mesh.userData.hit = (i: number): Hit => ({ part, socket: s, tile: tile(i), index: index(i) });
      this.pickable.push(mesh);
    };
    pick("bridges", "bridges", () => 0);
    pick("tiles", "tiles", (i) => i);
    pick("cores", "cores", (i) => i, (i) => Math.floor(i / CORES_PER_TILE));
    pick("hbm", "hbm", (i) => Math.floor(i / HBM_LAYERS));
    pick("hbmTop", "hbm", (i) => i);
    pick("hbmBase", "hbm", (i) => i);
    pick("ddr", "ddr", (i) => i, (i) => i >> 1);
    pick("chips", "ddr", (i) => Math.floor(i / CHIPS), (i) => Math.floor(i / CHIPS) >> 1);
    this.core = new CoreInside(s);
    this.vias = new Vias(s);
    this.group.add(this.core.group, this.vias.group);
    this.pickable.push(...this.core.pickable);
    for (const part of Object.values(this.parts)) this.group.add(part.mesh);

    this.lid = this.buildLid();
    this.lid.position.x = x;
    this.group.add(this.lid);
  }

  /** Slots, latches, traces and capacitors: they never change. */
  private boardDetail() {
    const s = this.index;
    const channels = range(TILES * 2);
    const ends = range(TILES * 4);
    const box = (w: number, h: number, d: number) => new RoundedBoxGeometry(w, h, d, 1, 0.015);
    const detail = [
      new Part(box(0.24, 0.13, DIMM.d + 0.16), matte({ roughness: 0.5 }),
        channels.map((i) => dimmCentre(s, i >> 1, i & 1).setY(0.065)), () => colour(COLOURS.slot)),
      new Part(box(0.2, 0.34, 0.1), matte({ roughness: 0.4 }), ends.map((i) => {
        const p = dimmCentre(s, i >> 2, (i >> 1) & 1).setY(0.17);
        p.z += (i & 1 ? 1 : -1) * (DIMM.d / 2 + 0.06);
        return p;
      }), () => colour(COLOURS.latch)),
      new Part(box(1.3, 0.012, 0.028), matte({ metalness: 0.2, roughness: 0.4 }), range(TILES * 8).map((i) => {
        const tile = i >> 3;
        return new Vector3(
          socketX(s) + sideX(tile) * 3.4, 0.004, tileCentre(s, tile).z + ((i & 7) - 3.5) * 0.09 + ((i & 7) < 4 ? -0.3 : 0.3),
        );
      }), () => DDR),
      new Part(box(0.1, 0.07, 0.07), matte({ roughness: 0.35, metalness: 0.2 }), range(28).map((i) => new Vector3(
        socketX(s) + (i % 2 ? 1 : -1) * 2.3, PACKAGE.h + 0.035, ((i >> 1) - 6.5) * 0.17,
      )), () => colour(COLOURS.latch)),
    ];
    for (const part of detail) part.update(0);
    return detail.map((part) => part.mesh);
  }

  private buildLid() {
    const lid = new Group();
    const metal = matte({ color: COLOURS.lid, metalness: 0.7, roughness: 0.3, transparent: true });
    const flange = new Mesh(new RoundedBoxGeometry(4.95, 0.54, 6.95, 2, 0.05), metal);
    const cap = new Mesh(new RoundedBoxGeometry(4.35, 0.3, 6.2, 3, 0.09), metal);
    cap.position.y = 0.27;
    const etched = matte({ map: etching(), transparent: true, metalness: 0.2, roughness: 0.6 });
    const face = new Mesh(new BoxGeometry(3.6, 0.002, 3.6), etched);
    face.position.y = 0.422;
    flange.castShadow = cap.castShadow = true;
    for (const mesh of [flange, cap]) {
      mesh.userData.hit = (): Hit => ({ part: "lid", socket: this.index, tile: 0, index: 0 });
      this.pickable.push(mesh);
    }
    lid.add(flange, cap, face);
    this.lidMaterials.push(metal, etched);
    return lid;
  }

  set(look: SocketLook) {
    this.look = look;
    const { lit } = look;
    const stackOf = (die: number) => Math.floor(die / HBM_LAYERS);
    const moduleOf = (chip: number) => Math.floor(chip / CHIPS);

    this.parts.bridges.paint(() => (lit("bridges", 0) ? null : DIM));
    this.parts.tiles.paint((i) => (lit("tiles", i) ? null : pale(colour(COLOURS.tile), 0.6)));
    this.parts.cores.paint((i) => {
      if (!lit("cores", i)) return pale(CORE_IDLE, 0.8);
      const tier = look.cores(i);
      return tier ? CORE_ON[tier] : null;
    });
    this.parts.hbmBase.paint((i) => (lit("hbm", i) ? null : DIM));
    const hbm = (tile: number, base: Color) => {
      if (!lit("hbm", tile)) return pale(base, 0.88);
      return look.hbm(tile) ? null : pale(base, 0.5);
    };
    const filled = (tier: Tier, unit: number, empty: Color) => {
      const content = look.holds![tier][unit];
      return content === null ? empty : content === "rest" ? REST[tier] : TONES[content][tier];
    };
    this.parts.hbm.paint((i) => (look.holds ? filled("hbm", i % HBM_LAYERS, DIM) : hbm(stackOf(i), i % 2 ? HBM_B : HBM_A)));
    this.parts.hbmTop.paint((i) => (look.holds ? filled("hbm", HBM_LAYERS - 1, DIM) : hbm(i, HBM_B)));
    const ddr = (module: number, base: Color) => {
      if (!lit("ddr", module)) return pale(base, 0.86);
      return look.ddr(module >> 1) ? null : pale(base, 0.42);
    };
    this.parts.ddr.paint((i) => ddr(i, DDR));
    this.parts.chips.paint((i) => (look.holds ? filled("ddr", i % CHIPS, DDR_DARK) : ddr(moduleOf(i), DDR_DARK)));
    this.parts.contacts.paint((i) => (lit("ddr", i) ? null : DIM));

    const { raise } = look;
    this.parts.tiles.raise((i) => raise("tiles", i, 0));
    this.parts.cores.raise((i) => raise("cores", i, 0));
    this.parts.hbmBase.raise((i) => raise("hbm", i, -1));
    this.parts.hbm.raise((i) => raise("hbm", stackOf(i), i % HBM_LAYERS));
    this.parts.hbmTop.raise((i) => raise("hbm", i, HBM_LAYERS - 1));
    this.parts.ddr.raise((i) => raise("ddr", i, 0));
    this.parts.chips.raise((i) => raise("ddr", moduleOf(i), 0));
    this.parts.contacts.raise((i) => raise("ddr", i, 0));
    this.core.set(look.inside?.part === "cores" ? look.inside.index : null);
    this.vias.set(look.inside?.part === "hbm" ? look.inside.index : null);
  }

  set board(colour: Color) {
    this.boardMaterial.color.copy(colour);
  }

  /** Data from a memory have reached a core. */
  arrive(core: number, tier: Tier) {
    this.parts.cores.flash(core, ARRIVED[tier]);
  }

  /** Brighten what the pointer is on: one piece, or all of its kind on that tile. */
  glow(hit: Hit, one: boolean) {
    if (hit.part === "lid") return;
    const each: Record<PartId, [string, number][]> = {
      bridges: [], tiles: [["tiles", 1]], cores: [["cores", one ? 1 : CORES_PER_TILE]],
      hbm: [["hbm", HBM_LAYERS], ["hbmTop", 1]], ddr: one ? [["ddr", 1], ["chips", CHIPS]] : [["ddr", 2], ["chips", 2 * CHIPS]],
    };
    const at = one ? hit.index : hit.tile;
    for (const [name, n] of each[hit.part]) for (let i = at * n; i < (at + 1) * n; i++) this.parts[name].flash(i, WHITE, 0.3);
    if (hit.part === "bridges") for (let i = 0; i < this.parts.bridges.mesh.count; i++) this.parts.bridges.flash(i, WHITE, 0.3);
  }

  /** What a visitor may want to know about the cores of a tile. */
  readingOn(tile: number) {
    const own = range(CORES_PER_TILE).map((i) => this.look?.cores(tile * CORES_PER_TILE + i) ?? null);
    return { hbm: own.filter((t) => t === "hbm").length, ddr: own.filter((t) => t === "ddr").length };
  }

  /** Only the cores change while a token moves from one memory to the other. */
  light(cores: SocketLook["cores"]) {
    if (this.look) this.set({ ...this.look, cores });
  }

  update(dt: number) {
    if (!this.look) return false;
    const before = this.open;
    this.open = approach(this.open, this.look.lid ? 0 : 1, dt, 5);
    let moving = before !== this.open;
    for (const part of Object.values(this.parts)) moving = part.update(dt) || moving;
    moving = this.core.update(dt) || moving;
    moving = this.vias.update(dt) || moving;

    this.lid.position.y = PACKAGE.h + 0.27 + this.open * 3;
    this.lid.visible = this.open < 0.99;
    for (const m of this.lidMaterials) m.opacity = Math.min(1, (1 - this.open) * 1.6);

    const solid = this.look.glass ? 0.16 : 1;
    if (solid !== this.solid) {
      this.solid = approach(this.solid, solid, dt);
      for (const m of [this.tileMaterial, this.coreMaterial]) {
        m.opacity = this.solid;
        if (m.transparent !== this.solid < 1) {
          m.transparent = this.solid < 1;
          m.depthWrite = !m.transparent;
          m.needsUpdate = true;
        }
      }
      moving = true;
    }
    const opacity = this.look.cached ? 0.5 : 1;
    if (opacity !== this.hbmOpacity) {
      this.hbmOpacity = approach(this.hbmOpacity, opacity, dt);
      this.hbmMaterial.opacity = this.hbmTopMaterial.opacity = this.hbmOpacity;
      moving = true;
    }
    return moving;
  }
}

function matte(options: ConstructorParameters<typeof MeshStandardMaterial>[0] = {}) {
  return new MeshStandardMaterial({ roughness: 0.75, metalness: 0, ...options });
}

/** Lacquered: catches the lights around the model. */
function glossy(options: ConstructorParameters<typeof MeshPhysicalMaterial>[0] = {}) {
  return new MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.25, ...options });
}

function draw(width: number, height: number, paint: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Blocks inside a core.  Light greys, because the colour of the core multiplies them. */
const coreFace = () => draw(64, 64, (g) => {
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = "#c9a7a7";
  g.fillRect(9, 9, 27, 20);
  g.fillStyle = "#b98a92";
  g.fillRect(41, 9, 14, 46);
  g.fillStyle = "#dcc6c4";
  g.fillRect(9, 35, 27, 20);
});

/** The grid on top of an HBM stack. */
const balls = () => draw(128, 96, (g) => {
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 128, 96);
  g.fillStyle = "#b5602a";
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) g.fillRect(27 + i * 11, 23 + j * 11, 6, 6);
});

/** Gold print on the package: a line along the edge, the mark of the first pin, and the name. */
const printing = () => draw(1060, 1460, (g) => {
  g.strokeStyle = g.fillStyle = "#ffd98a";
  g.lineWidth = 5;
  g.strokeRect(24, 24, 1012, 1412);
  g.beginPath();
  g.moveTo(48, 1412);
  g.lineTo(48, 1352);
  g.lineTo(108, 1412);
  g.fill();
  g.textAlign = "center";
  g.font = "700 46px 'IBM Plex Sans Variable', sans-serif";
  for (const [y, text] of [[1290, "XEON"], [1345, "MAX"], [1400, "9480"]] as const) g.fillText(text, 530, y);
});

const etching = () => draw(512, 512, (g) => {
  g.fillStyle = "#5a2234";
  g.textAlign = "center";
  g.font = "500 58px 'IBM Plex Sans Variable', sans-serif";
  g.fillText("Xeon CPU Max", 256, 230);
  g.font = "300 104px 'IBM Plex Sans Variable', sans-serif";
  g.fillText("9480", 256, 340);
});
