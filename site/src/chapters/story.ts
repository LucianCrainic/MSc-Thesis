/**
 * The beginning and the end: the question of the thesis, the rule that follows from its measurements, and
 * the three answers.  Start and Summary show the same three cards, first as questions.  Pure functions of the state.
 */
import { Box3 } from "three";
import type { Card, Shares } from "../board";
import raw from "../data/engine-results.json";
import live from "../data/live-run.json";
import { printed } from "../data";
import { DIMM, HBM_TOP } from "../scene/layout";
import type { Beat } from "../scene/stage";
import type { State } from "../state";
import { FLAT, ONE, S0, V, base, idleLook, range, type View } from "../view";

const speedOf = (key: keyof typeof raw.race) => raw.race[key].tokensPerSecond;
const times = (a: keyof typeof raw.race, b: keyof typeof raw.race) => (speedOf(a) / speedOf(b)).toFixed(1);

export const GAINS = {
  tier: times("8b-1s-hbm", "8b-1s-ddr"),
  topology: times("8b-2s-snc4", "8b-1s-hbm"),
  capacity: times("70b-1s-both", "70b-1s-ddr"),
};

const QUESTIONS: Card[] = [
  { race: "tier", icon: "hbm", label: "Tier", text: "How much does the fast memory help?" },
  { race: "topology", icon: "snc4", label: "Topology", text: "Do more sockets and domains help?" },
  { race: "capacity", icon: "together", label: "Capacity", text: "What if the model does not fit?" },
];

const ANSWERS: Record<string, Pick<Card, "value" | "text" | "detail">> = {
  tier: { value: `${GAINS.tier}×`, text: "faster from HBM than from DDR5", detail: "when writing. Reading a prompt takes about as long from either." },
  topology: { value: `${GAINS.topology}×`, text: "faster on two sockets with SNC4", detail: "than on one Quadrant socket, if every group of cores reads its own memory." },
  capacity: { value: `${GAINS.capacity}×`, text: "faster from both memories than from DDR5", detail: "for a model too large for HBM, with every matrix split." },
};

export function start(): View {
  return {
    scene: {
      ...base(), dusk: true, shot: "start",
      // The empty space in front of the board is for the cards.
      box: new Box3(V(S0 - 4.6, 0, -3.8), V(S0 + 4.6, 1.2, 8)),
      look: () => idleLook(),
      labels: [
        { id: "hbm", tone: "hbm", at: V(S0, HBM_TOP + 0.2, -3.2), title: "HBM: fast", detail: "64 GiB, inside the package" },
        { id: "ddr", tone: "ddr", at: V(S0 + 3.7, DIMM.h + 0.2, 1.9), title: "DDR5: large", detail: "512 GiB, on the board" },
      ],
      board: { kind: "cards", cards: QUESTIONS, over: true },
    },
    panel: {
      title: "Can fast memory make a processor write faster?",
      body: "A language model writes one token at a time, and waits for memory. This processor has a fast memory and a large one.",
      controls: [],
      stats: [
        { label: "HBM reads", value: printed("quad.hbm.read56"), unit: "GB/s", tone: "hbm" },
        { label: "DDR5 reads", value: printed("quad.ddr.read56"), unit: "GB/s", tone: "ddr" },
        { label: "HBM holds", value: "64", unit: "GiB", tone: "hbm" },
        { label: "DDR5 holds", value: "512", unit: "GiB", tone: "ddr" },
      ],
      finding: "HBM is twice as fast, DDR5 eight times as large. The thesis asks how a language model should use both.",
      facts: [{ icon: "text", text: "Underlined words: click" }, { icon: "play", text: "Space: play or pause" }, { icon: "stepForward", text: "Arrows: one step" }],
    },
  };
}

export function summary(): View {
  return {
    scene: {
      ...base(), dusk: true, shot: "board",
      board: { kind: "cards", cards: QUESTIONS.map((q) => ({ ...q, ...ANSWERS[q.race] })) },
    },
    panel: {
      title: "HBM pays off, if the engine places the data",
      body: "Writing becomes about twice as fast, as long as every core reads its own memory.",
      controls: [],
      stats: [],
      finding: "DDR5 adds room, not speed: no mix of the two memories was clearly faster than HBM alone.",
      facts: [{ icon: "write", text: "128 tokens written" }, { icon: "text", text: "Single request" }, { icon: "everything", text: "8-bit weights" }],
    },
  };
}

