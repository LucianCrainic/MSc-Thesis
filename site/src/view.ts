/** What a chapter returns, and the building blocks that chapters share. */
import { Box3, Vector3 } from "three";
import { DECK } from "./scene/deck";
import { DIMM, socketX } from "./scene/layout";
import type { Tier } from "./scene/routes";
import type { SocketLook } from "./scene/socket";
import type { Label, SceneView } from "./scene/stage";
import type { State } from "./state";
import type { IconName } from "./ui/icons";

export type Control =
  | { kind: "choice"; key: keyof State; label: string; options: { value: string; label: string; icon?: IconName }[] }
  /** The steps of a process, in order. */
  | { kind: "steps"; key: keyof State; label: string; options: { value: string; label: string; where: string }[] }
  | { kind: "slider"; key: keyof State; label: string; stops: number[]; text: string; ends?: [string, string] }
  | { kind: "bars"; key: keyof State; label: string; unit: string;
      options: { value: string; label: string; amount: number; text: string; tone: Tier;
        placeholder?: boolean }[] };

export interface Stat { label: string; value: string; unit: string; tone?: Tier; placeholder?: boolean;
  /** Left out, a memory shows its own icon. */
  icon?: IconName }

/** A condition of the numbers, short enough to read at a glance; a warning changes how they compare. */
export interface Fact { icon: IconName; text: string; warn?: boolean }

/** One memory of a socket, filled up to its limit. */
export interface Capacity {
  name: string; tone: Tier; used: number; limit: number; over: boolean; parts: { label: string; gib: number }[];
}

export interface Chart {
  title: string;
  x: { label: string; ticks: number[] };
  y: { label: string; max: number; step: number };
  series: { name: string; tone: Tier; points: [number, number][] }[];
  reference?: { value: number; label: string };
  marker?: number;
}

/** How a matrix is shared out: a band of rows or of columns for each rank, and rows of that band for each thread. */
export interface Split { by: "rows" | "columns"; ranks: number; threads: number; title: string; result: string }

export interface Table { head: string[]; rows: string[][] }

export interface PanelView {
  title: string;
  body: string;
  controls: Control[];
  stats: Stat[];
  finding: string;
  capacity?: Capacity[];
  /** Set while any speed on the panel is not a measurement: shows a mark. */
  placeholder?: boolean;
  chart?: Chart;
  split?: Split;
  table?: Table;
  /** Always visible. */
  facts: Fact[];
}

/** The way back out of a piece, shown on the picture; the last entry is where the visitor is. */
export interface Trail { steps: { label: string; go: Partial<State> }[]; hint: string }

export interface View { scene: SceneView; panel: PanelView; trail?: Trail }

export const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const S0 = socketX(0);
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const pick = (n: number) => Math.floor(Math.random() * n);

export const ONE_SOCKET = new Box3(V(S0 - 4.6, 0, -3.8), V(S0 + 4.6, 1.2, 3.8));
export const BOTH_SOCKETS = new Box3(V(-9.5, 0, -3.8), V(9.5, 1.2, 3.8));
/** The engine part: the machine with the layers of the model behind it. */
export function engineBox(sockets: number) {
  const back = DECK.z - 0.5;
  return sockets === 2 ? new Box3(V(-9.5, 0, back), V(9.5, 1.9, 3.8)) : new Box3(V(S0 - 4.95, 0, back), V(S0 + 4.95, 1.8, 4.2));
}
export const engineDirection = (sockets: number) => (sockets === 2 ? V(-0.08, 1.05, 1) : V(-0.3, 0.92, 1));
/** Labels in front of the board, next to a stack and a module, so that they cover nothing. */
export const memoryLabels = (hbm: string, ddr: string): Label[] => [
  { id: "in-hbm", tone: "hbm", title: "HBM", detail: hbm, at: V(S0 - 0.4, 0, 4.25), below: true, lean: 0.5 },
  { id: "in-ddr", tone: "ddr", title: "DDR5", detail: ddr, at: V(S0 + DIMM.x[1], 0, 4.05), below: true, lean: 0.2 },
];
export const THREE_QUARTER = V(-0.42, 0.95, 1);
export const MAP = V(-0.12, 1.7, 1);

export const idleLook = (change: Partial<SocketLook> = {}): SocketLook => ({
  lid: false, raise: () => 0, lit: () => true, glass: false, inside: null, cores: () => null, hbm: () => true, ddr: () => true, cached: false, ...change,
});
export const base = (): Omit<SceneView, "shot"> => ({
  box: ONE_SOCKET, direction: THREE_QUARTER, sockets: 1, look: () => idleLook(),
  clustering: null, columns: null, flows: [], reads: [], labels: [],
});

/** Evenly over the first `n` cores of a socket. */
export const anyOf = (socket: number, n: number) => () => ({ socket, index: pick(n) });
export const reading = (n: number, tier: Tier) => (i: number) => (i < n ? tier : null);

export const QUADRANT: Fact = { icon: "quadrant", text: "Quadrant" };
export const FLAT: Fact = { icon: "flat", text: "Flat mode" };
export const ONE: Fact = { icon: "oneSocket", text: "One socket" };
