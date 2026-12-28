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

export type Board =
  | { kind: "kv"; words: string[]; prompt: number }
  | { kind: "race"; runners: Runner[]; tokens: number; verb: string;
      /** How many times faster than in reality the race runs. */
      haste: number };
