/** Flat drawings in place of the 3D model: the cards of the KV cache, and the race. */
import { isFlat, type Board, type Card, type KvFrame, type Runner, type Shares } from "../board";
import type { Moment, SceneView } from "../scene/stage";
import { h, svg } from "./dom";
import { icon } from "./icons";

const count = new Intl.NumberFormat("en-GB");

/** One layer in one memory, filled as far as it lies there. */
interface Brick { share: (s: Shares) => number; fill: HTMLElement }

export class BoardView {
  private scene: SceneView | null = null;
  private draw: (now: Moment) => void = () => {};

  private bricks: Brick[] | null = null;
  private readonly reading = h("p", { class: "rule-reading" });

  /** `open`: a click on a question or on its answer. */
  constructor(private readonly host: HTMLElement, private readonly open: (race: Card["race"]) => void) {}

  show(scene: SceneView) {
    const { board } = scene;
    this.host.hidden = !board;
    this.scene = scene;
    this.draw = () => {};
    if (!board) return;
    this.host.dataset.kind = board.kind;
    this.host.classList.toggle("over", !isFlat(board));
    // Only what can be clicked is for a screen reader too; the rest repeats the panel.
    this.host.toggleAttribute("aria-hidden", false);
    if (board.kind !== "cards") this.host.setAttribute("aria-hidden", "true");
    if (board.kind !== "rule") this.bricks = null;
    if (board.kind === "kv") this.draw = this.cards(board);
    if (board.kind === "text") this.draw = this.text(board);
    if (board.kind === "race") this.draw = this.race(board);
    if (board.kind === "cards") this.questions(board.cards);
    if (board.kind === "rule") this.rule(board);
  }

  tick(now: Moment) {
    this.draw(now);
  }

  /* ---- The three questions, and their answers ---- */

  private questions(cards: Card[]) {
    this.host.replaceChildren(h("ul", { class: "questions" }, ...cards.map((c, i) => h("li", {},
      h("button", { type: "button", onclick: () => this.open(c.race) },
        h("span", { class: "question-label" }, icon(c.icon), `${i + 1}. ${c.label}`),
        c.value ? h("strong", {}, c.value) : null,
        h("b", {}, c.text), c.detail ? h("span", {}, c.detail) : null,
        h("em", {}, c.value ? "See the race" : "See the answer", icon("next")))))));
  }

  /* ---- A text as it was written ---- */

  private text({ pieces, runs }: Extract<Board, { kind: "text" }>) {
    const panes = runs.map((run) => {
      const words = pieces.map((p) => h("span", {}, p));
      const count = h("b");
      const node = h("section", { class: `page page--${run.tone}` },
        h("p", { class: "page-head" }, h("b", {}, run.name), h("span", {}, `${run.tokensPerSecond.toFixed(1)} tokens/s`)),
        h("p", { class: "page-text" }, h("span", {}, ...words)), h("p", { class: "page-count" }, count, ` of ${pieces.length} tokens`));
      return { run, words, count, node, shown: -1 };
    });
    this.host.replaceChildren(h("div", { class: "pages" }, ...panes.map((p) => p.node)));
    const end = this.scene!.beats![0].seconds;
    return (now: Moment) => {
      const passed = now.stretch === 0 ? now.share * end : end;
      for (const pane of panes) {
        const n = pane.run.times.filter((t) => t <= passed + 1e-6).length;
        if (n === pane.shown) continue;
        pane.shown = n;
        pane.words.forEach((w, i) => { w.className = i < n ? (i === n - 1 ? "said last" : "said") : ""; });
        pane.count.textContent = String(n);
      }
    };
  }

  /* ---- The placement rule ---- */

  /** The bricks stay while the case changes, so that they can be seen to move. */
  private rule({ shares, reading }: Extract<Board, { kind: "rule" }>) {
    if (!this.bricks) {
      const bricks: Brick[] = [];
      const row = (name: string, part: keyof Shares, inHbm: boolean) => h("div", { class: `bricks bricks--${part}` }, h("span", {}, name),
        h("div", {}, ...shares[part].map((_, i) => {
          const fill = h("i");
          bricks.push({ fill, share: (s) => (inHbm ? s[part][i] : 1 - s[part][i]) });
          return h("div", { class: "brick" }, fill);
        })));
      const memory = (tone: "hbm" | "ddr", name: string, size: string) => h("section", { class: `memory tone-${tone}` },
        h("p", {}, icon(tone), h("b", {}, name), h("span", {}, size)), row("Weights", "weights", tone === "hbm"), row("KV cache", "kv", tone === "hbm"));
      this.host.replaceChildren(
        h("div", { class: "memories" }, memory("hbm", "HBM", "fast, 64 GiB per socket"), memory("ddr", "DDR5", "large, 512 GiB per socket")),
        this.reading, h("p", { class: "rule-key" }, "One column is one layer of the model"));
      this.bricks = bricks;
    }
    for (const b of this.bricks) b.fill.style.blockSize = `${b.share(shares) * 100}%`;
    this.reading.textContent = reading;
  }

