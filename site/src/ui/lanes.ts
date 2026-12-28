/** Above the engine when both memories are in use: when each of them is read, over one token. */
import { MEMORY } from "../live";
import type { Tier } from "../scene/routes";
import type { LanesView, Moment, Pass, SceneView } from "../scene/stage";
import { h, svg } from "./dom";

const TIERS: Tier[] = ["hbm", "ddr"];
/** A memory that is read less than this share of the time counts as waiting. */
const BUSY = 0.5;

/** The memories that wait during a stretch of layers, going by the time that each one is read in it. */
export function waiting(lanes: LanesView, from: number, to: number): Tier[] {
  return TIERS.filter((tier) => {
    const read = lanes.spans[tier].reduce((sum, [a, b]) => sum + Math.max(0, Math.min(b, to) - Math.max(a, from)), 0);
    return read < BUSY * (to - from);
  });
}

export class Lanes {
  private readonly rows = TIERS.map((tier) => ({ tier, label: h("b", {}, MEMORY[tier]), chart: svg("svg", { viewBox: "0 0 1000 10", preserveAspectRatio: "none" }) }));
  private readonly head = h("i", { class: "playhead" });
  private readonly state = h("b", { class: "lanes-state" });
  private readonly over = h("span", { class: "saved" }, "done earlier");
  private stretches: { from: number; to: number; text: string }[] = [];
  private pass: Pass | undefined;

  constructor(private readonly host: HTMLElement) {
    host.append(
      h("div", { class: "lanes-names" }, ...this.rows.map((r) => h("div", { class: `tone-${r.tier}` }, r.label))),
      h("div", { class: "lanes-time" }, ...this.rows.map((r) => h("div", { class: `lane-of tone-${r.tier}` }, r.chart)), this.over, this.head),
      h("div", { class: "lanes-now" }, this.state, h("span", {}, "during one token")),
    );
  }

  show({ lanes, pass }: SceneView) {
    this.host.hidden = !lanes;
    if (!lanes || !pass) return;
    this.pass = pass;
    for (const { tier, chart } of this.rows) {
      chart.replaceChildren(...lanes.spans[tier].map(([a, b]) => svg("rect", { x: a * 1000, y: 0, width: (b - a) * 1000, height: 10 })));
    }
    this.over.hidden = lanes.end > 0.99;
    this.over.style.insetInlineStart = `${lanes.end * 100}%`;
    const all = pass.stretches.reduce((t, x) => t + x.seconds, 0);
    let at = 0;
    this.stretches = pass.stretches.map((x) => {
      const from = at;
      at += (x.seconds / all) * lanes.end;
      const idle = waiting(lanes, from, at);
      return { from, to: at, text: idle.length === 1 ? `${MEMORY[idle[0]]} waits` : "Both at work" };
    });
  }

  tick(now: Moment) {
    const stretch = this.pass && this.stretches[now.stretch];
    if (this.host.hidden || !stretch) return;
    this.head.style.insetInlineStart = `${(stretch.from + now.share * (stretch.to - stretch.from)) * 100}%`;
    if (this.state.textContent !== stretch.text) this.state.textContent = stretch.text;
    this.host.classList.toggle("both", stretch.text.startsWith("Both"));
  }
}
