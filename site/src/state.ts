import type { IconName } from "./ui/icons";

export const PARTS = [
  { id: "opening", name: "Start", icon: "question" },
  { id: "hardware", name: "Hardware", icon: "processor" },
  { id: "engine", name: "Engine", icon: "engine" },
  { id: "findings", name: "Results", icon: "race" },
] as const satisfies readonly { id: string; part?: string; name: string; icon: IconName }[];
export type PartId = (typeof PARTS)[number]["id"];

/** In each part the main route comes first.  `deep`: a chapter beside that route, for whoever wants more. */
export const CHAPTERS = [
  { id: "start", part: "opening", name: "The question", icon: "question" },
  { id: "processor", part: "hardware", name: "Processor", icon: "processor" },
  { id: "node", part: "hardware", name: "Two sockets", icon: "twoSockets" },
  { id: "memory", part: "hardware", name: "Flat or Cache", icon: "flat" },
  { id: "clustering", part: "hardware", name: "Quadrant or SNC4", icon: "quadrant" },
  { id: "distance", part: "hardware", name: "Distance", icon: "distance", deep: true },
  { id: "compare", part: "hardware", name: "Side by side", icon: "compare", deep: true },
  { id: "token", part: "engine", name: "One token", icon: "write" },
  { id: "kv", part: "engine", name: "KV cache", icon: "state" },
  { id: "placement", part: "engine", name: "Placement", icon: "placement" },
  { id: "together", part: "engine", name: "Both memories", icon: "together" },
  { id: "exchange", part: "engine", name: "Two sockets", icon: "twoSockets" },
  { id: "load", part: "engine", name: "Loading", icon: "load", deep: true },
  { id: "ranks", part: "engine", name: "Ranks and domains", icon: "snc4", deep: true },
  { id: "rank", part: "engine", name: "Inside a rank", icon: "cores", deep: true },
  { id: "writing", part: "findings", name: "See it write", icon: "write" },
  { id: "race", part: "findings", name: "Race", icon: "race" },
  { id: "rule", part: "findings", name: "The rule", icon: "placement" },
  { id: "summary", part: "findings", name: "Summary", icon: "finding" },
  { id: "results", part: "findings", name: "Try it", icon: "choose" },
] as const satisfies readonly { id: string; part?: string; name: string; icon: IconName; deep?: boolean }[];
type Chapter = (typeof CHAPTERS)[number];
export type ChapterId = Chapter["id"];
export type HardwareId = Extract<Chapter, { part: "hardware" }>["id"];
export type EngineId = Exclude<ChapterId, HardwareId>;

export const chapterOf = (id: ChapterId): Chapter => CHAPTERS.find((c) => c.id === id)!;
export const isDeep = (id: ChapterId) => "deep" in chapterOf(id);
/** The chapters that "Next" leads through; the others are one click away. */
export const ROUTE: ChapterId[] = CHAPTERS.filter((c) => !("deep" in c)).map((c) => c.id);
export const isHardware = (id: ChapterId): id is HardwareId => chapterOf(id).part === "hardware";

export const CORE_STOPS = [1, 2, 4, 8, 14, 28, 56];
export const GIB_STOPS = [8, 16, 24, 32, 40, 48, 56, 64, 96, 128];
/** Positions already in the context when a token is written: the prompts of the thesis's main measurements,
 *  and for the 70B longer ones, where its KV cache outgrows HBM. */
export const CONTEXT_STOPS = {
  "8b": [2048, 8192, 16384, 32768, 65536],
  "70b": [2048, 8192, 32768, 65536, 98304, 130816],
};
export const STEPS = ["wake", "read", "part", "socket", "upi", "copy", "layer"] as const;
export type Step = (typeof STEPS)[number];

export interface State {
  chapter: ChapterId;
  /** Processor: the package as a whole, a kind of part, or one piece of that kind. */
  package: "closed" | "open" | "layers";
  zoom: "all" | "one";
  piece: number;
  part: "all" | "cores" | "tiles" | "hbm" | "ddr" | "bridges";
  /** Two sockets: where the data are. */
  place: "local" | "remote" | "both" | "interleaved";
  mode: "flat" | "cache";
  tier: "hbm" | "ddr";
  cores: number;
  gib: number;
  metric: "bandwidth" | "latency";
  load: "idle" | "loaded";
  cluster: "quad" | "snc4";
  readers: "56" | "14";
  target: "own" | "d1" | "d2" | "d3" | "remote";
  config: "quad" | "snc4" | "cache";
  /** Engine: reading the prompt or writing the answer. */
  phase: "prompt" | "answer";
  model: "8b" | "70b";
  context: number;
  /** HBM only, DDR5 only, or both: whole layers in turn, or rows of every layer at once. */
  use: "hbm" | "ddr" | "layers" | "rows";
  /** Cores of a socket that read DDR5 in the row split.  Always 0, the engine's own choice: the page has no control for it. */
  ddrCores: number;
  sockets: "1" | "2";
  /** SNC4: a rank is one domain or a whole socket. */
  unit: "domain" | "socket";
  /** KV cache: with it, or with every word worked out again. */
  kept: "yes" | "no";
  /** Loading: by the engine, or by a program that leaves the place to the system. */
  loader: "engine" | "plain";
  /** Race: what differs between the runners, after the research questions of the thesis. */
  race: "tier" | "topology" | "capacity" | "engine";
  /** The rule: what does not fit in HBM. */
  spill: "none" | "kv" | "weights";
  /** Inside a rank: one step of a layer, or all of them in a row. */
  step: Step;
}

export const initial: State = {
  chapter: "processor",
  package: "closed",
  zoom: "all",
  piece: 0,
  part: "all",
  place: "local",
  mode: "flat",
  tier: "hbm",
  cores: 56,
  gib: 8,
  metric: "bandwidth",
  load: "idle",
  cluster: "quad",
  readers: "56",
  target: "own",
  config: "quad",
  phase: "answer",
  model: "8b",
  context: 8192,
  use: "hbm",
  ddrCores: 0,
  sockets: "1",
  unit: "domain",
  kept: "yes",
  loader: "engine",
  race: "tier",
  spill: "none",
  step: "wake",
};

/** Settings a chapter opens with, so that it starts on the case it explains. */
export const OPENING: Partial<Record<ChapterId, Partial<State>>> = {
  token: { phase: "answer", model: "8b", context: 8192 },
  kv: { kept: "yes" },
  load: { loader: "engine" },
  placement: { model: "8b", use: "hbm", context: 8192 },
  together: { model: "70b", use: "layers", context: 8192, cluster: "quad" },
  exchange: { sockets: "2" },
  ranks: { model: "8b", use: "hbm", context: 8192, cluster: "snc4", unit: "domain", sockets: "1" },
  rank: { model: "8b", use: "hbm", context: 8192, cluster: "snc4", unit: "domain", sockets: "2", step: "wake" },
  race: { race: "tier", phase: "answer", sockets: "1" },
  rule: { spill: "none" },
  results: { model: "70b", sockets: "1", use: "rows", context: 8192, cluster: "quad", unit: "domain" },
};

/** A longer context than the model offers falls back to the longest one below it. */
export function settle(state: State): State {
  const stops = CONTEXT_STOPS[state.model];
  if (stops.includes(state.context)) return state;
  return { ...state, context: stops.filter((c) => c <= state.context).at(-1) ?? stops[0] };
}
