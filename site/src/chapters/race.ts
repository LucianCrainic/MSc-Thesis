/**
 * The race: the measured answers to the research questions of the thesis, replayed.  Every
 * runner does the same work, and its bar moves at its measured speed.  Pure functions of the state.
 */
import type { Runner } from "../board";
import raw from "../data/engine-results.json";
import type { Beat, SceneView } from "../scene/stage";
import type { State } from "../state";
import { FLAT, ONE, QUADRANT, base, type Fact, type View } from "../view";

type Key = keyof typeof raw.race;
interface Entry { key: Key; name: string; detail: string; tone: Runner["tone"] }
interface Race { entries: Entry[]; title: string; body: string; answer: string; prompt: string; facts: Fact[] }

/** Each phase is a workload of its own in the thesis. */
const WRITTEN = 128;
const READ = 2048;
/** Longest time on screen that a race may take. */
const PATIENCE = 8;
/** The finished race stays in view. */
const REST = 5;

const rate = (key: Key) => raw.race[key].tokensPerSecond;
const wait = (key: Key) => raw.race[key].readSeconds;
/** How many times as fast `a` is as `b`. */
const times = (a: number, b: number) => (a / b).toFixed(1);

const MODEL_8B: Fact = { icon: "everything", text: "Llama 3.1 8B, 8-bit" };

/** Its stock version cannot place a model in HBM, and it reads another file of 8-bit weights. */
const VLLM: Fact[] = [
  { icon: "warning", text: "vLLM: changed for HBM", warn: true }, { icon: "warning", text: "vLLM: other 8-bit checkpoint", warn: true },
];

/** The same three engines on two sockets. */
const ENGINES_ON_TWO: Race = {
  entries: [
    { key: "8b-2s-hbm", name: "TinyLlama.c", detail: "one rank per socket", tone: "hbm" },
    { key: "vllm-8b-2s-hbm", name: "vLLM", detail: "one rank per socket", tone: "hbm" },
    { key: "llamacpp-8b-2s-hbm", name: "llama.cpp", detail: "one process over both", tone: "hbm" },
  ],
  title: "Does a second socket always help?",
  body: "The same three engines and the same model, now on both sockets.",
  answer: `No. TinyLlama.c gains ${times(rate("8b-2s-hbm"), rate("8b-1s-hbm"))} times and vLLM ${times(rate("vllm-8b-2s-hbm"), rate("vllm-8b-1s-hbm"))}. `
    + "llama.cpp, one process over both sockets, drops to half its speed.",
  prompt: "vLLM is first again. llama.cpp hardly gains from the second socket.",
  facts: [MODEL_8B, ...VLLM],
};

export const RACES: Record<State["race"], Race> = {
  tier: {
    entries: [
      { key: "8b-1s-hbm", name: "HBM", detail: "placed by the engine", tone: "hbm" },
      { key: "8b-1s-cache", name: "Cache mode", detail: "the hardware decides", tone: "cache" },
      { key: "8b-1s-ddr", name: "DDR5", detail: "HBM not used", tone: "ddr" },
    ],
    title: "Which memory is faster?",
    body: "The same engine and the same model. Only the memory that holds the model changes.",
    answer: `From HBM, the engine writes ${times(rate("8b-1s-hbm"), rate("8b-1s-ddr"))} times as fast as from DDR5. Cache mode gets most of the way, without any plan.`,
    prompt: "A tie. Reading keeps the cores busy, so the memory hardly matters.",
    facts: [MODEL_8B, ONE],
  },
  topology: {
    entries: [
      { key: "8b-2s-snc4", name: "Two sockets", detail: "SNC4, 8 ranks", tone: "hbm" },
      { key: "8b-2s-hbm", name: "Two sockets", detail: "Quadrant, 2 ranks", tone: "hbm" },
      { key: "8b-1s-snc4", name: "One socket", detail: "SNC4, 4 ranks", tone: "hbm" },
      { key: "8b-1s-hbm", name: "One socket", detail: "Quadrant, 1 rank", tone: "hbm" },
    ],
    title: "Do more sockets and domains help?",
    body: "All four read from HBM. What changes is how many ranks share the work, and how close their memory is.",
    answer: `Both help, because every rank reads its own memory. Together they write ${times(rate("8b-2s-snc4"), rate("8b-1s-hbm"))} times as fast.`,
    prompt: "The second socket helps here too. SNC4 does not, because reading a prompt hardly waits for memory.",
    facts: [MODEL_8B, { icon: "hbm", text: "All from HBM" }],
  },
  capacity: {
    entries: [
      { key: "70b-1s-both", name: "Both memories", detail: "split by rows", tone: "both" },
      { key: "70b-1s-ddr", name: "DDR5", detail: "HBM not used", tone: "ddr" },
      { key: "70b-1s-cache", name: "Cache mode", detail: "the hardware decides", tone: "cache" },
    ],
    title: "What if the model does not fit?",
    body: "The 70B model is larger than one socket’s HBM. So some of it has to come from DDR5.",
    answer: `Reading both at once is ${times(rate("70b-1s-both"), rate("70b-1s-ddr"))} times as fast as DDR5 alone. Cache mode falls behind even that.`,
    prompt: "Again a tie: the prompt takes about as long, wherever the weights are.",
    facts: [{ icon: "everything", text: "Llama 3.1 70B, 8-bit" }, ONE],
  },
  engine: {
    entries: [
      { key: "8b-1s-hbm", name: "TinyLlama.c", detail: "this thesis", tone: "hbm" },
      { key: "llamacpp-8b-1s-hbm", name: "llama.cpp", detail: "", tone: "hbm" },
      { key: "vllm-8b-1s-hbm", name: "vLLM", detail: "", tone: "hbm" },
    ],
    title: "How does it compare?",
    body: "Three engines run the same model on one socket, all from HBM.",
    answer: `TinyLlama.c writes ${times(rate("8b-1s-hbm"), rate("vllm-8b-1s-hbm"))} times as fast as the other two, which are level.`,
    prompt: `vLLM reads the prompt ${times(wait("8b-1s-hbm"), wait("vllm-8b-1s-hbm"))} times as fast. This points to the computation, not to the placement.`,
    facts: [MODEL_8B, ONE, ...VLLM],
  },
};

