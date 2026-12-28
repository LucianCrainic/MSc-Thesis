/** KV cache: what the engine keeps of every word, and why it reads all of it back.  Pure functions of the state. */
import type { KvFrame } from "../board";
import { GIB, MODELS, kvRead } from "../engine/plan";
import type { Beat, SceneView } from "../scene/stage";
import type { State } from "../state";
import { base, type View } from "../view";

const M = MODELS["8b"];
/** A word stands for a token, as in the text above the engine. */
export const WORDS = "The cat sat on the mat and fell asleep".split(" ");
export const PROMPT = 5;
/** Written words that go back in; the last one does not, because nothing follows it. */
const ROUNDS = WORDS.length - PROMPT - 1;

export function beatsOf(kept: State["kept"]): Beat[] {
  let now: KvFrame = { words: PROMPT, cards: 0, making: null, looking: null, fresh: null, made: 0 };
  const beats: Beat[] = [];
  const beat = (part: number, seconds: number, caption: string, change: Partial<KvFrame>) => {
    now = { ...now, making: null, looking: null, fresh: null, ...change };
    beats.push({ part, seconds, caption, frame: now, flows: [], signals: [], cores: () => () => null, sums: () => 0, upi: false });
  };

  beat(0, 3.4, "The prompt goes in at once, and every word leaves a card: its key and its value",
    { cards: PROMPT, making: [0, PROMPT], made: PROMPT });
  beat(0, 2.2, `Out comes the first new word: “${WORDS[PROMPT]}”`, { words: PROMPT + 1, fresh: PROMPT });
  for (let round = 0; round < ROUNDS; round++) {
    const at = PROMPT + round;
    const word = WORDS[at];
    if (kept === "yes") {
      beat(round + 1, 2.4, `“${word}” goes in and adds one card of its own`, { cards: at + 1, making: [at, at + 1], made: now.made + 1 });
    } else {
      beat(round + 1, 1.8, "Nothing was kept: the cards are gone", { cards: 0 });
      beat(round + 1, 2.8, `So all ${at + 1} words go in again, to make the same cards`,
        { cards: at + 1, making: [0, at + 1], made: now.made + at + 1 });
    }
    beat(round + 1, 2.8, `To find the next word, “${word}” looks back at all ${at + 1} cards`, { looking: at });
    beat(round + 1, 1.8, `Out comes “${WORDS[at + 1]}”`, { words: at + 2, fresh: at + 1 });
  }
  beats[beats.length - 1].seconds += 1.5;
  // Standing still, the picture shows a word that looks back.
  beats.find((b) => b.frame!.looking !== null)!.still = true;
  return beats;
}

const KIB = 2 ** 10;

export function kv(s: State): View {
  const kept = s.kept === "yes";
  const beats = beatsOf(s.kept);
  const scene: SceneView = {
    ...base(), dusk: true, shot: "board", beats, board: { kind: "kv", words: WORDS, prompt: PROMPT },
    script: [{ name: "Prompt" }, ...Array.from({ length: ROUNDS }, (_, i) => ({ name: `“${WORDS[PROMPT + i]}”` }))],
  };
  return {
    scene,
    panel: {
      title: kept ? "The KV cache is the engine’s memory of the text" : "Without it, every word starts over",
      body: kept
        ? "In every layer, each word leaves a key and a value. The engine keeps them, so that no word is worked out twice."
        : "The same answer is still possible. But the engine has to work out all earlier words again, for every new one.",
      controls: [{
        kind: "choice", key: "kept", label: "KV cache",
        options: [{ value: "yes", label: "Kept" }, { value: "no", label: "Thrown away" }],
      }],
      stats: kept ? [
        { label: "Kept per token", value: String(kvRead(M, 1) / KIB), unit: "KiB", icon: "state" },
        { label: "After 8,192 tokens", value: (kvRead(M, 8192) / GIB).toFixed(1), unit: "GiB", icon: "text" },
      ] : [
        { label: "Cards made here", value: String(beats.at(-1)!.frame!.made), unit: "", icon: "state" },
        { label: "With a KV cache", value: String(beatsOf("yes").at(-1)!.frame!.made), unit: "", icon: "state" },
      ],
      finding: kept
        ? "The cache saves the work, not the reading: every new word reads all of it. So it matters which memory holds it."
        : "The longer the text, the more is repeated. This is why every engine keeps the cache.",
      facts: [{ icon: "everything", text: "Llama 3.1 8B" }, { icon: "text", text: "One word, one token" }],
    },
  };
}
