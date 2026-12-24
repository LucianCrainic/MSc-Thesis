import "@fontsource-variable/ibm-plex-sans/wght.css";
import "./styles.css";
import { Stage } from "./scene/stage";
import type { Hit, PartId as Piece } from "./scene/socket";
import { targetOf } from "./chapters/hardware";
import { CHAPTERS, OPENING, PARTS, chapterOf, initial, settle, type ChapterId, type State } from "./state";
import { Panel } from "./ui/panel";
import { theme, watchTheme } from "./theme";
import { h } from "./ui/dom";
import { icon, type IconName } from "./ui/icons";
import { describe } from "./views";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

const first = fromHash() ?? initial.chapter;
let state: State = settle({ ...initial, ...OPENING[first], chapter: first });
let stage: Stage | null = null;

const panel = new Panel($("panel-content"), (key, value) => update({ [key]: value }));
const tabs = CHAPTERS.map((c) => h("a", { href: `#${c.id}` }, icon(c.icon), c.name));
$("chapters").append(...tabs);
const parts = PARTS.map((p, i) => h("a", { href: `#${CHAPTERS.find((c) => c.part === p.id)!.id}` },
  icon(p.icon), h("small", {}, `Part ${i + 1}`), p.name));
$("parts").append(...parts);
$("previous").prepend(icon("back"));
$("next").append(icon("next"));
$("github").append(icon("github"));
$("reset").append(icon("reset"));

/** A button that shows only an icon still has a name, for screen readers and on hover. */
function face(button: HTMLElement, name: IconName, label: string) {
  button.replaceChildren(icon(name));
  button.setAttribute("aria-label", label);
  button.title = label;
}

const switchTheme = watchTheme((now) => {
  face($("theme"), now === "dark" ? "sun" : "moon", now === "dark" ? "Switch to light mode" : "Switch to dark mode");
  const paper = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
  document.querySelector('meta[name="theme-color"]')!.setAttribute("content", paper);
  stage?.setTheme(now);
});
$("theme").addEventListener("click", switchTheme);

function fromHash(): ChapterId | null {
  return CHAPTERS.find((c) => c.id === location.hash.slice(1))?.id ?? null;
}

function update(change: Partial<State>) {
  state = settle({ ...state, ...change });
  render();
}

function render() {
  const view = describe(state);
  stage?.show(view.scene);
  panel.show(view.panel, state);

  const { part } = chapterOf(state.chapter);
  const at = CHAPTERS.findIndex((c) => c.id === state.chapter);
  tabs.forEach((tab, i) => {
    tab.hidden = CHAPTERS[i].part !== part;
    if (i === at) tab.setAttribute("aria-current", "step");
    else tab.removeAttribute("aria-current");
  });
  parts.forEach((link, i) => {
    if (PARTS[i].id === part) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
  document.body.dataset.part = part;
  const link = (id: string, i: number, hint: string) => {
    const a = $<HTMLAnchorElement>(id);
    const chapter = CHAPTERS[i];
    a.hidden = !chapter;
    if (chapter) {
      a.href = `#${chapter.id}`;
      const crosses = chapter.part !== part;
      a.querySelector("small")!.textContent = crosses ? `${hint}: part ${PARTS.findIndex((p) => p.id === chapter.part) + 1}` : hint;
      a.querySelector("b")!.textContent = crosses ? PARTS.find((p) => p.id === chapter.part)!.name : chapter.name;
    }
  };
  link("previous", at - 1, "Back");
  link("next", at + 1, "Next");
  const { reads, flows, pass } = view.scene;
  $("legend").dataset.kind = pass ? "pass" : reads.length ? "reads" : flows.length ? "flows" : "none";
  const scale = `one second is ${pass?.msPerSecond} ms`;
  $("pace").textContent = !pass?.msPerSecond ? "Motion is an illustration"
    : view.panel.placeholder ? `Placeholder speed, ${scale}` : `Drawn slowly: ${scale}`;
  answer.show(Boolean(pass), pass?.msPerSecond === null);
}

/** The text that the model writes: one word appears for every pass over its layers. */
const answer = {
  words: "Every word you see here cost one full walk through the weights of the model.".split(" "),
  /** Starts mid-sentence, so that there is something to read before the first pass ends. */
  shown: 5,
  on: false,
  prompt: false,
  show(on: boolean, prompt: boolean) {
    if (on !== this.on || prompt !== this.prompt) this.shown = 5;
    this.on = on;
    this.prompt = prompt;
    this.draw();
  },
  next() {
    this.shown = this.shown >= this.words.length + 3 ? 0 : this.shown + 1;
    this.draw();
  },
  draw() {
    $("answer").hidden = !this.on;
    $("answer").dataset.kind = this.prompt ? "prompt" : "answer";
    $("answer").replaceChildren(...(this.prompt
      ? [h("span", {}, "What does it cost to write a single word?")]
      : [this.words.slice(0, this.shown).join(" "), h("i", {})]));
  },
};

function showTab() {
  tabs[CHAPTERS.findIndex((c) => c.id === state.chapter)].scrollIntoView({ block: "nearest", inline: "center" });
}

addEventListener("hashchange", () => {
  const chapter = fromHash();
  if (!chapter || chapter === state.chapter) return;
  update({ metric: "bandwidth", ...OPENING[chapter], chapter });
  $("panel").scrollTop = 0;
  showTab();
  panel.focus();
});

const NAMES: Record<Piece, [string, string]> = {
  cores: ["Cores", "14 on each tile"],
  tiles: ["Compute tile", "14 cores, one HBM stack, two DDR5 channels"],
  hbm: ["HBM stack", "16 GiB, inside the package"],
  ddr: ["DDR5 module", "one per channel, on the board"],
  bridges: ["Bridge", "joins two dies inside the package"],
};

function hover(hit: Hit | null, x: number, y: number) {
  const tip = $("tip");
  tip.hidden = !hit;
  if (!hit) return;
  const [name, detail] = NAMES[hit.part];
  const where = hit.part === "bridges" ? "" : `, tile ${hit.tile}`;
  tip.replaceChildren(h("b", {}, `${name}${where}`), h("span", {}, detail));
  tip.style.translate = `${x + 14}px ${y + 14}px`;
}

function pick(hit: Hit) {
  if (state.chapter === "processor") update({ part: state.part === hit.part ? "all" : hit.part });
  if (state.chapter === "distance" && hit.part === "hbm") update({ target: targetOf(hit.socket, hit.tile) });
}

async function start() {
  render();
  await document.fonts.load("300 40px 'IBM Plex Sans Variable'").catch(() => undefined);
  try {
    stage = new Stage($("stage"), calm, theme());
  } catch {
    $("stage").classList.add("unavailable");
    $("stage-error").hidden = false;
    return;
  }
  stage.onHover = hover;
  stage.onPick = pick;
  stage.onToken = () => answer.next();

  const toggle = $<HTMLButtonElement>("play");
  const setPlaying = (on: boolean) => {
    stage!.play(on);
    toggle.dataset.on = String(on);
    face(toggle, on ? "pause" : "play", on ? "Pause motion" : "Play motion");
  };
  toggle.addEventListener("click", () => setPlaying(toggle.dataset.on !== "true"));
  $("reset").addEventListener("click", () => stage!.fly());
  setPlaying(!calm);
  render();
  showTab();
}

void start();
