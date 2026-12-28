/** Flat drawings in place of the 3D model: the cards of the KV cache, and the race. */
import type { Board, KvFrame, Runner } from "../board";
import type { Moment, SceneView } from "../scene/stage";
import { h, svg } from "./dom";

const count = new Intl.NumberFormat("en-GB");

export class BoardView {
  private scene: SceneView | null = null;
  private draw: (now: Moment) => void = () => {};

  constructor(private readonly host: HTMLElement) {}

  show(scene: SceneView) {
    const { board } = scene;
    this.host.hidden = !board;
    this.scene = scene;
    this.draw = () => {};
    if (!board) return;
    this.host.dataset.kind = board.kind;
    this.draw = board.kind === "kv" ? this.cards(board) : this.race(board);
  }

  tick(now: Moment) {
    this.draw(now);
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
