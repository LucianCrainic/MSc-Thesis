/** The text side.  Controls keep their DOM nodes while their options stay the same, so focus survives. */
import type { State } from "../state";
import type { Control, PanelView, Stat } from "../view";
import { capacityBars, chartTable, dataTable, lineChart } from "./chart";
import { h } from "./dom";
import { icon } from "./icons";
import { splitFigure } from "./split";

type Change = (key: keyof State, value: string | number) => void;
interface Mounted { shape: string; node: HTMLElement; sync: (control: Control, state: State) => void }

export class Panel {
  private readonly title = h("h2", { tabindex: "-1" });
  private readonly body = h("p", { class: "body" });
  private readonly controls = h("div", { class: "controls" });
  private readonly result = h("div", { class: "result", "aria-live": "polite" });
  private readonly evidence = h("div", { class: "evidence" });
  private readonly facts = h("ul", { class: "facts", "aria-label": "Conditions" });
  private readonly details = h("details", {}, h("summary", {}, icon("info"), "Method and sources"));
  private readonly sources = h("div");
  private mounted: Mounted[] = [];

  constructor(host: HTMLElement, private readonly change: Change) {
    this.details.append(this.sources);
    host.append(this.title, this.body, this.controls, this.result, this.facts, this.evidence, this.details);
  }

  focus() {
    this.title.focus({ preventScroll: true });
  }

  show(view: PanelView, state: State) {
    this.title.textContent = view.title;
    this.body.textContent = view.body;

    const shapes = view.controls.map((c, i) => `${i}${shapeOf(c)}`);
    const kept = new Map(this.mounted.map((m) => [m.shape, m]));
    this.mounted = view.controls.map((c, i) => kept.get(shapes[i]) ?? this.mount(c, shapes[i]));
    const nodes = this.mounted.map((m) => m.node);
    if (nodes.length !== this.controls.children.length || nodes.some((n, i) => n !== this.controls.children[i])) {
      const active = document.activeElement as HTMLElement | null;
      this.controls.replaceChildren(...nodes);
      if (active && this.controls.contains(active)) active.focus({ preventScroll: true });
    }
    this.mounted.forEach((m, i) => m.sync(view.controls[i], state));

    this.result.replaceChildren(
      ...(view.stats.length ? [h("dl", { class: "stats" }, ...view.stats.map((s) => h("div", {},
        h("dt", { class: s.tone ? `tone-${s.tone}` : undefined }, statIcon(s), s.label, s.placeholder ? h("em", {}, "placeholder") : null),
        h("dd", { class: s.placeholder ? "placeholder" : undefined }, s.value, s.unit ? h("small", {}, s.unit) : null))))] : []),
      ...(view.capacity ? [capacityBars(view.capacity)] : []),
      h("p", { class: "finding" }, icon("finding"), h("span", {}, view.finding)),
    );
    this.evidence.replaceChildren(
      ...(view.split ? [splitFigure(view.split)] : []),
      ...(view.chart ? [lineChart(view.chart)] : []),
      ...(view.table ? [dataTable(view.table.head, view.table.rows)] : []),
    );
    this.facts.replaceChildren(
      ...(view.placeholder ? [h("li", { class: "placeholder" }, icon("placeholder"), "Includes placeholder speeds")] : []),
      ...view.facts.map((f) => h("li", { class: f.warn ? "warn" : undefined }, icon(f.icon), f.text)),
    );
    this.sources.replaceChildren(
      ...[view.placeholder, view.note].filter(Boolean).map((text) => h("p", {}, text)),
      ...(view.reference ? [dataTable(view.reference.head, view.reference.rows)] : []),
      ...(view.chart ? [chartTable(view.chart)] : []),
      h("ul", {}, ...view.sources.map((s) => h("li", {}, s))),
    );
  }

  private mount(control: Control, shape: string): Mounted {
    if (control.kind === "slider") return { shape, ...this.slider(control) };
    return { shape, ...this.radios(control) };
  }

  private slider(first: Extract<Control, { kind: "slider" }>) {
    const { key, stops } = first;
    const output = h("output");
    const input = h("input", {
      type: "range", min: 0, max: stops.length - 1, step: 1, "aria-label": first.label,
      oninput: () => this.change(key, stops[Number(input.value)]),
    });
    const node = h("div", { class: "control" },
      h("div", { class: "control-head" }, h("span", {}, first.label), output), input,
      first.ends ? h("div", { class: "ends" }, h("span", {}, first.ends[0]), h("span", {}, first.ends[1])) : null);
    return {
      node,
      sync: (c: Control, state: State) => {
        const at = stops.indexOf(state[key] as number);
        input.value = String(at);
        input.style.setProperty("--fill", `${(at / (stops.length - 1)) * 100}%`);
        const { text } = c as typeof first;
        input.setAttribute("aria-valuetext", text);
        output.textContent = text;
      },
    };
  }

  /** Both the segmented choice and the bar list are radio groups. */
  private radios(first: Extract<Control, { kind: "choice" | "bars" | "steps" }>) {
    const name = `${first.key}-${first.kind}`;
    const rows = first.options.map((option, i) => {
      const input = h("input", {
        type: "radio", name, value: option.value, onchange: () => this.change(first.key, option.value),
      });
      const bar = h("i", { class: "bar" });
      const value = h("b");
      const label = h("label", {}, input, "icon" in option && option.icon ? icon(option.icon) : null,
        first.kind === "steps" ? h("i", { class: "step" }, String(i + 1)) : null, h("span", {}, option.label),
        "where" in option ? h("small", {}, option.where) : null,
        ...(first.kind === "bars" ? [h("span", { class: "track" }, bar), value] : []));
      return { input, bar, value, label };
    });
    const legend = h("span", { class: "legend", id: `${name}-legend` });
    const node = h("div", {
      class: `${first.kind} of-${first.options.length}`, role: "radiogroup", "aria-labelledby": legend.id,
    }, legend, h("div", { class: "options" }, ...rows.map((r) => r.label)));
    return {
      node,
      sync: (c: Control, state: State) => {
        const control = c as typeof first;
        rows.forEach((r, i) => { r.input.checked = control.options[i].value === state[control.key]; });
        legend.replaceChildren(control.label, ...(control.kind === "bars" ? [h("small", {}, control.unit)] : []));
        if (control.kind !== "bars") return;
        const most = Math.max(1e-9, ...control.options.map((o) => o.amount));
        rows.forEach((r, i) => {
          const o = control.options[i];
          r.bar.className = `bar tone-${o.tone}${o.placeholder ? " placeholder" : ""}`;
          r.bar.style.setProperty("--share", String(o.amount / most));
          r.value.textContent = o.text;
        });
      },
    };
  }
}

const statIcon = (s: Stat) => {
  const name = s.icon ?? s.tone;
  return name ? icon(name) : null;
};

const shapeOf = (c: Control) =>
  `${c.kind}:${c.key}:${c.kind === "slider" ? c.stops.length : c.options.map((o) => o.value).join()}`;
