/** Where a scripted scene is, what happens there, and whether the sockets are talking. */
import type { SceneView, ScriptPart } from "../scene/stage";
import { h } from "./dom";
import { icon } from "./icons";

export class Timeline {
  private readonly list = h("ol");
  private readonly caption = h("p");
  private readonly state = h("b");
  private readonly links = h("div", { class: "links-state" }, icon("twoSockets"), this.state);
  private parts: HTMLElement[] = [];
  private drawn: readonly ScriptPart[] | undefined;
  private scene: SceneView | null = null;
  private at = -1;

  /** `jump`: a click on a part of the script. */
  constructor(private readonly host: HTMLElement, private readonly jump: (part: number) => void) {
    host.append(this.list, this.caption, this.links);
  }

  show(scene: SceneView) {
    const { script, beats } = scene;
    this.host.hidden = !script || !beats;
    this.host.dataset.sockets = String(scene.sockets);
    this.scene = scene;
    this.at = -1;
    if (!script || !beats) return;
    if (script !== this.drawn) {
      this.drawn = script;
      this.parts = script.map((p, i) => h("li", { class: p.skipped ? "skipped" : undefined, onclick: () => this.jump(i) },
        h("span", {}, p.name), p.meets ? icon("twoSockets") : null));
      this.list.replaceChildren(...this.parts);
    }
    this.parts.forEach((li, i) => li.classList.toggle("here", beats.some((b) => b.part === i)));
    this.links.hidden = !script.some((p) => p.meets);
  }

  tick(index: number) {
    const beat = this.scene?.beats?.[index];
    if (!beat || index === this.at) return;
    this.at = index;
    this.parts.forEach((li, i) => li.classList.toggle("now", i === beat.part));
    this.caption.textContent = beat.caption;
    this.state.textContent = beat.upi ? "UPI in use" : "UPI quiet";
    this.links.classList.toggle("on", beat.upi);
  }
}
