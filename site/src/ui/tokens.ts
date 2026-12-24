/**
 * The text above the engine, one chip for each token.  While the engine reads, all
 * tokens of the prompt fill up together; while it writes, only the next one does,
 * and it joins the text when the last layer is done.
 */
import type { Pass } from "../scene/stage";
import { h } from "./dom";

// A word stands for a token; a real tokenizer also cuts words into pieces.
export const PROMPT = "What does it cost to write one word ?".split(" ");
export const ANSWER = "One full walk through all the weights , plus a look back at everything said so far .".split(" ");
/** Starts mid-sentence, so that there is something to read before the first pass ends. */
const START = 4;
/** Passes that the finished answer stays in view. */
const REST = 2;
const BATCH = 1024;
const count = new Intl.NumberFormat("en-GB");

export class Tokens {
  private readonly prompt = h("div", { class: "chips" });
  private readonly answer = h("div", { class: "chips" });
  private readonly number = h("b");
  private readonly caption = h("span");
  private shown = START;
  private pass: Pass | null = null;

  constructor(private readonly host: HTMLElement) {
    host.append(
      h("b", {}, "Prompt"), h("div", { class: "track-line" }, this.prompt),
      h("div", { class: "token-count" }, this.number, this.caption),
      h("b", {}, "Answer"), h("div", { class: "track-line" }, this.answer),
    );
  }

  show(pass: Pass | undefined) {
    if (this.pass?.fills !== pass?.fills) this.shown = START;
    this.pass = pass ?? null;
    this.host.hidden = !pass;
    this.draw(false);
  }

  /** A pass over all layers is complete. */
  next() {
    this.shown = this.shown >= ANSWER.length + REST ? 0 : this.shown + 1;
    this.draw(this.shown <= ANSWER.length);
  }

  tick(layer: number | null) {
    const layers = this.pass?.stretches.at(-1)?.to;
    if (layers) this.host.style.setProperty("--done", String((layer ?? 0) / layers));
  }

  private draw(fresh: boolean) {
    const { pass } = this;
    if (!pass) return;
    const reading = Boolean(pass.fills);
    this.host.dataset.phase = reading ? "prompt" : "answer";
    this.tick(0);
    const before = (reading ? BATCH : pass.context) - PROMPT.length;
    const chip = (text: string, kind = "") => h("span", { class: `chip ${kind}` }, text);
    this.prompt.replaceChildren(
      chip(`${count.format(before)} ${reading ? "more" : "earlier"}`, reading ? "more now" : "more"),
      ...PROMPT.map((word) => chip(word, reading ? "now" : "")),
    );
    if (reading) {
      this.answer.replaceChildren(h("i", {}, "starts when the whole prompt is read"));
      this.number.textContent = count.format(BATCH);
      this.caption.textContent = "tokens at once";
      return;
    }
    const written = ANSWER.slice(0, this.shown);
    this.answer.replaceChildren(
      ...written.map((word, i) => chip(word, i === written.length - 1 && fresh ? "said fresh" : "said")),
      ...(this.shown < ANSWER.length ? [chip("", "now next")] : []),
    );
    this.number.textContent = count.format(pass.context + written.length);
    this.caption.textContent = "tokens so far";
  }
}