  /* ---- KV cache ---- */

  private cards({ words, prompt }: Extract<Board, { kind: "kv" }>) {
    const columns = words.map((word, i) => h("li", {},
      h("span", { class: `word${i < prompt ? "" : " written"}` }, word),
      h("span", { class: "card" }, h("b", {}, "K"), h("b", {}, "V"))));
    // Under the cards, a line from each of them to the word that looks back.
    const centre = (i: number) => ((i + 0.5) / words.length) * 1000;
    const lines = svg("svg", { viewBox: "0 0 1000 150", preserveAspectRatio: "none" });
    const read = h("b");
    const made = h("b");
    this.host.replaceChildren(
      h("div", { class: "kv" }, h("ol", { style: `--n: ${words.length}` }, ...columns), lines),
      h("dl", { class: "tally" },
        h("div", {}, h("dt", {}, "Cards read for this word"), h("dd", {}, read)),
        h("div", {}, h("dt", {}, "Cards worked out so far"), h("dd", {}, made))),
    );
    let shown: KvFrame | null = null;
    return (now: Moment) => {
      const frame = this.scene!.beats![now.stretch].frame!;
      if (frame === shown) return;
      shown = frame;
      const { looking, making } = frame;
      columns.forEach((li, i) => {
        li.classList.toggle("there", i < frame.words);
        li.classList.toggle("stored", i < frame.cards);
        li.classList.toggle("making", making !== null && i >= making[0] && i < making[1]);
        li.classList.toggle("fresh", i === frame.fresh);
        li.classList.toggle("looking", i === looking);
        li.classList.toggle("read", looking !== null && i < frame.cards);
      });
      lines.replaceChildren(...(looking === null ? [] : Array.from({ length: looking }, (_, i) => {
        const [a, b] = [centre(i), centre(looking)];
        const depth = 30 + ((b - a) / 1000) * 170;
        return svg("path", { d: `M${a} 4 C${a} ${depth} ${b} ${depth} ${b} 4`, "vector-effect": "non-scaling-stroke" });
      })));
      read.textContent = looking === null ? "–" : String(frame.cards);
      made.textContent = String(frame.made);
    };
  }

  /* ---- The race ---- */

  private race({ runners, tokens, haste, verb }: Extract<Board, { kind: "race" }>) {
    const clock = h("b");
    const lane = (r: Runner) => {
      const fill = h("i", { class: `fill fill--${r.tone}` });
      const done = h("span", { class: "so-far" });
      const row = h("li", {}, h("div", { class: "who" }, h("b", {}, r.name), h("span", {}, r.detail)),
        h("div", { class: "lane" }, fill), h("div", { class: "result-of" }, h("b", {}, r.result), done));
      return { row, fill, done, r };
    };
    const lanes = runners.map(lane);
    this.host.replaceChildren(
      h("div", { class: "race-head" },
        h("p", {}, h("b", {}, `${verb} ${count.format(tokens)} tokens`),
          h("span", {}, haste === 1 ? "Shown in real time" : `Shown ${haste} times as fast as it is`)),
        h("p", { class: "clock" }, clock, h("span", {}, "seconds"))),
      h("ol", { class: "race" }, ...lanes.map((l) => l.row)),
    );
    const slowest = Math.max(...runners.map((r) => r.seconds));
    return (now: Moment) => {
      const passed = now.stretch === 0 ? now.share * slowest : slowest;
      clock.textContent = passed.toFixed(1);
      for (const { row, fill, done, r } of lanes) {
        const share = Math.min(1, passed / r.seconds);
        fill.style.clipPath = `inset(0 ${(1 - share) * 100}% 0 0)`;
        const text = share < 1 ? `${count.format(Math.floor(share * tokens))} tokens` : `done in ${r.seconds.toFixed(r.seconds < 10 ? 2 : 1)} s`;
        if (done.textContent !== text) done.textContent = text;
        row.classList.toggle("won", share === 1 && r.first);
        row.classList.toggle("done", share === 1);
      }
    };
  }
}
