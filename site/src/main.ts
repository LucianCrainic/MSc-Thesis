import "@fontsource-variable/ibm-plex-sans/wght.css";
import "./styles.css";
import { Stage, type Moment, type SceneView } from "./scene/stage";
import type { Hit } from "./scene/socket";
import { choose, clicked, zoomIn } from "./chapters/processor";
import { targetOf } from "./chapters/hardware";
import { CHAPTERS, OPENING, PARTS, ROUTE, chapterOf, initial, isDeep, settle, type ChapterId, type State } from "./state";
import { isFlat } from "./board";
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
const board = new BoardView($("board"), (race) => enter("race", { race }));
const tick = (now: Moment) => {
  live.tick(now);
  tokens.tick(now.layer);
  timeline.tick(now.stretch);
  lanes.tick(now);
  board.tick(now);
};
const tabs = CHAPTERS.map((c) => h("a", { href: `#${c.id}` }, icon(c.icon), c.name));
const deeper = PARTS.map((p) => ({ part: p.id as string, label: h("span", { class: "deeper" }, "Go deeper") }));
$("chapters").append(...CHAPTERS.flatMap((c, i) => {
  const opens = isDeep(c.id) && !isDeep(CHAPTERS[i - 1].id);
  return opens ? [deeper.find((d) => d.part === c.part)!.label, tabs[i]] : [tabs[i]];
}));
$("home").addEventListener("click", (e) => { e.preventDefault(); location.hash = "start"; });
const parts = PARTS.map((p, i) => h("a", { href: `#${CHAPTERS.find((c) => c.part === p.id)!.id}` },
  icon(p.icon), i ? h("small", {}, `Part ${i}`) : null, p.name));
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
  deeper.forEach((d) => { d.label.hidden = d.part !== part; });
  parts.forEach((link, i) => {
    if (PARTS[i].id === part) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
  const link = (id: string, to: ChapterId | undefined, hint: string) => {
    const a = $<HTMLAnchorElement>(id);
    const chapter = to && chapterOf(to);
    a.hidden = !chapter;
    if (chapter) {
      a.href = `#${chapter.id}`;
      const crosses = chapter.part !== part;
      a.querySelector("small")!.textContent = crosses ? `${hint}: ${PARTS.find((p) => p.id === chapter.part)!.name}` : hint;
      a.querySelector("b")!.textContent = chapter.name;
    }
  };
  // The route skips the deeper chapters; from one of those, Next goes on where the route left off.
  const stop = ROUTE.indexOf(state.chapter);
  const onward = CHAPTERS.findIndex((c, i) => i > at && !isDeep(c.id));
  link("previous", stop < 0 ? CHAPTERS[at - 1].id : ROUTE[stop - 1], "Back");
  link("next", stop < 0 ? CHAPTERS[onward].id : ROUTE[stop + 1], "Next");
  $("where").textContent = stop < 0 ? "Go deeper" : `${stop + 1} of ${ROUTE.length}`;
  const { pass } = view.scene;
  scene = view.scene;
  document.body.dataset.dusk = String(Boolean(scene.dusk));
  const scale = `one second is ${pass?.msPerSecond} ms`;
  live.show(scene, !pass?.msPerSecond ? "Motion is an illustration"
    : pass.placeholder ? `Placeholder speed, ${scale}` : `Drawn slowly: ${scale}`);
  $("play").hidden = kindOf(scene) === "none";
  $("follow").hidden = !stage || !["flows", "pass"].includes(kindOf(scene));
  for (const id of ["step-back", "step-on"]) $(id).hidden = !stage || !scene.beats;
  $("reset").hidden = Boolean(scene.board);
  $("stage").classList.toggle("flat", isFlat(scene.board));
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

/** Opens a chapter on the case it explains, or on the given one. */
function enter(chapter: ChapterId, change: Partial<State> = {}) {
  update({ metric: "bandwidth", ...OPENING[chapter], ...change, chapter });
  location.hash = chapter;
  $("panel").scrollTop = 0;
  showTab();
  panel.focus();
}
addEventListener("hashchange", () => {
  const chapter = fromHash();
  if (chapter && chapter !== state.chapter) enter(chapter);
});
// The two keys of a remote control for slides.
addEventListener("keydown", (e) => {
  const link = { PageDown: "next", PageUp: "previous" }[e.key];
  if (!link || e.altKey || e.ctrlKey || e.metaKey || $("menu").matches(":popover-open")) return;
  e.preventDefault();
  if (!$(link).hidden) $(link).click();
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
