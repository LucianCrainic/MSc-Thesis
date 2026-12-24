/**
 * Part 1, chapter 1: take the processor apart.  Three levels: the package, one kind of
 * part, one piece of it.  Pure functions of the state, also for where a click leads.
 */
import { Box3 } from "three";
import { printed } from "../data";
import { BLOCKS, DIE_GAP, INSIDE, blockTop, stackTop } from "../scene/anatomy";
import {
  CORES, CORES_PER_TILE, CORE_TOP, DIMM, HBM_TOP, PACKAGE, TILES, coreCentre, dimmCentre, hbmCentre, sideX, sideZ, tileCentre,
} from "../scene/layout";
import type { Hit, SocketLook } from "../scene/socket";
import type { Label, SceneView } from "../scene/stage";
import type { State } from "../state";
import type { IconName } from "../ui/icons";
import { ONE_SOCKET, S0, THREE_QUARTER, V, base, idleLook, src, type Control, type Stat, type Trail, type View } from "../view";

type Kind = Exclude<State["part"], "all">;
type Shot = Pick<SceneView, "box" | "direction" | "labels"> & { look: Partial<SocketLook> };
interface Text { title: string; body: string; finding: string; stats: Stat[]; note?: string }
interface Level extends Text { shot: Shot }

interface Part {
  label: string;
  icon: IconName;
  all: Level;
  /** Left out for the bridges, which are all alike. */
  one?: {
    count: number;
    /** The piece shown first: in the front row, where nothing hides it. */
    first: number;
    options: [all: string, one: string];
    name: (i: number) => string;
    level: (i: number) => Level;
  };
}

const tileOf = (core: number) => Math.floor(core / CORES_PER_TILE);
const only = (part: Kind): SocketLook["lit"] => (p) => p === part;
const onlyOne = (part: Kind, at: number): SocketLook["lit"] => (p, i) => p === part && i === at;

/* ---- What each part shows ------------------------------------------------------ */

const LIFT = { cores: 0.85, tiles: 1, tile: 0.75, modules: 0.75, module: 1.1, dies: 0.09 };
const MIDDLE = new Box3(V(S0 - 2.4, 0.2, -2.4), V(S0 + 2.4, 1.5, 2.4));

function oneTile(t: number): Level {
  const c = tileCentre(0, t);
  const [x, z] = [sideX(t), sideZ(t)];
  const box = new Box3().setFromPoints([V(c.x - x * 1.1, 0, c.z - z * 1.1), V(S0 + x * 4.3, 2, z * 3.7)]);
  return {
    title: `Tile ${t}`,
    body: "One die with 14 cores and a DDR5 controller. One HBM stack and two DDR5 modules sit closest to it.",
    finding: "SNC4 follows this cut: it turns every tile, with its own memories, into a domain.",
    stats: [
      { label: "Cores", value: "14", unit: "", icon: "cores" },
      { label: "HBM", value: "16", unit: "GiB", tone: "hbm" },
      { label: "DDR5", value: "2", unit: "channels", tone: "ddr" },
    ],
    shot: {
      box, direction: V(x * 0.5, 1, z > 0 ? 1 : 0.8),
      look: {
        raise: (part, i) => ((part === "tiles" && i === t) || (part === "cores" && tileOf(i) === t) ? LIFT.tile : 0),
        lit: (part, i) => (part === "cores" ? tileOf(i) : part === "ddr" ? i >> 1 : i) === t && part !== "bridges",
      },
      labels: [
        { id: "tile", title: "14 cores", detail: "on one die", at: V(c.x, CORE_TOP + LIFT.tile + 0.25, c.z) },
        { id: "own-hbm", title: "Its HBM stack", detail: "16 GiB", at: hbmCentre(0, t).setY(HBM_TOP + 0.2), tone: "hbm" },
        { id: "own-ddr", title: "Its DDR5 modules", detail: "two channels", at: dimmCentre(0, t, 1).setY(DIMM.h + 0.15), tone: "ddr" },
      ],
    },
  };
}

