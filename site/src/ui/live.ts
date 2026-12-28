/** The card on the picture: what is being read, counted while it moves. */
import { MEMORY, kindOf, moved, ratesOf } from "../live";
import type { Moment, SceneView } from "../scene/stage";
import type { Tier } from "../scene/routes";
import { h } from "./dom";

interface Row { row: HTMLElement; count: HTMLElement; fill: HTMLElement | null }

export class Live {
  private readonly title = h("b", { class: "live-title" });
  private readonly rows = h("div", { class: "live-rows" });
  private readonly scale = h("p", { class: "live-scale" });
  private scene: SceneView | null = null;
  private lines: Row[] = [];

  constructor(private readonly host: HTMLElement) {
    host.append(this.title, this.rows, this.scale);
  }

  show(scene: SceneView, pace: string) {
    this.scene = scene;
    const kind = kindOf(scene);
    // A script has its own line of text above the picture.
    this.host.hidden = kind === "none" || kind === "beats";
    this.host.dataset.kind = kind;
    if (kind === "flows") {
      this.title.textContent = "Read while you watch";
      this.lines = ratesOf(scene).map((r) => this.line(r.tier, MEMORY[r.tier], `${Math.round(r.gbs)} GB/s`));
      this.scale.textContent = "One dot per second is 5 GB/s";
    } else if (kind === "reads") {
      this.title.textContent = "One read each, started together";
      this.lines = scene.reads.map((r) => this.line(r.device.tier, r.name, null));
      this.scale.textContent = "One second is 100 ns";
    } else if (kind === "pass") {
      this.lines = [this.line(null, "", null), ...["Weights", "KV cache"].map((name) => this.line("hbm", name, ""))];
      this.lines[2].row.classList.add("is-kv");
      this.scale.textContent = pace;
    }
    this.rows.replaceChildren(...this.lines.map((l) => l.row));
    this.tick({ seconds: 0, ns: 0, layer: 0, stretch: 0, share: 0 });
  }

  /** `rate` null: the line has a bar that fills instead. */
  private line(tier: Tier | null, name: string, rate: string | null): Row {
    const count = h("b", { class: "live-count" });
    const fill = rate === null ? h("i", {}) : null;
    const row = h("div", { class: `live-row${tier ? ` tone-${tier}` : ""}` },
      tier ? h("i", { class: "key" }) : null, name ? h("span", {}, name) : null, rate ? h("small", {}, rate) : null, count,
      fill ? h("span", { class: "live-bar" }, fill) : null);
    return { row, count, fill };
  }

  tick(now: Moment) {
    const { scene } = this;
    if (!scene) return;
    const kind = kindOf(scene);
    if (kind === "flows") {
      ratesOf(scene).forEach((r, i) => { this.lines[i].count.textContent = moved(r.gbs, now.seconds); });
    } else if (kind === "reads") {
      scene.reads.forEach((r, i) => {
        const { count, fill, row } = this.lines[i];
        const at = Math.min(now.ns, r.ns);
        count.textContent = `${Math.round(at)} ns`;
        fill!.style.scale = `${at / r.ns} 1`;
        row.classList.toggle("done", at === r.ns);
      });
    } else if (kind === "pass") {
      const { layers, weights, state } = scene.deck!;
      const layer = Math.min(layers - 1, Math.floor(now.layer ?? 0));
      const [bar, ...holders] = this.lines;
      this.title.textContent = "At work now";
      bar.count.textContent = `Layer ${layer + 1} of ${layers}`;
      bar.fill!.style.scale = `${(now.layer ?? 0) / layers} 1`;
      [weights(layer), state(layer)].forEach((share, i) => {
        const { row, count } = holders[i];
        const names = share === null ? "nowhere" : share === 0 ? MEMORY.hbm : share === 1 ? MEMORY.ddr : `${MEMORY.hbm} and ${MEMORY.ddr}`;
        const way = i && scene.pass!.fills ? "to " : "from ";
        if (count.textContent !== way + names) count.replaceChildren(h("small", {}, way), names);
        for (const line of i ? [row] : [row, bar.row]) {
          line.classList.toggle("tone-hbm", share !== 1);
          line.classList.toggle("tone-ddr", share === 1);
        }
      });
    }
  }
}
