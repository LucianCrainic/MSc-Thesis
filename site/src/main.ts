import "@fontsource-variable/ibm-plex-sans/wght.css";
import "./styles.css";
import { Stage, type Moment, type SceneView } from "./scene/stage";
import type { Hit } from "./scene/socket";
import { choose, clicked, zoomIn } from "./chapters/processor";
import { targetOf } from "./chapters/hardware";
import { CHAPTERS, OPENING, PARTS, chapterOf, initial, settle, type ChapterId, type State } from "./state";
import { LINKS } from "./links";
import { doing, kindOf } from "./live";
import { BoardView } from "./ui/board";
import { Lanes } from "./ui/lanes";
import { Live } from "./ui/live";
import { Panel } from "./ui/panel";
import { Timeline } from "./ui/timeline";
import { Tokens } from "./ui/tokens";
import { theme, watchTheme } from "./theme";
import { h } from "./ui/dom";
import { icon, type IconName } from "./ui/icons";
import { describe } from "./views";
import type { Trail } from "./view";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

const first = fromHash() ?? initial.chapter;
let state: State = settle({ ...initial, ...OPENING[first], chapter: first });
let stage: Stage | null = null;
let scene: SceneView;

const panel = new Panel($("panel-content"), (key, value) =>
  update(key === "zoom" && value === "one" ? zoomIn(state) : choose(key, value)));
const live = new Live($("live"));
const tokens = new Tokens($("tokens"));
const timeline = new Timeline($("timeline"), (part) => stage?.jump(part));
const lanes = new Lanes($("lanes"));
const board = new BoardView($("board"));
const tick = (now: Moment) => {
  live.tick(now);
  tokens.tick(now.layer);
  timeline.tick(now.stretch);
  lanes.tick(now);
  board.tick(now);
};
const tabs = CHAPTERS.map((c) => h("a", { href: `#${c.id}` }, icon(c.icon), c.name));
$("chapters").append(...tabs);
const parts = PARTS.map((p, i) => h("a", { href: `#${CHAPTERS.find((c) => c.part === p.id)!.id}` },
  icon(p.icon), h("small", {}, `Part ${i + 1}`), p.name));
$("parts").append(...parts);
$("previous").prepend(icon("back"));
$("next").append(icon("next"));
$("links").append(icon("github"), ...LINKS.map((l) => h("a", { href: l.href, title: l.what }, l.name)));
// Where the bar has no room for the links, a button opens the same ones.
$("more").append(icon("github"));
$("menu").append(...LINKS.map((l) => h("a", { href: l.href }, icon(l.icon), h("b", {}, l.name), h("span", {}, l.what))));
$("follow").prepend(icon("follow"));
$("reset").append(icon("reset"));
$("step-back").append(icon("stepBack"));
$("step-on").append(icon("stepForward"));

/** A button that shows only an icon still has a name, for screen readers and on hover. */
function face(button: HTMLElement, name: IconName, label: string) {
  button.replaceChildren(icon(name));
  button.setAttribute("aria-label", label);
  button.title = label;
}

const switchTheme = watchTheme((now) => {
  face($("theme"), now === "dark" ? "sun" : "moon", now === "dark" ? "Switch to light mode" : "Switch to dark mode");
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
  showTrail(view.trail);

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
  const { pass } = view.scene;
  scene = view.scene;
  const scale = `one second is ${pass?.msPerSecond} ms`;
  live.show(scene, !pass?.msPerSecond ? "Motion is an illustration"
    : pass.placeholder ? `Placeholder speed, ${scale}` : `Drawn slowly: ${scale}`);
  $("play").hidden = kindOf(scene) === "none";
  $("follow").hidden = !stage || !["flows", "pass"].includes(kindOf(scene));
  for (const id of ["step-back", "step-on"]) $(id).hidden = !stage || !scene.beats;
  $("reset").hidden = Boolean(scene.board);
  $("stage").classList.toggle("flat", Boolean(scene.board));
  tokens.show(scene.lanes ? undefined : pass);
  lanes.show(scene);
  timeline.show(scene);
  board.show(scene);
  if (stage) tick(stage.moment);
}

/** Where the visitor is inside the processor, with a way back to every level above. */
function showTrail(trail: Trail | undefined) {
  $("trail").hidden = !trail;
  if (!trail) return;
  const last = trail.steps.length - 1;
  $("trail").replaceChildren(
    h("ol", {}, ...trail.steps.map((step, i) => h("li", {}, i === last
      ? h("b", { "aria-current": "true" }, step.label)
      : h("button", { type: "button", onclick: () => { update(step.go); panel.focus(); } }, step.label)))),
    h("p", {}, trail.hint));
}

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

const NAMES: Record<Hit["part"], [string, string]> = {
  lid: ["Lid", "click to open the package"],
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
  const where = hit.part === "bridges" || hit.part === "lid" ? "" : `, tile ${hit.tile}`;
  const now = doing(scene, hit, stage!.readingOn(hit));
  tip.replaceChildren(h("b", {}, `${name}${where}`), h("span", {}, detail), now ? h("em", {}, now) : "");
  // Always inside the picture, also next to its right and lower edge.
  const room = $("stage");
  const left = Math.max(8, Math.min(x + 14, room.clientWidth - tip.offsetWidth - 8));
  const top = y + 14 + tip.offsetHeight > room.clientHeight - 8 ? y - tip.offsetHeight - 14 : y + 14;
  tip.style.translate = `${left}px ${top}px`;
}

addEventListener("keydown", (e) => {
  // With the menu open, Escape closes that instead.
  if (e.key === "Escape" && state.chapter === "processor" && !$("menu").matches(":popover-open")) update(clicked(state, null));
});

function pick(hit: Hit | null) {
  if (state.chapter === "processor") {
    hover(null, 0, 0);
    update(clicked(state, hit));
  }
  if (state.chapter === "distance" && hit?.part === "hbm") update({ target: targetOf(hit.socket, hit.tile) });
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
  stage.onToken = () => tokens.next();
  stage.onMoment = tick;

  const toggle = $<HTMLButtonElement>("play");
  const showPlaying = (on: boolean) => {
    toggle.dataset.on = String(on);
    face(toggle, on ? "pause" : "play", on ? "Pause motion" : "Play motion");
  };
  const setPlaying = (on: boolean) => {
    stage!.play(on);
    showPlaying(on);
  };
  stage.onPlaying = showPlaying;
  $("step-back").addEventListener("click", () => stage!.step(-1));
  $("step-on").addEventListener("click", () => stage!.step(1));
  // For presenting: the space bar plays and pauses, the arrows go step by step.  A control in focus keeps its own keys.
  addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.target as Element).closest?.("input, button, a, [popover]")) return;
    if (e.key === " " && !toggle.hidden) toggle.click();
    else if (e.key === "ArrowRight" && scene.beats) stage!.step(1);
    else if (e.key === "ArrowLeft" && scene.beats) stage!.step(-1);
    else return;
    e.preventDefault();
  });
  toggle.addEventListener("click", () => setPlaying(toggle.dataset.on !== "true"));
  $("reset").addEventListener("click", () => stage!.fly());
  $("follow").addEventListener("click", () => {
    const on = $("follow").getAttribute("aria-pressed") !== "true";
    $("follow").setAttribute("aria-pressed", String(on));
    stage!.follow(on);
    if (on) setPlaying(true);
  });
  setPlaying(!calm);
  render();
  showTab();
}

void start();