function oneCore(core: number): Level {
  const c = coreCentre(0, core);
  const half = INSIDE.size / 2;
  return {
    title: `Inside core ${core}`,
    body: "Two private caches, L2 and the small L1, stand between the shared cache and the units that compute.",
    finding: "Its caches hold about 2 MiB and a model needs gigabytes, so the weights stream from memory.",
    note: "The core is drawn enlarged, and only with the units this thesis uses. It is a Golden Cove server core.",
    stats: [
      { label: "L1 data", value: "48", unit: "KiB" },
      { label: "L2", value: "2", unit: "MiB" },
      { label: "Vectors", value: "2 × 512", unit: "bits" },
    ],
    shot: {
      box: new Box3(V(c.x - half - 0.5, CORE_TOP, c.z - half), V(c.x + half + 0.5, CORE_TOP + INSIDE.rise + 0.9, c.z + half)),
      direction: V(-0.3, 1.15, 1),
      look: {
        inside: { part: "cores", index: core },
        lit: (part, i) => (part === "cores" ? i === core : part === "tiles" && i === tileOf(core)), cores: () => "shown",
      },
      labels: BLOCKS.filter((b) => b.title).map((b) => (
        { id: b.id, title: b.title, detail: b.detail, at: blockTop(core, b), lean: b.lean })),
    },
  };
}

function oneStack(t: number): Level {
  const c = hbmCentre(0, t);
  const top = stackTop();
  return {
    title: `HBM stack of tile ${t}`,
    body: "Memory dies lie on top of each other on a base die, and vertical connections run through all of them.",
    finding: "Stacking makes the path wide and short, but a stack ends at 16 GiB.",
    note: "The stacks are HBM2e. The number of dies and connections in the drawing is schematic.",
    stats: [
      { label: "Capacity", value: "16", unit: "GiB", tone: "hbm" },
      { label: "Interface peak", value: "410", unit: "GB/s", tone: "hbm" },
    ],
    shot: {
      box: new Box3(V(c.x - 1.5, PACKAGE.h, c.z - 0.9), V(c.x + 1.5, top + 0.35, c.z + 0.9)), direction: V(-0.45, 0.5, 1),
      look: {
        inside: { part: "hbm", index: t }, lit: onlyOne("hbm", t),
        raise: (part, i, die) => (part === "hbm" && i === t && die >= 0 ? (die + 1) * DIE_GAP : 0),
      },
      labels: [
        { id: "dies", title: "Memory dies", at: V(c.x + 0.65, top - 0.35, c.z + 0.3), tone: "hbm", lean: -0.12 },
        { id: "vias", title: "Vertical connections", detail: "through every die", at: V(c.x - 0.45, (top + PACKAGE.h) / 2, c.z + 0.4), tone: "hbm", lean: 1.12 },
        { id: "base", title: "Base die", at: V(c.x + 0.65, PACKAGE.h + 0.1, c.z + 0.4), tone: "hbm", lean: -0.12 },
      ],
    },
  };
}

function oneModule(m: number): Level {
  const c = dimmCentre(0, m >> 1, m & 1);
  const x = sideX(m >> 1);
  const up = LIFT.module;
  return {
    title: `DDR5 module ${m}`,
    body: "Memory chips side by side on a small board, in a slot outside the package. The module has a channel of its own.",
    finding: "All eight modules together have less than a fifth of the HBM interface peak, but eight times the space.",
    note: "The modules are DDR5-4800. The number of chips in the drawing is schematic.",
    stats: [
      { label: "Capacity", value: "64", unit: "GiB", tone: "ddr" },
      { label: "Interface peak", value: "38.4", unit: "GB/s", tone: "ddr" },
    ],
    shot: {
      box: new Box3(V(c.x - 0.4, 0, c.z - 1.7), V(c.x + 0.4, up + DIMM.h + 0.4, c.z + 1.7)), direction: V(x * 1.25, 0.55, 0.75),
      look: { raise: (part, i) => (part === "ddr" && i === m ? up : 0), lit: onlyOne("ddr", m) },
      labels: [
        { id: "chips", title: "Memory chips", at: V(c.x, up + DIMM.h + 0.1, c.z), tone: "ddr" },
        { id: "contacts", title: "Contacts", detail: "one channel, to the tile", at: V(c.x, up + 0.1, c.z + 0.9), tone: "ddr", below: true },
        { id: "slot", title: "Slot", at: V(c.x, 0, c.z - 0.9 * x * -1), below: true },
      ],
    },
  };
}

