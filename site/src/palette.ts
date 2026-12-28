/**
 * Orange is HBM and blue is DDR5 everywhere, as in the thesis figures.  The rest
 * follows the banner of the repository: a burgundy package with gold bridges.
 */
export const COLOURS = {
  hbm: "#ee8f22",
  hbmLight: "#ffb648",
  ddr: "#3d7ad6",
  ddrDark: "#17224f",
  ddrLight: "#5b9fe6",
  absent: "#a08d96",
  /** Partial sums between ranks: neither memory. */
  sums: "#fff1d6",
  /** A sum that still lacks the other ranks, and one that is complete. */
  partial: "#ff7f93",
  done: "#74d3ae",
  package: "#7c1a35",
  tile: "#241019",
  core: "#a9707c",
  gold: "#e9b252",
  slot: "#2b1a24",
  latch: "#f4ece8",
  metal: "#c9c0c8",
  lid: "#d8d2d8",
} as const;

export interface Mood {
  board: string;
  /** What a part fades to when it is not the subject. */
  dim: string;
  /** Lines drawn on the model. */
  ink: string;
  /** How far the lights go down, from 0 to about 1. */
  dark: number;
}

const NIGHT = { board: "#3f1a2d", dim: "#5a3545", ink: "#ffdcae" };

/** Light around the model.  The engine part dims it, so that the data stand out; the backdrop itself is in styles.css. */
export const MOODS: Record<"light" | "dark", Record<"day" | "dusk", Mood>> = {
  light: { day: { board: "#ecd0c4", dim: "#dcc3ba", ink: "#4a0d1e", dark: 0 }, dusk: { ...NIGHT, dark: 0.75 } },
  dark: { day: { ...NIGHT, dark: 0.45 }, dusk: { ...NIGHT, board: "#331425", dark: 0.85 } },
};
