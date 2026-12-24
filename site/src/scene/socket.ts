/** One socket: board, package, tiles, cores, HBM stacks and DIMMs. */
import {
  BoxGeometry, CanvasTexture, Color, Group, Mesh, MeshStandardMaterial, Object3D, SRGBColorSpace, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { COLOURS } from "../palette";
import {
  BOARD_DEPTH, CORE, CORES, CORES_PER_TILE, DIMM, HBM, HBM_LAYERS, PACKAGE, SOCKET_HALF, TILE, TILES,
  TILE_TOP, coreCentre, dimmCentre, hbmCentre, sideZ, socketX, tileCentre,
} from "./layout";
import { Part, approach } from "./parts";
import type { Tier } from "./routes";

export type PartId = "tiles" | "cores" | "hbm" | "ddr" | "bridges";
export interface Hit { part: PartId; socket: number; tile: number }

export interface SocketLook {
  /** 0 closed, 1 fully open. */
  open: number;
  /** Only this part keeps its colour. */
  focus: PartId | null;
  /** What each core reads from, "busy" for background load, or null when it is idle. */
  cores: (index: number) => Tier | "busy" | null;
  /** HBM stacks and DDR5 channels in use, by tile. */
  hbm: (tile: number) => boolean;
  ddr: (tile: number) => boolean;
  /** HBM acts as a cache: drawn translucent, because software cannot address it. */
  cached: boolean;
}

const colour = (hex: string) => new Color(hex);
const DIM = colour(COLOURS.dim);
const HBM_A = colour(COLOURS.hbm);
const HBM_B = colour(COLOURS.hbmLight);
const DDR = colour(COLOURS.ddr);
const DDR_DARK = colour(COLOURS.ddrDark);
const CORE_IDLE = colour(COLOURS.core);
const pale = (c: Color, amount: number) => c.clone().lerp(DIM, amount);
const CORE_ON = { hbm: colour("#ffdcb0"), ddr: colour("#c3dcfa"), busy: colour("#dfe5ea") };

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const CHIPS = 8;

/** The lid leaves first (0 to 0.4), then the layers come apart (0.3 to 1). */
const lidPhase = (open: number) => Math.min(1, open / 0.4);
const layerPhase = (open: number) => Math.max(0, (open - 0.3) / 0.7);

export class Socket {
  readonly group = new Group();
  readonly pickable: Object3D[] = [];
  private readonly parts: Record<string, Part>;
  private readonly lid: Group;
  private readonly lidMaterials: MeshStandardMaterial[] = [];
  private readonly hbmMaterial = matte({ transparent: true });
  private look: SocketLook | null = null;
  private open = 0;
  private hbmOpacity = 1;

  constructor(readonly index: number) {
    const s = index;
    const x = socketX(s);
    const rounded = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 2, r);

    const board = new Mesh(new BoxGeometry(SOCKET_HALF * 2, 0.12, BOARD_DEPTH), matte({ color: COLOURS.board }));
    board.position.set(x, -0.06, 0);
    board.receiveShadow = true;
    const substrate = new Mesh(rounded(PACKAGE.w, PACKAGE.h, PACKAGE.d, 0.05), matte({ color: COLOURS.package }));
    substrate.position.set(x, PACKAGE.h / 2, 0);
    substrate.castShadow = substrate.receiveShadow = true;
    this.group.add(board, substrate);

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
      bridges: new Part(rounded(0.5, 0.04, 0.5, 0.015), matte(), bridges, () => colour(COLOURS.bridge)),
      tiles: new Part(
        rounded(TILE.w, TILE.h, TILE.d, 0.04), matte({ roughness: 0.45, metalness: 0.15 }),
        range(TILES).map((t) => tileCentre(s, t).setY(PACKAGE.h + TILE.h / 2)),
        () => colour(COLOURS.tile), () => 0.95,
      ),
      cores: new Part(
        rounded(CORE.size, CORE.h, CORE.size, 0.03), matte({ roughness: 0.5 }),
        range(CORES).map((i) => coreCentre(s, i).setY(TILE_TOP + CORE.h / 2)),
        () => CORE_IDLE, () => 1.9,
      ),
      hbmBase: new Part(
        rounded(HBM.w + 0.08, HBM.base, HBM.d + 0.08, 0.02), matte(),
        range(TILES).map((t) => hbmCentre(s, t).setY(PACKAGE.h + HBM.base / 2)),
        () => colour(COLOURS.tile), () => 0.6,
      ),
      hbm: new Part(
        rounded(HBM.w, HBM.layer * 0.8, HBM.d, 0.015), this.hbmMaterial,
        layers.map((i) => hbmCentre(s, Math.floor(i / HBM_LAYERS))
          .setY(PACKAGE.h + HBM.base + ((i % HBM_LAYERS) + 0.5) * HBM.layer)),
        (i) => (i % 2 ? HBM_B : HBM_A), (i) => 0.75 + (i % HBM_LAYERS) * 0.16,
      ),
      ddr: new Part(
        rounded(DIMM.w * 0.45, DIMM.h, DIMM.d, 0.02), matte(),
        channels.map((i) => dimmCentre(s, i >> 1, i & 1).setY(DIMM.h / 2)), () => DDR,
      ),
      chips: new Part(
        rounded(DIMM.w, DIMM.h * 0.5, (DIMM.d / CHIPS) * 0.72, 0.015), matte({ roughness: 0.5 }),
        chips.map((i) => {
          const c = Math.floor(i / CHIPS);
          const p = dimmCentre(s, c >> 1, c & 1).setY(DIMM.h * 0.54);
          p.z += ((i % CHIPS) - (CHIPS - 1) / 2) * (DIMM.d / CHIPS);
          return p;
        }),
        () => DDR_DARK,
      ),
    };

    const pick = (name: string, part: PartId, tile: (i: number) => number) => {
      const mesh = this.parts[name].mesh;
      mesh.userData.hit = (i: number): Hit => ({ part, socket: s, tile: tile(i) });
      this.pickable.push(mesh);
    };
    pick("bridges", "bridges", () => 0);
    pick("tiles", "tiles", (i) => i);
    pick("cores", "cores", (i) => Math.floor(i / CORES_PER_TILE));
    pick("hbm", "hbm", (i) => Math.floor(i / HBM_LAYERS));
    pick("hbmBase", "hbm", (i) => i);
    pick("ddr", "ddr", (i) => i >> 1);
    pick("chips", "ddr", (i) => Math.floor(i / CHIPS) >> 1);
    for (const part of Object.values(this.parts)) this.group.add(part.mesh);

    this.lid = this.buildLid();
    this.lid.position.x = x;
    this.group.add(this.lid);
  }

  private buildLid() {
    const lid = new Group();
    const metal = matte({ color: COLOURS.lid, metalness: 0.55, roughness: 0.42, transparent: true });
    const flange = new Mesh(new RoundedBoxGeometry(4.95, 0.54, 6.95, 2, 0.05), metal);
    const cap = new Mesh(new RoundedBoxGeometry(4.35, 0.3, 6.2, 3, 0.09), metal);
    cap.position.y = 0.27;
    const etched = matte({ map: etching(), transparent: true, metalness: 0.2, roughness: 0.6 });
    const face = new Mesh(new BoxGeometry(3.6, 0.002, 3.6), etched);
    face.position.y = 0.422;
    flange.castShadow = cap.castShadow = true;
    lid.add(flange, cap, face);
    this.lidMaterials.push(metal, etched);
    return lid;
  }

  set(look: SocketLook) {
    this.look = look;
    const { focus } = look;
    const muted = (part: PartId) => focus !== null && focus !== part;
    this.parts.bridges.paint(() => (muted("bridges") ? DIM : null));
    this.parts.tiles.paint(() => (muted("tiles") ? pale(colour(COLOURS.tile), 0.72) : null));
    this.parts.cores.paint((i) => {
      if (muted("cores")) return pale(CORE_IDLE, 0.8);
      const tier = look.cores(i);
      return tier ? CORE_ON[tier] : null;
    });
    this.parts.hbmBase.paint(() => (muted("hbm") ? DIM : null));
    this.parts.hbm.paint((i) => {
      const base = i % 2 ? HBM_B : HBM_A;
      if (muted("hbm")) return pale(base, 0.88);
      return look.hbm(Math.floor(i / HBM_LAYERS)) ? null : pale(base, 0.62);
    });
    const ddr = (tile: number, base: Color) => {
      if (muted("ddr")) return pale(base, 0.86);
      return look.ddr(tile) ? null : pale(base, 0.6);
    };
    this.parts.ddr.paint((i) => ddr(i >> 1, DDR));
    this.parts.chips.paint((i) => ddr(Math.floor(i / CHIPS) >> 1, DDR_DARK));
  }

  /** Only the cores change while a token moves from one memory to the other. */
  light(cores: SocketLook["cores"]) {
    if (this.look) this.set({ ...this.look, cores });
  }

  update(dt: number) {
    if (!this.look) return false;
    const before = this.open;
    this.open = approach(this.open, this.look.open, dt, 6);
    const lift = layerPhase(this.open);
    let moving = before !== this.open;
    for (const part of Object.values(this.parts)) moving = part.update(dt, lift) || moving;

    const gone = lidPhase(this.open);
    this.lid.position.y = PACKAGE.h + 0.27 + gone * 3;
    this.lid.visible = gone < 1;
    for (const m of this.lidMaterials) m.opacity = Math.min(1, (1 - gone) * 1.6);

    const opacity = this.look.cached ? 0.5 : 1;
    if (opacity !== this.hbmOpacity) {
      this.hbmOpacity = approach(this.hbmOpacity, opacity, dt);
      this.hbmMaterial.opacity = this.hbmOpacity;
      moving = true;
    }
    return moving;
  }
}

function matte(options: ConstructorParameters<typeof MeshStandardMaterial>[0] = {}) {
  return new MeshStandardMaterial({ roughness: 0.75, metalness: 0, ...options });
}

function etching() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#56616c";
  g.textAlign = "center";
  g.font = "500 58px 'IBM Plex Sans Variable', sans-serif";
  g.fillText("Xeon CPU Max", 256, 230);
  g.font = "300 104px 'IBM Plex Sans Variable', sans-serif";
  g.fillText("9480", 256, 340);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