export const PARTS: Record<Kind, Part> = {
  cores: {
    label: "Cores", icon: "cores",
    all: {
      title: "56 cores", body: "Every core has its own caches, two vector units and a matrix unit (AMX). All 56 share one last-level cache.",
      finding: "The same core sits in the machine 56 times. Open one to see what it is made of.",
      note: "The shared cache is spread over the tiles and is not drawn.",
      stats: [
        { label: "Per tile", value: "14", unit: "cores", icon: "tiles" },
        { label: "L2 per core", value: "2", unit: "MiB" },
        { label: "Shared cache", value: "112.5", unit: "MiB" },
      ],
      shot: {
        box: MIDDLE, direction: V(-0.42, 1.1, 1),
        look: { raise: (part) => (part === "cores" ? LIFT.cores : 0), lit: only("cores"), cores: () => "shown" },
        labels: [0, 1, 2, 3].map((t): Label => ({
          id: `cores-${t}`, title: "14 cores", detail: `tile ${t}`, below: sideZ(t) > 0,
          at: tileCentre(0, t).add(V(sideX(t) * 0.7, CORE_TOP + LIFT.cores, sideZ(t) * 0.95)), lean: sideX(t) < 0 ? 0.8 : 0.2,
        })),
      },
    },
    one: { count: CORES, first: 33, options: ["All 56", "One core"], name: (i) => `Core ${i}`, level: oneCore },
  },
  tiles: {
    label: "Tiles", icon: "tiles",
    all: {
      title: "Four tiles, one processor",
      body: "Four separate dies, called tiles, behave as one processor. Each brings its own HBM stack and two DDR5 channels.",
      finding: "Lifted off, they show the silicon bridges that join them.",
      stats: [
        { label: "Tiles", value: "4", unit: "", icon: "tiles" },
        { label: "DDR5 per tile", value: "2", unit: "channels", tone: "ddr" },
        { label: "HBM per tile", value: "16", unit: "GiB", tone: "hbm" },
      ],
      shot: {
        box: MIDDLE, direction: V(-0.42, 0.72, 1),
        look: { raise: (part) => (part === "tiles" || part === "cores" ? LIFT.tiles : 0), lit: (p) => p === "tiles" || p === "cores" || p === "bridges" },
        labels: [0, 1, 2, 3].map((t): Label => ({
          id: `tile-${t}`, title: `Tile ${t}`, at: tileCentre(0, t).setY(CORE_TOP + LIFT.tiles + 0.2),
        })),
      },
    },
    one: { count: TILES, first: 2, options: ["All four", "One tile"], name: (i) => `Tile ${i}`, level: oneTile },
  },
  hbm: {
    label: "HBM", icon: "hbm",
    all: {
      title: "High-bandwidth memory",
      body: "Four stacks of memory dies, one per tile. Small, but with more than five times the interface bandwidth of DDR5.",
      finding: "Reads reach 34% of the interface peak on HBM and 85% on DDR5.",
      note: "The stacks are HBM2e.",
      stats: [
        { label: "Capacity", value: "64", unit: "GiB", tone: "hbm" },
        { label: "Interface peak", value: "1,638", unit: "GB/s", tone: "hbm" },
        { label: "Measured read", value: printed("quad.hbm.read56"), unit: "GB/s", tone: "hbm" },
      ],
      shot: {
        box: new Box3(V(S0 - 2.6, 0, -3.5), V(S0 + 2.6, 1.6, 3.5)), direction: V(-0.5, 0.8, 1),
        look: { raise: (part, _, die) => (part === "hbm" && die >= 0 ? (die + 1) * LIFT.dies : 0), lit: only("hbm") },
        labels: [0, 1, 2, 3].map((t): Label => ({
          id: `stack-${t}`, title: "16 GiB", detail: `tile ${t}`, at: hbmCentre(0, t).setY(stackTop(LIFT.dies) + 0.12), tone: "hbm",
        })),
      },
    },
    one: { count: TILES, first: 2, options: ["All four", "One stack"], name: (i) => `Stack ${i}`, level: oneStack },
  },
  ddr: {
    label: "DDR5", icon: "ddr",
    all: {
      title: "DDR5 memory",
      body: "Eight channels, one module each. Slower to stream from, but larger, and quicker to answer when the machine is idle.",
      finding: "Reads reach 85% of the interface peak on DDR5 and 34% on HBM.",
      note: "The modules are DDR5-4800.",
      stats: [
        { label: "Capacity", value: "512", unit: "GiB", tone: "ddr" },
        { label: "Interface peak", value: "307", unit: "GB/s", tone: "ddr" },
        { label: "Measured read", value: printed("quad.ddr.read56"), unit: "GB/s", tone: "ddr" },
      ],
      shot: {
        box: new Box3(V(S0 - 4.6, 0, -3.8), V(S0 + 4.6, 1.9, 3.8)), direction: V(-0.6, 0.85, 1),
        look: { raise: (part) => (part === "ddr" ? LIFT.modules : 0), lit: only("ddr") },
        labels: [0, 1, 2, 3].map((t): Label => ({
          id: `channels-${t}`, title: "2 channels", detail: `tile ${t}`, tone: "ddr",
          at: dimmCentre(0, t, 1).setY(LIFT.modules + DIMM.h + 0.1),
        })),
      },
    },
    one: { count: TILES * 2, first: 5, options: ["All eight", "One module"], name: (i) => `Module ${i}`, level: oneModule },
  },
  bridges: {
    label: "Bridges", icon: "bridges",
    all: {
      title: "Bridges under the tiles",
      body: "Silicon bridges (EMIB) join the tiles into one processor. A request for another tile’s memory crosses them.",
      finding: "They sit under the edges of the tiles, so the tiles are drawn as glass here.",
      stats: [],
      shot: {
        box: new Box3(V(S0 - 2.4, 0, -3), V(S0 + 2.4, 0.5, 3)), direction: V(-0.3, 1.5, 1),
        look: { lit: only("bridges"), glass: true },
        labels: [
          { id: "between", title: "Tile to tile", at: V(S0 - 1.55, 0.3, 0), lean: 0.8 },
          { id: "to-stack", title: "Tile to HBM stack", at: tileCentre(0, 3).add(V(0.2, 0.3, 1.15)), lean: 0.1 },
        ],
      },
    },
  },
};
const KINDS = Object.keys(PARTS) as Kind[];

