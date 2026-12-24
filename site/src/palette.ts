/** Orange is HBM and blue is DDR5 everywhere, as in the thesis figures. */
export const COLOURS = {
  hbm: "#c96f12",
  hbmLight: "#dd8c37",
  ddr: "#2f66a8",
  ddrDark: "#1f4675",
  ddrLight: "#4d8ad2",
  ink: "#263445",
  stage: "#eceff1",
  /** The engine part dims the lights, so that the data stand out. */
  dusk: "#25303c",
  absent: "#93a0ab",
  /** Partial sums between ranks: neither memory. */
  sums: "#f2e9d8",
  board: "#a9b6bf",
  package: "#8d9ba7",
  tile: "#34404d",
  core: "#687684",
  bridge: "#8c5a78",
  link: "#55626e",
  dim: "#bcc6cd",
  lid: "#c9cfd4",
} as const;
