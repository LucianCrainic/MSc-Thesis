import type { State } from "./state";
import type { IconName } from "./ui/icons";

/** What a flat board shows: ideas that have no place in the machine, drawn on the page by src/ui/board.ts. */

/** KV cache: one column per word, with a card under it once its key and value are stored. */
export interface KvFrame {
  /** Words on the board, and how many of them have a card. */
  words: number;
  cards: number;
  /** Cards being worked out in this beat: from, to. */
  making: [number, number] | null;
  /** The word that looks back at every card. */
  looking: number | null;
  /** The word that has just been written. */
  fresh: number | null;
  /** Keys and values worked out since the start. */
  made: number;
}

export interface Runner {
  name: string;
  detail: string;
  /** The memory that it reads. */
  tone: "hbm" | "ddr" | "both" | "cache";
  /** Measured time to the finish. */
  seconds: number;
  /** The measured value, in the words of the thesis. */
  result: string;
  first: boolean;
}

/** One of the three questions, or its answer.  A click opens the race that shows it. */
export interface Card {
  icon: IconName;
  label: string;
  /** The answer as one number; left out while it is still a question. */
  value?: string;
  text: string;
  detail?: string;
  race: State["race"];
}

/** Which part of each layer lies in HBM, from 0 to 1; the rest of it is in DDR5. */
export interface Shares { weights: number[]; kv: number[] }

export type Board =
  /** `over`: at the foot of the 3D model, which stays visible. */
  | { kind: "cards"; cards: Card[]; over?: boolean }
  /** A text that appears as it was written: the second at which each piece came, for each run. */
  | { kind: "text"; pieces: string[]; runs: { name: string; tone: Runner["tone"]; tokensPerSecond: number; times: number[] }[] }
  | { kind: "rule"; shares: Shares; reading: string }
  | { kind: "kv"; words: string[]; prompt: number }
  | { kind: "race"; runners: Runner[]; tokens: number; verb: string;
      /** How many times faster than in reality the race runs. */
      haste: number };

/** Whether the drawing takes the place of the 3D model. */
export const isFlat = (board: Board | undefined) => Boolean(board) && !(board!.kind === "cards" && board!.over);