/* ---- The package as a whole ---------------------------------------------------- */

const LAYERS = { tiles: 0.95, cores: 1.9, base: 0.6, die: (n: number) => 0.75 + n * 0.16 };

function whole(state: State["package"]): Level {
  const layers = state === "layers";
  const labels: Label[] = state === "closed" ? [] : [
    { id: "cores", title: "56 cores", at: coreCentre(0, 2).setY(0.7 + (layers ? LAYERS.cores : 0)) },
    { id: "hbm", title: "HBM stack", at: hbmCentre(0, 1).setY(HBM_TOP + 0.25 + (layers ? 1.9 : 0)), tone: "hbm" },
    { id: "ddr", title: "DDR5 module", at: dimmCentre(0, 3, 1).setY(DIMM.h + 0.15), tone: "ddr" },
    ...(layers ? [
      { id: "tiles", title: "Compute tile", at: tileCentre(0, 0).add(V(-1, 0.35 + LAYERS.tiles, 0.6)) },
      { id: "bridges", title: "Bridge", at: V(S0 - 1.55, 0.3, 0) },
    ] : []),
  ];
  return {
    title: "One processor, two memories",
    body: "56 cores and two memories: high-bandwidth memory (HBM) inside the package, and DDR5 on the board with eight times the space.",
    finding: "Fast and small next to slow and large: the rest is about living with both.",
    stats: [
      { label: "Cores", value: "56", unit: "", icon: "cores" },
      { label: "HBM", value: "64", unit: "GiB", tone: "hbm" },
      { label: "DDR5", value: "512", unit: "GiB", tone: "ddr" },
    ],
    shot: {
      box: layers ? new Box3(V(S0 - 4.4, 0, -3.6), V(S0 + 4.4, 3, 3.6)) : ONE_SOCKET,
      direction: layers ? V(-0.55, 0.62, 1) : THREE_QUARTER,
      look: {
        lid: state === "closed",
        raise: (part, _, die) => {
          if (!layers || part === "ddr" || part === "bridges") return 0;
          return part === "hbm" ? (die < 0 ? LAYERS.base : LAYERS.die(die)) : LAYERS[part];
        },
      },
      labels,
    },
  };
}