const round = (seconds: number) => [1, 2, 5, 10, 20].find((n) => seconds / n <= PATIENCE)!;

export function race(s: State): View {
  const { entries, title, body, answer, prompt, facts } = s.race === "engine" && s.sockets === "2" ? ENGINES_ON_TWO : RACES[s.race];
  const writing = s.phase === "answer";
  const seconds = (key: Key) => (writing ? WRITTEN / rate(key) : wait(key));
  const best = Math.min(...entries.map((e) => seconds(e.key)));
  const slowest = Math.max(...entries.map((e) => seconds(e.key)));
  const haste = round(slowest);
  const runners = entries.map(({ key, ...rest }): Runner => ({
    ...rest, seconds: seconds(key), first: seconds(key) === best,
    result: writing ? `${rate(key).toFixed(1)} tokens/s` : `${wait(key).toFixed(wait(key) < 10 ? 2 : 1)} s`,
  }));
  const beat = (time: number, caption: string): Beat =>
    ({ part: 0, seconds: time, caption, flows: [], signals: [], cores: () => () => null, sums: () => 0, upi: false });
  const scene: SceneView = {
    ...base(), dusk: true, shot: "board",
    beats: [beat(slowest / haste, "run"), { ...beat(REST, "finish"), still: true }],
    board: { kind: "race", runners, haste, tokens: writing ? WRITTEN : READ, verb: writing ? "Write" : "Read" },
  };
  return {
    scene,
    panel: {
      title, body,
      controls: [{
        kind: "choice", key: "race", label: "Question",
        options: [{ value: "tier", label: "Tier", icon: "hbm" }, { value: "topology", label: "Topology", icon: "snc4" },
          { value: "capacity", label: "Capacity", icon: "together" }, { value: "engine", label: "Engines", icon: "engine" }],
      }, ...(s.race === "engine" ? [{
        kind: "choice" as const, key: "sockets" as const, label: "Sockets",
        options: [{ value: "1", label: "One", icon: "oneSocket" as const }, { value: "2", label: "Two", icon: "twoSockets" as const }],
      }] : []), {
        kind: "choice", key: "phase", label: "Task",
        options: [{ value: "answer", label: "Writing", icon: "write" }, { value: "prompt", label: "Reading", icon: "read" }],
      }],
      stats: [],
      finding: writing ? answer : prompt,
      table: {
        head: ["Measured", "Reads 2,048", "Writes"],
        rows: entries.map((e) => [s.race === "topology" ? `${e.name}, ${e.detail.split(",")[0]}` : e.name,
          `${wait(e.key).toFixed(wait(e.key) < 10 ? 2 : 1)} s`, `${rate(e.key).toFixed(1)} tokens/s`]),
      },
      facts: [...facts, ...(s.race === "topology" ? [FLAT] : s.race === "engine" ? [QUADRANT] : [])],
    },
  };
}
