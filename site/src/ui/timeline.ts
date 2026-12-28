/** Where in a layer a scripted scene is, what happens there, and whether the sockets are talking. */
import { PARTS_OF_LAYER } from "../chapters/rank";
import type { SceneView } from "../scene/stage";
import { h } from "./dom";
import { icon } from "./icons";

export class Timeline {
  private readonly parts = PARTS_OF_LAYER.map((p) => h("li", {}, h("span", {}, p.name), p.meets ? icon("twoSockets") : null));
  private readonly caption = h("p");
  private readonly state = h("b");
  private readonly links = h("div", { class: "links-state" }, icon("twoSockets"), this.state);
  private scene: SceneView | null = null;
  private at = -1;

  constructor(private readonly host: HTMLElement) {
    host.append(h("ol", {}, ...this.parts), this.caption, this.links);
  }

  show(scene: SceneView) {
    this.host.hidden = !scene.beats;
    this.host.dataset.sockets = String(scene.sockets);
    this.scene = scene;
    this.at = -1;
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
