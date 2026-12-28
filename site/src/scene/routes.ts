/** Paths that requests follow through the machine, as polylines. */
import { Vector3 } from "three";
import {
  CORES_PER_TILE, DIMM, HBM, HBM_TOP, LANE, PACKAGE, SUM, TILE, coreCentre, dimmCentre, hbmCentre, sideX, sideZ, sliceCentre,
  socketX, tileCentre,
} from "./layout";

export type Tier = "hbm" | "ddr";
export interface Device { tier: Tier; socket: number; tile: number }

export interface Path { points: Vector3[]; at: number[]; length: number;
  /** Distance at which each corner of the original line is passed. */
  corners: number[] }

const BEND = 0.28;
const BEND_STEPS = 5;

/** A line through the points, with its corners rounded so that requests do not turn on the spot. */
export function polyline(corners: Vector3[]): Path {
  const points = [corners[0]];
  const passed = [0];
  corners.slice(1, -1).forEach((corner, i) => {
    const before = corners[i];
    const after = corners[i + 2];
    const from = corner.clone().lerp(before, Math.min(0.5, BEND / (corner.distanceTo(before) || 1)));
    const to = corner.clone().lerp(after, Math.min(0.5, BEND / (corner.distanceTo(after) || 1)));
    for (let k = 0; k <= BEND_STEPS; k++) {
      const t = k / BEND_STEPS;
      points.push(from.clone().lerp(corner, t).lerp(corner.clone().lerp(to, t), t));
    }
    passed.push(points.length - 1 - Math.floor(BEND_STEPS / 2));
  });
  points.push(corners[corners.length - 1]);
  passed.push(points.length - 1);
  const at = [0];
  for (let i = 1; i < points.length; i++) {
    at.push(at[i - 1] + points[i].distanceTo(points[i - 1]));
  }
  return { points, at, length: at[at.length - 1], corners: passed.map((i) => at[i]) };
}

export function pointOn(path: Path, distance: number, out: Vector3) {
  const { points, at } = path;
  let i = 1;
  while (i < at.length - 1 && at[i] < distance) i++;
  const span = at[i] - at[i - 1] || 1;
  return out.lerpVectors(points[i - 1], points[i], Math.min(1, Math.max(0, (distance - at[i - 1]) / span)));
}

export const reversed = (path: Path) => polyline([...path.points].reverse());

/** `spread` in [-1, 1] keeps parallel requests from drawing on top of each other. */
export function route(from: Device, core: { socket: number; index: number }, spread = 0, channel = 0): Path {
  const end = coreCentre(core.socket, core.index).setY(LANE);
  const tile = tileCentre(from.socket, from.tile);
  const points: Vector3[] = [];
  let entry: Vector3;

  if (from.tier === "hbm") {
    const stack = hbmCentre(from.socket, from.tile);
    const x = stack.x + spread * HBM.w * 0.4;
    points.push(new Vector3(x, HBM_TOP + 0.05, stack.z));
    entry = new Vector3(x, LANE, tile.z + sideZ(from.tile) * TILE.d * 0.5);
  } else {
    const dimm = dimmCentre(from.socket, from.tile, channel);
    const z = tile.z + spread * TILE.d * 0.42;
    points.push(new Vector3(dimm.x, DIMM.h * 0.8, dimm.z + spread * DIMM.d * 0.42));
    entry = new Vector3(tile.x + sideX(from.tile) * TILE.w * 0.5, LANE, z);
  }
  points.push(entry);

  if (core.socket !== from.socket) {
    // To the gap between the tile rows, out along a UPI link, into the other socket.
    const lane = Math.round(spread * 1.5 + 0.5) * 0.12 - 0.06;
    const direction = Math.sign(socketX(core.socket) - socketX(from.socket));
    points.push(new Vector3(entry.x, LANE, lane));
    points.push(new Vector3(socketX(from.socket) + direction * PACKAGE.w * 0.5, LANE, lane));
    points.push(new Vector3(socketX(core.socket) - direction * PACKAGE.w * 0.5, LANE, lane));
    points.push(new Vector3(end.x, LANE, lane));
  } else if (from.tier === "hbm") {
    points.push(new Vector3(entry.x, LANE, end.z));
  } else {
    points.push(new Vector3(end.x, LANE, entry.z));
  }
  points.push(end);
  return polyline(points);
}

export const MEMORY = { hbm: "HBM", ddr: "DDR5" } as const;

/**
 * What happens on each leg of `route`, for a visitor who follows one read, and last
 * what happens at its end.
 */
