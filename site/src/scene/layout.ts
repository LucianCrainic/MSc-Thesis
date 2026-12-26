/**
 * Where everything stands, in scene units.  One place, so that the model, the
 * traffic, the domain outlines and the labels cannot disagree.
 *
 * The layout is schematic: ownership and paths follow the thesis (each tile has
 * 14 cores, one HBM stack and two DDR5 channels); distances are not to scale, and
 * the position of tiles 0 to 3 is inferred from the measured latencies.
 */
import { Vector3 } from "three";

export const TILES = 4;
export const CORES_PER_TILE = 14;
export const CORES = TILES * CORES_PER_TILE;
export const HBM_LAYERS = 8;

/** Half the distance between the two sockets; also half the width of one board. */
export const SOCKET_HALF = 4.95;
export const BOARD_DEPTH = 8.4;

export const PACKAGE = { w: 5.3, d: 7.3, h: 0.16 };
export const TILE = { w: 2, d: 2, h: 0.2, offset: 1.07 };
export const CORE = { size: 0.34, h: 0.12, pitch: 0.46 };
export const HBM = { w: 1.3, d: 0.95, layer: 0.055, base: 0.07, z: 2.85 };
export const DIMM = { w: 0.13, d: 3, h: 0.95, z: 1.9, x: [3.35, 4] as const };

export const TILE_TOP = PACKAGE.h + TILE.h;
export const CORE_TOP = TILE_TOP + CORE.h;
export const HBM_TOP = PACKAGE.h + HBM.base + HBM_LAYERS * HBM.layer;
/** Height at which requests travel, just above the cores. */
export const LANE = CORE_TOP + 0.12;

/** The vector that a rank adds up, on the board beyond its memory: behind the package for tiles 0 and 1, else in front. */
export const SUM = { h: 1.35, d: 0.22, z: 3.98, width: (slices: number) => (slices === 1 ? 3.8 : 1.96 / slices) };

export const socketX = (socket: number) => (socket === 0 ? -SOCKET_HALF : SOCKET_HALF);
/** Tiles 0 1 in the back row, 2 3 in the front row. */
export const sideX = (tile: number) => (tile % 2 === 0 ? -1 : 1);
export const sideZ = (tile: number) => (tile < 2 ? -1 : 1);

export function tileCentre(socket: number, tile: number) {
  return new Vector3(
    socketX(socket) + sideX(tile) * TILE.offset, 0, sideZ(tile) * TILE.offset,
  );
}

export function hbmCentre(socket: number, tile: number) {
  return new Vector3(socketX(socket) + sideX(tile) * TILE.offset, 0, sideZ(tile) * HBM.z);
}

export function dimmCentre(socket: number, tile: number, channel: number) {
  return new Vector3(
    socketX(socket) + sideX(tile) * DIMM.x[channel], 0, sideZ(tile) * DIMM.z,
  );
}

/** A 4 x 4 grid without the two middle cells of the outer column (memory controller). */
const CORE_CELLS: [number, number][] = [];
for (let row = 0; row < 4; row++) {
  for (let column = 0; column < 4; column++) {
    if (column === 0 && (row === 1 || row === 2)) continue;
    CORE_CELLS.push([column, row]);
  }
}

/** Core `index` (0 to 55) of a socket; cores 14t to 14t+13 are on tile t. */
export function coreCentre(socket: number, index: number) {
  const tile = Math.floor(index / CORES_PER_TILE);
  const [column, row] = CORE_CELLS[index % CORES_PER_TILE];
  const centre = tileCentre(socket, tile);
  centre.x += -sideX(tile) * (column - 1.5) * CORE.pitch;
  centre.z += (row - 1.5) * CORE.pitch;
  return centre;
}

/** Foot of slice `slice` of the vector of rank `rank`; with one rank per socket, the vector is one piece. */
export function sliceCentre(perSocket: number, rank: number, slice: number) {
  const socket = Math.floor(rank / perSocket);
  if (perSocket === 1) return new Vector3(socketX(socket), 0.02, SUM.z);
  const tile = rank % perSocket;
  // The stacks hide the board right behind them.
  return new Vector3(
    tileCentre(socket, tile).x + (slice - (perSocket - 1) / 2) * SUM.width(perSocket),
    sideZ(tile) < 0 ? 0.34 : 0.02, sideZ(tile) * SUM.z,
  );
}