/* ---- Moving between the levels ------------------------------------------------- */

const pieceOf = (s: State, kind: Kind) => s.piece % (PARTS[kind].one?.count ?? 1);

/** A choice in the panel; every part opens the package by itself. */
export function choose(key: keyof State, value: string | number): Partial<State> {
  if (key === "part") return value === "all" ? { part: "all", zoom: "all", package: "open" } : { part: value as Kind, zoom: "all" };
  return { [key]: value };
}

export function zoomIn(s: State): Partial<State> {
  return s.part === "all" ? {} : { zoom: "one", piece: PARTS[s.part].one?.first ?? 0 };
}

/** A click on the model goes one level in, a click beside it one level out. */
export function clicked(s: State, hit: Hit | null): Partial<State> {
  if (!hit) {
    if (s.zoom === "one") return { zoom: "all" };
    return s.part === "all" ? {} : choose("part", "all");
  }
  if (hit.part === "lid") return { package: "open" };
  // Between two cores the pointer meets their tile: a near miss, not another wish.
  if (hit.part === "tiles" && s.part === "cores") return {};
  const deeper = PARTS[hit.part].one && (s.part === hit.part || s.zoom === "one");
  return deeper ? { part: hit.part, zoom: "one", piece: hit.index } : choose("part", hit.part);
}

function trailOf(s: State, kind: Kind | null, single: boolean): Trail {
  const steps: Trail["steps"] = [{ label: "Processor", go: choose("part", "all") }];
  if (!kind) return { steps, hint: s.package === "closed" ? "Click the lid to open it" : "Click a part to look closer" };
  const part = PARTS[kind];
  steps.push({ label: part.label, go: choose("part", kind) });
  if (!single) return { steps, hint: part.one ? "Click one to go inside" : "Drag to look around" };
  steps.push({ label: part.one!.name(pieceOf(s, kind)), go: {} });
  return { steps, hint: "Click another one to switch" };
}

export function processor(s: State): View {
  const kind = s.part === "all" ? null : s.part;
  const part = kind && PARTS[kind];
  const single = Boolean(part?.one) && s.zoom === "one";
  const level = !part ? whole(s.package) : single ? part.one!.level(pieceOf(s, kind!)) : part.all;
  const { look, ...shot } = level.shot;

  const second: Control[] = !part
    ? [{ kind: "choice", key: "package", label: "Package", options: [
      { value: "closed", label: "Closed" }, { value: "open", label: "Lid off" }, { value: "layers", label: "In layers" }] }]
    : part.one ? [{ kind: "choice", key: "zoom", label: "Show", options: [
      { value: "all", label: part.one.options[0] }, { value: "one", label: part.one.options[1] }] }] : [];
  return {
    scene: {
      ...base(), ...shot,
      shot: `processor ${kind ? `${kind} ${single ? pieceOf(s, kind) : ""}` : s.package === "layers" ? "layers" : ""}`,
      look: () => idleLook(look), pieces: true,
    },
    trail: trailOf(s, kind, single),
    panel: {
      title: level.title,
      body: level.body,
      controls: [
        { kind: "choice", key: "part", label: "Look at", options: [
          { value: "all", label: "Whole", icon: "everything" as const },
          ...KINDS.map((k) => ({ value: k, label: PARTS[k].label, icon: PARTS[k].icon })),
        ] },
        ...second,
      ],
      stats: level.stats,
      finding: level.finding,
      facts: [{ icon: "distance", text: "Not to scale" }],
      note: `${level.note ? `${level.note} ` : ""}Schematic: which tile owns what is accurate, sizes and positions are not to scale.`,
      sources: ["Thesis, sections “The Xeon CPU Max 9480 processor” and “The memory subsystem”",
        ...(kind === "hbm" || kind === "ddr" ? src("quad.hbm.read56", "quad.ddr.read56") : [])],
    },
  };
}