export function legsOf(from: Device, core: { socket: number; index: number }) {
  const tile = Math.floor(core.index / CORES_PER_TILE);
  const leaves = from.tier === "hbm" ? `Leaves the stack of tile ${from.tile}` : `Leaves a module of tile ${from.tile}`;
  const arrives = `Reaches a core of tile ${tile}`;
  const title = `One read from ${MEMORY[from.tier]}`;
  if (core.socket !== from.socket) {
    const inside = `Arrives in socket ${core.socket}`;
    const over = `Crosses the UPI links to socket ${core.socket}`;
    return { title, legs: [leaves, `Passes tile ${from.tile}`, "Heads for the edge of the package", over, inside, inside, arrives] };
  }
  const inside = tile === from.tile ? `Stays on tile ${tile}, the shortest way` : `Crosses the package to tile ${tile}`;
  return { title, legs: [leaves, inside, inside, arrives] };
}

/** Partial sums from a core of one rank to a core of another, over the bridges or the UPI links. */
export function sumsRoute(from: { socket: number; index: number }, to: { socket: number; index: number }, spread: number): Path {
  const a = coreCentre(from.socket, from.index).setY(LANE);
  const b = coreCentre(to.socket, to.index).setY(LANE);
  if (from.socket === to.socket) return polyline([a, new Vector3(b.x, LANE, a.z), b]);
  const lane = Math.round(spread * 1.5 + 0.5) * 0.12 - 0.06;
  return polyline([a, new Vector3(a.x, LANE, lane), new Vector3(b.x, LANE, lane), b]);
}

/** The copy of a missed line that Cache mode installs in the HBM stack. */
export function installRoute(socket: number, tile: number, spread: number): Path {
  const centre = tileCentre(socket, tile);
  const stack = hbmCentre(socket, tile);
  const edge = centre.x + sideX(tile) * TILE.w * 0.5;
  const x = stack.x + spread * HBM.w * 0.4;
  return polyline([
    new Vector3(edge, LANE, centre.z),
    new Vector3(edge, LANE, centre.z + sideZ(tile) * TILE.d * 0.45),
    new Vector3(x, LANE, centre.z + sideZ(tile) * TILE.d * 0.55),
    new Vector3(x, HBM_TOP + 0.05, stack.z),
  ]);
}

interface CoreAt { socket: number; index: number }
/** A place in the vector of a rank; `along` in [-1, 1] moves within the slice. */
export interface SliceAt { perSocket: number; rank: number; slice: number; along?: number }

/** From the vector of a rank over its HBM stacks to the edge of the tiles. */
function inward(s: SliceAt) {
  const foot = sliceCentre(s.perSocket, s.rank, s.slice);
  const x = foot.x + (s.along ?? 0) * SUM.width(s.perSocket) * 0.4;
  const side = Math.sign(foot.z);
  const over = HBM_TOP + 0.14;
  return [
    new Vector3(x, foot.y + SUM.h * 0.5, foot.z), new Vector3(x, over + 0.12, foot.z - side * 0.3),
    new Vector3(x, over, side * (HBM.z - HBM.d / 2)), new Vector3(x, LANE, side * (TILE.offset + TILE.d * 0.46)),
  ];
}

/** The leader's signal to a thread, or a thread's to the leader: a hop over the cores between them. */
export function signalRoute(from: CoreAt, to: CoreAt): Path {
  const a = coreCentre(from.socket, from.index).setY(LANE);
  const b = coreCentre(to.socket, to.index).setY(LANE);
  return polyline([a, a.clone().lerp(b, 0.5).setY(LANE + 0.18 + 0.1 * a.distanceTo(b)), b]);
}

/** What a thread computed, into the vector of its rank. */
export function writeRoute(from: CoreAt, to: SliceAt): Path {
  const core = coreCentre(from.socket, from.index).setY(LANE);
  const way = inward(to).reverse();
  return polyline([core, new Vector3(way[0].x, LANE, core.z), ...way]);
}

/** A thread reads a slice of another rank in its socket and adds it to its own, or copies it. */
export function addRoute(from: SliceAt, core: CoreAt, to: SliceAt): Path {
  const at = coreCentre(core.socket, core.index).setY(LANE);
  const way = inward(from);
  const back = inward(to).reverse();
  return polyline([...way, new Vector3(way[3].x, LANE, at.z), at, new Vector3(back[0].x, LANE, at.z), ...back]);
}

/** A slice read by the rank of the same number in the other socket: over UPI link `link`. */
export function upiRoute(from: SliceAt, to: SliceAt, link: number): Path {
  const way = inward(from);
  const back = inward(to).reverse();
  const z = (link - 1.5) * 0.12;
  const edge = (x: number) => Math.sign(x) * (Math.abs(socketX(0)) - PACKAGE.w * 0.5);
  return polyline([
    ...way, new Vector3(way[3].x, LANE, z), new Vector3(edge(way[3].x), 0.26, z), new Vector3(edge(back[0].x), 0.26, z),
    new Vector3(back[0].x, LANE, z), ...back,
  ]);
}
