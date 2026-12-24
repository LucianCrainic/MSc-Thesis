/** Paths that requests follow through the machine, as polylines. */
import { Vector3 } from "three";
import {
  DIMM, HBM, HBM_TOP, LANE, PACKAGE, TILE, coreCentre, dimmCentre, hbmCentre, sideX, sideZ, socketX,
  tileCentre,
} from "./layout";

export type Tier = "hbm" | "ddr";
export interface Device { tier: Tier; socket: number; tile: number }

export interface Path { points: Vector3[]; at: number[]; length: number }

export function polyline(points: Vector3[]): Path {
  const at = [0];
  for (let i = 1; i < points.length; i++) {
    at.push(at[i - 1] + points[i].distanceTo(points[i - 1]));
  }
  return { points, at, length: at[at.length - 1] };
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
