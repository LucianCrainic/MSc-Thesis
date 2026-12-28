/** The words a visitor may not know.  The first use of each in a text can be clicked, and its meaning appears below. */
import { h } from "./dom";

const WORDS: [pattern: string, meaning: string][] = [
  ["KV cache", "What the engine remembers of the text so far: a key and a value for every token, in every layer."],
  ["HBM", "High-bandwidth memory: stacks of memory dies inside the processor package. Fast, but only 64 GiB per socket."],
  ["DDR5", "Ordinary main memory, in modules on the board. Slower than HBM, but 512 GiB per socket."],
  ["Quadrant", "A firmware setting: the whole socket is one domain."],
  ["SNC4", "A firmware setting: each socket is split into four domains, one per tile."],
  ["UPI", "The links that join the two processors of a node."],
  ["Flat mode", "HBM and DDR5 are two separate memories, and software chooses between them."],
  ["Cache mode", "The hardware uses HBM as a cache in front of DDR5. Software sees only DDR5."],
  ["tokens?", "A word or a piece of a word. A model reads and writes text token by token."],
  ["[Ww]eights", "The numbers that a model has learned. To write one token, the engine reads all of them."],
  ["weight matrix", "A large table of learned numbers. Each layer of the model has several."],
  ["[Rr]anks?", "A team of cores that keeps its own part of the model in its own memory."],
  ["domains?", "A group of cores together with the memory closest to them."],
  ["tiles?", "One of the four compute dies of the processor, with 14 cores each."],
  ["sockets?", "One processor with its own HBM and DDR5. A node has two."],
  ["layers?", "One stage of the model. A token passes through all of them: 32 in the 8B model, 80 in the 70B."],
  ["prompt", "The text that the model is given before it starts to write."],
];
const ANY = new RegExp(`\\b(${WORDS.map(([p]) => p).join("|")})\\b`, "g");
/** More marked words than this would make a short text look like a form. */
const MOST = 3;

export const meaningOf = (word: string) => WORDS.find(([p]) => new RegExp(`^(?:${p})$`).test(word))?.[1];

/** A text cut at the words that can be explained. */
export function cut(text: string): { text: string; meaning?: string }[] {
  const parts: { text: string; meaning?: string }[] = [];
  const seen = new Set<string>();
  let at = 0;
  for (const m of text.matchAll(ANY)) {
    const meaning = meaningOf(m[0])!;
    if (seen.has(meaning) || seen.size === MOST) continue;
    seen.add(meaning);
    parts.push({ text: text.slice(at, m.index) }, { text: m[0], meaning });
    at = m.index + m[0].length;
  }
  return [...parts, { text: text.slice(at) }].filter((p) => p.text);
}

/** The body of the panel and the line below it that explains the chosen word. */
export class Explained {
  readonly text = h("p", { class: "body" });
  readonly meaning = h("p", { class: "meaning", role: "status", hidden: true });
  private shown = "";

  show(text: string) {
    if (text === this.shown) return;
    this.shown = text;
    this.meaning.hidden = true;
    const buttons: HTMLButtonElement[] = [];
    this.text.replaceChildren(...cut(text).map((p) => {
      if (!p.meaning) return p.text;
      const button = h("button", { type: "button", class: "term", "aria-expanded": "false", onclick: () => {
        const open = button.getAttribute("aria-expanded") !== "true";
        buttons.forEach((b) => b.setAttribute("aria-expanded", String(open && b === button)));
        this.meaning.hidden = !open;
        this.meaning.textContent = p.meaning!;
      } }, p.text);
      buttons.push(button);
      return button;
    }));
  }
}