/* ---- A recorded run -------------------------------------------------------------- */

/** The text in real time, until the faster run is done; then both stand still. */
export function writing(): View {
  const { both, ddr } = live.runs;
  const beat = (seconds: number, caption: string): Beat =>
    ({ part: 0, seconds, caption, flows: [], signals: [], cores: () => () => null, sums: () => 0, upi: false });
  return {
    scene: {
      ...base(), dusk: true, shot: "board",
      beats: [beat(both.times.at(-1)!, "run"), { ...beat(8, "finish"), still: true }],
      board: { kind: "text", pieces: live.pieces, runs: [
        { name: "HBM and DDR5", tone: "both", ...both }, { name: "DDR5 alone", tone: "ddr", ...ddr },
      ] },
    },
    panel: {
      title: "The same words, twice as fast",
      body: "The 70B model goes on with a novel. Both runs write exactly the same text. Only the place of the weights differs.",
      controls: [],
      stats: [
        { label: "HBM and DDR5", value: both.tokensPerSecond.toFixed(1), unit: "tokens/s", tone: "hbm" },
        { label: "DDR5 alone", value: ddr.tokensPerSecond.toFixed(1), unit: "tokens/s", tone: "ddr" },
      ],
      finding: "Recorded on the machine and shown in real time. The placement changed the speed, not the text.",
      facts: [{ icon: "everything", text: "Llama 3.1 70B, 8-bit" }, ONE, { icon: "quadrant", text: "Quadrant" }],
    },
  };
}

/* ---- The placement rule --------------------------------------------------------- */

/** Layers drawn; the picture stands for any model. */
const LAYERS = 8;
const all = (share: number) => range(LAYERS).map(() => share);

interface Case { shares: Shares; reading: string; title: string; body: string; finding: string }

export const RULE: Record<State["spill"], Case> = {
  none: {
    shares: { weights: all(1), kv: all(1) }, reading: "Only HBM is read",
    title: "Everything fits: use only HBM",
    body: "The weights and the KV cache both go to HBM, and nothing is read from DDR5.",
    finding: `From HBM the engine writes ${GAINS.tier} times as fast as from DDR5. Reading some of it from DDR5 never clearly helped.`,
  },
  kv: {
    shares: { weights: all(1), kv: range(LAYERS).map((i) => (i < 3 ? 1 : 0)) }, reading: "HBM first, then DDR5 for the rest of the KV cache",
    title: "The KV cache does not fit: move some of its layers",
    body: "All weights stay in HBM, with as much KV cache as fits beside them. Its other layers go to DDR5.",
    finding: "Still faster than DDR5 alone. Splitting the weights as well brought nothing more.",
  },
  weights: {
    shares: { weights: all(0.72), kv: all(1) }, reading: "Both are read at the same time",
    title: "The weights do not fit: split every matrix",
    body: "Every layer keeps most of its rows in HBM and the rest in DDR5. Different cores read the two parts together.",
    finding: `${GAINS.capacity} times as fast as DDR5 alone, and faster than moving whole layers: HBM no longer waits for DDR5.`,
  },
};

export function rule(s: State): View {
  const { shares, reading, title, body, finding } = RULE[s.spill];
  return {
    scene: { ...base(), dusk: true, shot: "board", board: { kind: "rule", shares, reading } },
    panel: {
      title, body,
      controls: [{
        kind: "choice", key: "spill", label: "What does not fit in HBM?",
        options: [{ value: "none", label: "Nothing", icon: "hbm" }, { value: "kv", label: "KV cache", icon: "state" },
          { value: "weights", label: "Weights", icon: "everything" }],
      }],
      stats: [],
      finding,
      facts: [FLAT, { icon: "distance", text: "Not to scale" }],
    },
  };
}
