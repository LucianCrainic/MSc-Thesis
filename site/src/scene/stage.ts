/** Renderer, light, camera and the frame loop.  Draws a SceneView; decides nothing. */
import {
  Box3, BoxGeometry, Color, DirectionalLight, Group, Mesh, MeshStandardMaterial, NeutralToneMapping,
  PCFShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, ShadowMaterial,
  Vector2, Vector3, WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { COLOURS, MOODS } from "../palette";
import { isFlat, type Board, type KvFrame } from "../board";
import type { Theme } from "../theme";
import { Decks, type DeckView } from "./deck";
import { Columns, Domains, type Clustering } from "./domains";
import { PACKAGE, SOCKET_HALF } from "./layout";
import { Homes } from "./homes";
import { approach } from "./parts";
import type { Tier } from "./routes";
import { Socket, setDim, type Hit, type SocketLook } from "./socket";
import { Traffic, type Exchange, type Flow, type Signal, type TimedRead } from "./traffic";
import { Vectors, type Sums, type VectorView } from "./vectors";

export interface Label { id: string; at: Vector3; title: string; detail?: string; tone?: "hbm" | "ddr"; below?: boolean;
  /** Only a number, on the piece itself. */
  small?: boolean;
  /** Which side of its point the label hangs to: 0 right, 0.5 centred, 1 left. */
  lean?: number }

/** One token, computed again and again: stretches of layers with their own traffic. */
export interface Pass {
  /** What the clock means: milliseconds of the engine in one second on screen, or null for a mere illustration. */
  msPerSecond: number | null;
  /** The pace is an estimate, not a measured speed. */
  placeholder?: boolean;
  /** Tokens of text before the first one that is written. */
  context: number;
  /** Reading a prompt: fills the KV cache with all tokens at once. */
  fills?: boolean;
  stretches: { from: number; to: number; seconds: number; flows: Flow[]; cores: (socket: number) => SocketLook["cores"] }[];
}

/** A part of a script, for the timeline: the ranks meet in it, or this variant leaves it out. */
export interface ScriptPart { name: string; meets?: boolean; skipped?: boolean }

/** One moment of a scripted scene.  The beats of a scene run in order and start over. */
export interface Beat {
  /** The part of the script it belongs to, for the timeline. */
  part: number;
  caption: string;
  seconds: number;
  flows: Flow[];
  signals: Signal[];
  cores: (socket: number) => SocketLook["cores"];
  sums: Sums;
  /** Data cross between the sockets. */
  upi: boolean;
  /** The one to show while the picture stands still. */
  still?: boolean;
  /** What this beat changes in the picture, for scripts that build something up. */
  deck?: DeckView;
  holds?: SocketLook["holds"];
  labels?: Label[];
  /** Goes through the layers one by one, to the memory that holds each. */
  sweep?: boolean;
  /** The state of a flat board. */
  frame?: KvFrame;
}

/** First beats of the steps a visitor can go through: beats with one caption belong together. */
export const stepsOf = (beats: Beat[]) =>
  beats.flatMap((b, i) => (i === 0 || b.caption !== beats[i - 1].caption ? [i] : []));

export interface SceneView {
  /** Changes when the camera should move to a new place. */
  shot: string;
  box: Box3;
  /** From the subject towards the camera. */
  direction: Vector3;
  sockets: 1 | 2;
  look: (socket: number) => SocketLook;
  clustering: Clustering | null;
  columns: { hbm: number; ddr: number } | null;
  flows: Flow[];
  reads: TimedRead[];
  labels: Label[];
  /** The pointer picks single pieces, not all of a kind on one tile. */
  pieces?: boolean;
  /** The engine part: dimmed lights, the model's layers, and a token under way. */
  dusk?: boolean;
  deck?: DeckView;
  pass?: Pass;
  exchange?: Exchange;
  /** Instead of a pass: a script, and the vector that it adds up. */
  beats?: Beat[];
  vectors?: VectorView;
  /** The parts of that script. */
  script?: readonly ScriptPart[];
  /** Instead of the 3D model: a flat drawing, for ideas that have no place in the machine. */
  board?: Board;
  /** Instead of the text above the engine: when each memory is read, over one token. */
  lanes?: LanesView;
  /** The engine part: what each memory of a socket holds, in words. */
  holds?: Record<Tier, string>;
}

/** One token as time: when each memory is read. */
export interface LanesView {
  /** Shares of `whole` seconds, which is the slowest of the ways compared. */
  spans: Record<Tier, [from: number, to: number][]>;
  end: number;
}

/** What the moving picture shows at this moment, for the live card. */
export interface Moment {
  /** Seconds that the present streams have been running. */
  seconds: number;
  /** Nanoseconds since the timed reads started. */
  ns: number;
  /** Layers of the model that the present token has passed. */
  layer: number | null;
  stretch: number;
  /** How much of the present stretch or beat has passed, from 0 to 1. */
  share: number;
}

const TICK = 0.1;

/** Pixels above and below the model that belong to the text, the buttons and the live card. */
const MARGIN = { wide: { top: 44, bottom: 92 }, small: { top: 46, bottom: 34 } };
/** The text of the engine part needs more. */
const TEXT = { wide: 88, small: 48 };
const SMALL = { width: 600, height: 420 };
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export class Stage {
  onHover: (hit: Hit | null, x: number, y: number) => void = () => {};
  /** A click on a part, or null beside the model. */
  onPick: (hit: Hit | null) => void = () => {};
  /** A pass over all layers is complete. */
  onToken: () => void = () => {};
  /** Ten times a second while the picture moves. */
  onMoment: (moment: Moment) => void = () => {};
  /** The picture starts or stops by itself, at the end of a single step. */
  onPlaying: (on: boolean) => void = () => {};

  private readonly renderer: WebGLRenderer;
  private readonly labelLayer = new CSS2DRenderer();
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(32, 1, 0.1, 200);
  private readonly controls: OrbitControls;
  private readonly sockets = [new Socket(0), new Socket(1)];
  private readonly links = new Group();
  private readonly traffic = new Traffic();
  private readonly domains = new Domains();
  private readonly columns = new Columns();
  private readonly decks = new Decks();
  private readonly homes = new Homes();
  private readonly vectors = new Vectors();
  private readonly linkMaterial = new MeshStandardMaterial({
    color: COLOURS.metal, roughness: 0.3, metalness: 0.7, emissive: COLOURS.sums, emissiveIntensity: 0,
  });
  private readonly sun = new DirectionalLight("#fffaf2", 2.3);
  /** The backdrop's own colours: warm from behind, cool from the front. */
  private readonly warm = new DirectionalLight("#ffa04a", 1.1);
  private readonly cool = new DirectionalLight("#6f9dff", 0.9);
  private readonly board = new Color(MOODS.light.day.board);
  private readonly boardGoal = new Color();
  private readonly tale: CSS2DObject;
  private dark = -1;
  private mood = "";
  private watched = 0;
  private due = 0;
  private hovered: Hit | null = null;
  /** Seconds into the current token, and the stretch it is in. */
  private clock = 0;
  private stretch = 0;
  private readonly labels = new Map<string, CSS2DObject>();
  private readonly raycaster = new Raycaster();
  private view: SceneView | null = null;
  private second = 0;
  private flight: { t: number; from: Vector3; to: Vector3; lookFrom: Vector3; lookTo: Vector3 } | null = null;
  private free = false;
  private dirty = true;
  private last = 0;
  private pointer: { x: number; y: number } | null = null;
  private playing = true;
  /** Playing one step only: the beat after its last one. */
  private until: number | null = null;
  /** Stopped at the end of a step, not by the visitor's pause. */
  private held = false;
  /** The first view appears finished; only later changes animate. */
  private snap = true;

  constructor(private readonly host: HTMLElement, private readonly calm: boolean, private theme: Theme) {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    const canvas = this.renderer.domElement;
    canvas.setAttribute("aria-hidden", "true");
    this.labelLayer.domElement.className = "labels";
    this.labelLayer.domElement.setAttribute("aria-hidden", "true");
    host.append(canvas, this.labelLayer.domElement);
    const tale = document.createElement("div");
    tale.append(document.createElement("b"), document.createElement("span"));
    this.tale = new CSS2DObject(tale);
    this.tale.center.set(0.5, 1.5);
    this.tale.renderOrder = 1;

    this.buildScene();
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enablePan = false;
    this.controls.enableDamping = !calm;
    this.controls.minDistance = 2.5;
    this.controls.maxDistance = 60;
    this.controls.maxPolarAngle = 1.45;
    this.controls.addEventListener("start", () => { this.flight = null; this.free = true; });
    this.controls.addEventListener("change", () => { this.dirty = true; });

    this.listen(canvas);
    new ResizeObserver(([entry]) => {
      this.resize(entry.contentRect.width, entry.contentRect.height);
    }).observe(host);
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  private buildScene() {
    const { scene } = this;
    const pmrem = new PMREMGenerator(this.renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;
    pmrem.dispose();

    const { sun } = this;
    sun.position.set(-9, 17, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 45 });
    this.warm.position.set(8, 7, -10);
    this.cool.position.set(-11, 5, 7);
    scene.add(sun, this.warm, this.cool);

    const floor = new Mesh(new PlaneGeometry(200, 200), new ShadowMaterial({ color: "#3d0a1c", opacity: 0.24 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.165;
    floor.receiveShadow = true;
    scene.add(floor);

    for (const z of [-0.18, -0.06, 0.06, 0.18]) {
      const link = new Mesh(new BoxGeometry(2 * SOCKET_HALF - PACKAGE.w, 0.05, 0.07), this.linkMaterial);
      link.position.set(0, 0.12, z);
      link.castShadow = true;
      this.links.add(link);
    }
    this.sockets[1].group.add(this.links);
    scene.add(
      this.sockets[0].group, this.sockets[1].group, this.domains.group, this.columns.group,
      this.decks.group, this.homes.mesh, this.vectors.group, this.traffic.group, this.tale,
    );
    this.tale.visible = false;
    this.traffic.onArrive = (core, tier) => this.sockets[core.socket].arrive(core.index, tier);
  }

  show(view: SceneView) {
    const moved = this.view?.shot !== view.shot;
    const above = (v: SceneView | null) => Boolean(v?.pass || v?.beats);
    const room = above(this.view) !== above(view);
    this.view = view;
    this.until = null;
    // Something new to see: a stop at the end of a step does not carry over.
    if (this.held) {
      this.held = false;
      this.playing = true;
      this.onPlaying(true);
    }
    if (room) this.frameModel(false);
    this.light();
    this.sockets.forEach((s, i) => s.set(view.look(i)));
    this.watched = this.due = 0;
    this.domains.set(view.clustering, view.sockets);
    this.columns.set(view.columns);
    this.decks.set(view.deck ?? null);
    this.homes.set(view.deck ?? null);
    this.vectors.set(view.vectors ?? null);
    // A still picture shows a layer at work, not the moment before the first one.
    this.stretch = this.playing ? 0 : Math.max(0, view.beats?.findIndex((b) => b.still) ?? 0);
    const first = this.run?.[this.stretch];
    this.clock = this.playing || !first ? 0 : first.seconds * 0.4;
    if (first) this.sockets.forEach((s, i) => s.light(first.cores(i)));
    this.traffic.set(first?.flows ?? view.flows, view.reads, view.exchange);
    this.setLabels(view.labels);
    this.enter();
    if (!this.playing) this.traffic.settle();
    if (moved || (room && !this.free)) this.fly();
    this.dirty = true;
  }

  setTheme(theme: Theme) {
    this.theme = theme;
    if (!this.view) return;
    this.light();
    this.sockets.forEach((s, i) => s.set(this.view!.look(i)));
    this.dirty = true;
  }

  /** Follow single reads through the machine, or stop doing so. */
  follow(on: boolean) {
    this.traffic.follow(on);
    this.dirty = true;
  }

  /** Cores of a tile that read each memory, as drawn now. */
  readingOn(hit: Hit) {
    return this.sockets[hit.socket].readingOn(hit.tile);
  }

  play(on: boolean) {
    this.playing = on;
    this.until = null;
    this.held = false;
    if (!on) this.traffic.settle();
    this.dirty = true;
  }

  /** Play the next step of a script, or the one before, and stop at its end. */
  step(by: 1 | -1) {
    const beats = this.view?.beats;
    if (!beats) return;
    const steps = stepsOf(beats);
    const now = steps.filter((i) => i <= this.stretch).length - 1;
    // Back stops at the first step; on from the last one starts over.
    this.go(steps[Math.max(0, now + by) % steps.length], true);
  }

  /** To the first beat of a part of the script; a playing script plays on from there. */
  jump(part: number) {
    const at = this.view?.beats?.findIndex((b) => b.part === part) ?? -1;
    if (at >= 0) this.go(at, !this.playing || this.until !== null);
  }

  private go(at: number, once: boolean) {
    const beats = this.view!.beats!;
    this.until = once ? stepsOf(beats).find((i) => i > at) ?? beats.length : null;
    this.held = false;
    this.stretch = at;
    // Without motion, a step is a still picture of its middle.
    this.clock = this.calm ? beats[at].seconds * 0.4 : 0;
    this.sockets.forEach((s, i) => s.light(beats[at].cores(i)));
    this.traffic.stream(beats[at].flows);
    this.enter();
    this.dirty = true;
    this.playing = !this.calm;
    this.onPlaying(this.playing);
    if (this.calm) this.traffic.settle();
    this.onMoment(this.moment);
  }

  /** Back to the chapter's own viewpoint. */
  fly() {
    if (!this.view || !this.host.clientWidth) return;
    this.free = false;
    const { position, target } = this.fit(this.view);
    if (this.calm || this.camera.position.lengthSq() === 0) {
      this.camera.position.copy(position);
      this.controls.target.copy(target);
      this.controls.update();
      this.flight = null;
    } else {
      this.flight = {
        t: 0, from: this.camera.position.clone(), to: position,
        lookFrom: this.controls.target.clone(), lookTo: target,
      };
    }
    this.dirty = true;
  }

  /** The closest position in the wanted direction from which the whole box is visible. */
  private fit(view: SceneView) {
    const { box } = view;
    const target = box.getCenter(new Vector3());
    const back = view.direction.clone().normalize();
    const right = new Vector3(0, 1, 0).cross(back).normalize();
    const up = back.clone().cross(right);
    const tanV = Math.tan((this.camera.fov * Math.PI) / 360) * 0.95;
    const tanH = tanV * this.camera.aspect;
    const { min, max } = box;
    const corners = [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) =>
      [min.z, max.z].map((z) => new Vector3(x, y, z))));
    let distance = 0;
    // Perspective enlarges the near side, so the centre of the box is not the centre
    // of the picture: fit, shift the target to the middle of the picture, fit again.
    for (let pass = 0; pass < 4; pass++) {
      const seen = corners.map((c) => {
        const p = c.clone().sub(target);
        return { depth: p.dot(back), x: p.dot(right), y: p.dot(up) };
      });
      distance = Math.max(...seen.map((p) => p.depth + Math.max(Math.abs(p.x) / tanH, Math.abs(p.y) / tanV)));
      const middle = (axis: "x" | "y") => {
        const at = seen.map((p) => p[axis] / (distance - p.depth));
        return ((Math.min(...at) + Math.max(...at)) / 2) * distance;
      };
      target.addScaledVector(right, middle("x")).addScaledVector(up, middle("y"));
    }
    return { position: target.clone().addScaledVector(back, distance), target };
  }

  private setLabels(labels: Label[]) {
    const wanted = new Set(labels.map((l) => l.id));
    for (const [id, object] of this.labels) {
      if (wanted.has(id)) continue;
      object.removeFromParent();
      object.element.remove();
      this.labels.delete(id);
    }
    for (const label of labels) {
      let object = this.labels.get(label.id);
      if (!object) {
        const element = document.createElement("div");
        element.append(document.createElement("b"), document.createElement("span"));
        object = new CSS2DObject(element);
        this.labels.set(label.id, object);
        this.scene.add(object);
      }
      object.element.className = `label${label.tone ? ` label--${label.tone}` : ""}${label.small ? " label--small" : ""}`;
      object.element.children[0].textContent = label.title;
      object.element.children[1].textContent = label.detail ?? "";
      object.center.set(label.lean ?? 0.5, label.below ? 0 : 1);
      object.position.copy(label.at);
    }
  }

  private listen(canvas: HTMLCanvasElement) {
    let down: { x: number; y: number } | null = null;
    canvas.addEventListener("pointermove", (e) => {
      this.pointer = e.buttons || e.pointerType === "touch" ? null : { x: e.offsetX, y: e.offsetY };
      if (!this.pointer) {
        this.hovered = null;
        this.onHover(null, 0, 0);
      }
    });
    canvas.addEventListener("pointerleave", () => { this.pointer = this.hovered = null; this.onHover(null, 0, 0); });
    canvas.addEventListener("pointerdown", (e) => { down = { x: e.offsetX, y: e.offsetY }; });
    canvas.addEventListener("pointerup", (e) => {
      if (down && Math.hypot(e.offsetX - down.x, e.offsetY - down.y) < 6) {
        const hit = this.hitAt(e.offsetX, e.offsetY);
        if (hit !== null) this.onPick(hit ?? null);
        // A finger cannot hover, so a tap shows the same information.
        if (e.pointerType === "touch") this.onHover(hit ?? null, e.offsetX, e.offsetY);
      }
      down = null;
    });
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => { this.dirty = true; });
  }

  /** The part at a point; null for the bare board, undefined beside the model. */
  private hitAt(x: number, y: number): Hit | null | undefined {
    const size = this.renderer.getSize(new Vector2());
    this.raycaster.setFromCamera(new Vector2((x / size.x) * 2 - 1, 1 - (y / size.y) * 2), this.camera);
    const targets = this.sockets.slice(0, this.view?.sockets ?? 1).flatMap((s) => [...s.pickable, ...s.inert])
      // A ray also meets what is hidden.
      .filter((o) => o.visible && o.parent!.visible && o.parent!.parent!.visible);
    const [first] = this.raycaster.intersectObjects(targets, false);
    return first && (first.object.userData.hit?.(first.instanceId ?? 0) ?? null);
  }

  private resize(width: number, height: number) {
    if (!width || !height) return;
    this.renderer.setSize(width, height);
    this.labelLayer.setSize(width, height);
    this.frameModel(true);
  }

  private frameModel(jump: boolean) {
    const { x: width, y: height } = this.renderer.getSize(new Vector2());
    if (!this.host.clientWidth) return;
    // The camera frames the part between the margins, and the picture simply goes on beyond it.
    const size = width < SMALL.width || height < SMALL.height ? "small" : "wide";
    const bottom = MARGIN[size].bottom + (this.view?.pass && size === "small" ? 18 : 0);
    const top = MARGIN[size].top + (this.view?.pass || this.view?.beats ? TEXT[size] : 0);
    const clear = Math.max(80, height - top - bottom);
    this.camera.aspect = width / clear;
    this.camera.setViewOffset(width, clear, 0, -top, width, height);
    if (jump && !this.free && this.view) {
      const { position, target } = this.fit(this.view);
      this.flight = null;
      this.camera.position.copy(position);
      this.controls.target.copy(target);
    }
    this.dirty = true;
  }

  private get wanted() {
    return MOODS[this.theme][this.view?.dusk ? "dusk" : "day"];
  }

  /** Colours that change at once with the theme or the part. */
  private light() {
    const mood = this.wanted;
    const name = `${this.theme} ${Boolean(this.view?.dusk)}`;
    if (name === this.mood) return;
    this.mood = name;
    setDim(mood.dim);
    const ink = new Color(mood.ink);
    this.domains.ink(ink);
    this.columns.ink(ink);
    this.boardGoal.set(mood.board);
    this.traffic.dark = mood.dark > 0;
  }

  /** The light itself changes gradually. */
  private dim(dt: number) {
    const { dark } = this.wanted;
    if (this.dark === dark && this.board.equals(this.boardGoal)) return false;
    this.dark = approach(this.dark, dark, dt, 3.5);
    for (const c of ["r", "g", "b"] as const) this.board[c] = approach(this.board[c], this.boardGoal[c], dt, 3.5);
    for (const s of this.sockets) s.board = this.board;
    this.scene.environmentIntensity = 0.55 - 0.25 * this.dark;
    this.sun.intensity = 2.3 - 0.9 * this.dark;
    this.warm.intensity = 1.1 + 1.3 * this.dark;
    this.cool.intensity = 0.9 + 0.9 * this.dark;
    return true;
  }

  /** The card that travels with the followed read. */
  private tell() {
    const { tale } = this.traffic;
    this.tale.visible = tale !== null;
    if (!tale) return;
    const { element } = this.tale;
    element.className = `label tale label--${tale.tier}`;
    element.children[0].textContent = tale.title;
    element.children[1].textContent = tale.detail;
    this.tale.position.copy(tale.at);
  }

  /** Move through the current token; its next stretch may read from another memory. */
  private advance(dt: number) {
    const stretches = this.run;
    if (!stretches) return;
    this.clock += dt;
    let next = this.stretch;
    let { clock } = this;
    while (clock >= stretches[next].seconds) {
      if (next + 1 === this.until) {
        clock = stretches[next].seconds;
        this.playing = false;
        this.held = true;
        this.until = null;
        break;
      }
      clock -= stretches[next].seconds;
      next = (next + 1) % stretches.length;
      if (next === 0 && this.view!.pass) this.onToken();
    }
    this.clock = clock;
    const beat = this.view!.beats?.[next];
    if (beat) this.traffic.cue(beat.signals, clock);
    if (next !== this.stretch) {
      this.stretch = next;
      this.sockets.forEach((s, i) => s.light(stretches[next].cores(i)));
      this.traffic.stream(stretches[next].flows);
      this.enter();
    }
    if (this.held) {
      this.onMoment(this.moment);
      this.onPlaying(false);
    }
  }

  /** What runs on the clock: the stretches of a token, or the beats of a script. */
  private get run() {
    return this.view?.pass?.stretches ?? this.view?.beats;
  }

  /** The present beat begins. */
  private enter() {
    const beat = this.view?.beats?.[this.stretch];
    if (!beat) return;
    this.vectors.pour(beat.sums);
    this.traffic.cue(beat.signals, this.clock);
    if (beat.deck) {
      this.decks.set(beat.deck);
      this.homes.set(beat.deck);
    }
    if (beat.holds) this.sockets.forEach((s, i) => s.set({ ...this.view!.look(i), holds: beat.holds, cores: beat.cores(i) }));
    if (beat.labels) this.setLabels(beat.labels);
  }

  /** The links light up while data cross them. */
  private shineLinks(dt: number) {
    const goal = this.view?.beats?.[this.stretch].upi ? 1.1 : 0;
    const before = this.linkMaterial.emissiveIntensity;
    this.linkMaterial.emissiveIntensity = approach(before, goal, dt, 6);
    return before !== this.linkMaterial.emissiveIntensity;
  }

  get moment(): Moment {
    const now = this.run?.[this.stretch];
    return {
      seconds: this.watched, ns: this.traffic.elapsed, layer: this.layerNow(), stretch: this.stretch,
      share: now ? Math.min(1, this.clock / now.seconds) : 0,
    };
  }

  private layerNow() {
    const beat = this.view!.beats?.[this.stretch];
    // A little time at the end, to see the last layer.
    if (beat?.sweep) return Math.min(1, this.clock / (beat.seconds * 0.9)) * beat.deck!.layers;
    const now = this.view!.pass?.stretches[this.stretch];
    return now ? now.from + (this.clock / now.seconds) * (now.to - now.from) : null;
  }

  private frame(now: number) {
    // Short steps keep the motion of the model smooth when frames are lost.  The race runs in real time, so there
    // a lost frame must not cost any; only a page that was hidden goes on where it stopped.
    const dt = Math.min(isFlat(this.view?.board) ? 0.5 : 0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.view) return;
    let moving = this.dirty;
    this.dirty = false;

    if (this.flight) {
      const f = this.flight;
      f.t = Math.min(1, f.t + dt / 1.15);
      const k = ease(f.t);
      this.camera.position.lerpVectors(f.from, f.to, k);
      this.controls.target.lerpVectors(f.lookFrom, f.lookTo, k);
      if (f.t === 1) this.flight = null;
      moving = true;
    }
    this.controls.update();

    const wanted = this.view.sockets === 2 ? 1 : 0;
    if (this.second !== wanted) {
      this.second = this.calm || this.snap ? wanted : approach(this.second, wanted, dt, 5);
      moving = true;
    }
    this.sockets[1].group.visible = this.second > 0.01;
    this.sockets[1].group.position.x = (1 - this.second) * 14;

    const step = this.calm || this.snap ? 10 : dt;
    this.snap = false;
    for (const s of this.sockets) moving = s.update(step) || moving;
    moving = this.domains.update(step) || moving;
    moving = this.columns.update(step) || moving;
    moving = this.dim(step) || moving;
    moving = this.vectors.update(step) || moving;
    moving = this.shineLinks(step) || moving;
    if (this.playing) {
      this.advance(dt);
      this.watched += dt;
      this.due -= dt;
    }
    if (this.decks.update(step, this.layerNow())) {
      this.homes.update(this.layerNow());
      moving = true;
    }
    if (this.playing && this.traffic.active) {
      this.traffic.update(dt);
      moving = true;
    }

    if (this.pointer) {
      this.hovered = this.hitAt(this.pointer.x, this.pointer.y) ?? null;
      this.onHover(this.hovered, this.pointer.x, this.pointer.y);
      this.renderer.domElement.classList.toggle("on-part", this.hovered !== null);
      this.pointer = null;
      this.dirty = true;
    }
    if (this.hovered) this.sockets[this.hovered.socket].glow(this.hovered, Boolean(this.view.pieces));
    if (this.playing && this.due <= 0) {
      // Bars that fill need every frame; numbers that count do not.
      this.due = this.view.board || this.view.lanes ? 0 : TICK;
      this.onMoment(this.moment);
    }
    if (!moving || isFlat(this.view.board)) return;
    this.tell();
    this.renderer.render(this.scene, this.camera);
    this.labelLayer.render(this.scene, this.camera);
  }
}
