/** Renderer, light, camera and the frame loop.  Draws a SceneView; decides nothing. */
import {
  Box3, BoxGeometry, Color, DirectionalLight, Fog, Group, Mesh, MeshStandardMaterial, NeutralToneMapping,
  PCFShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, ShadowMaterial,
  Vector2, Vector3, WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { COLOURS, ROOM } from "../palette";
import type { Theme } from "../theme";
import { Decks, type DeckView } from "./deck";
import { Columns, Domains, type Clustering } from "./domains";
import { PACKAGE, SOCKET_HALF } from "./layout";
import { approach } from "./parts";
import { Socket, type Hit, type SocketLook } from "./socket";
import { Traffic, type Exchange, type Flow, type TimedRead } from "./traffic";

export interface Label { id: string; at: Vector3; title: string; detail?: string; tone?: "hbm" | "ddr"; below?: boolean;
  /** Which side of its point the label hangs to: 0 right, 0.5 centred, 1 left. */
  lean?: number }

/** One token, computed again and again: stretches of layers with their own traffic. */
export interface Pass {
  /** What the clock means: milliseconds of the engine in one second on screen, or null for a mere illustration. */
  msPerSecond: number | null;
  stretches: { from: number; to: number; seconds: number; flows: Flow[]; cores: (socket: number) => SocketLook["cores"] }[];
}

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
  /** The engine part: dimmed lights, the model's layers, and a token under way. */
  dusk?: boolean;
  deck?: DeckView;
  pass?: Pass;
  exchange?: Exchange;
}

/** How far the lights go down: a dark page needs a dimmer model, the engine part more so. */
const DIMMED = { light: { day: 0, dusk: 1 }, dark: { day: 0.62, dusk: 1.12 } } as const;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export class Stage {
  onHover: (hit: Hit | null, x: number, y: number) => void = () => {};
  onPick: (hit: Hit) => void = () => {};
  /** A pass over all layers is complete. */
  onToken: () => void = () => {};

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
  private readonly sun = new DirectionalLight("#fffaf2", 2.3);
  private readonly sky = new Color();
  private readonly skyGoal = new Color();
  private dusk = 0;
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
  /** The first view appears finished; only later changes animate. */
  private snap = true;

  constructor(private readonly host: HTMLElement, private readonly calm: boolean, private theme: Theme) {
    this.renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    const canvas = this.renderer.domElement;
    canvas.setAttribute("aria-hidden", "true");
    this.labelLayer.domElement.className = "labels";
    this.labelLayer.domElement.setAttribute("aria-hidden", "true");
    host.append(canvas, this.labelLayer.domElement);

    this.buildScene();
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enablePan = false;
    this.controls.enableDamping = !calm;
    this.controls.minDistance = 5;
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
    scene.background = this.sky;
    scene.fog = new Fog(this.sky, 45, 95);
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
    scene.add(sun);

    const floor = new Mesh(new PlaneGeometry(200, 200), new ShadowMaterial({ opacity: 0.16 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.125;
    floor.receiveShadow = true;
    scene.add(floor);

    const linkMaterial = new MeshStandardMaterial({ color: COLOURS.link, roughness: 0.5, metalness: 0.3 });
    for (const z of [-0.18, -0.06, 0.06, 0.18]) {
      const link = new Mesh(new BoxGeometry(2 * SOCKET_HALF - PACKAGE.w, 0.05, 0.07), linkMaterial);
      link.position.set(0, 0.12, z);
      link.castShadow = true;
      this.links.add(link);
    }
    this.sockets[1].group.add(this.links);
    scene.add(
      this.sockets[0].group, this.sockets[1].group, this.domains.group, this.columns.group,
      this.decks.group, this.traffic.dots, this.traffic.reads,
    );
  }

  show(view: SceneView) {
    const moved = this.view?.shot !== view.shot;
    this.view = view;
    this.sockets.forEach((s, i) => s.set(view.look(i)));
    this.domains.set(view.clustering, view.sockets);
    this.columns.set(view.columns);
    this.decks.set(view.deck ?? null);
    this.clock = 0;
    this.stretch = 0;
    const first = view.pass?.stretches[0];
    if (first) this.sockets.forEach((s, i) => s.light(first.cores(i)));
    this.traffic.set(first?.flows ?? view.flows, view.reads, view.exchange);
    if (!this.playing) this.traffic.settle();
    this.setLabels(view.labels);
    if (moved) this.fly();
    this.dirty = true;
  }

  setTheme(theme: Theme) {
    this.theme = theme;
    this.dirty = true;
  }

  play(on: boolean) {
    this.playing = on;
    if (!on) this.traffic.settle();
    this.dirty = true;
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
    const box = view.box.clone();
    // On a phone the text being written and the buttons share the top of the picture.
    const phone = this.host.clientWidth < 600;
    if (view.dusk && phone) box.max.y += 2.2;
    const target = box.getCenter(new Vector3());
    const back = view.direction.clone().normalize();
    const right = new Vector3(0, 1, 0).cross(back).normalize();
    const up = back.clone().cross(right);
    const tanV = Math.tan((this.camera.fov * Math.PI) / 360) * (phone ? 0.84 : 0.93);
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
      object.element.className = `label${label.tone ? ` label--${label.tone}` : ""}`;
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
      if (!this.pointer) this.onHover(null, 0, 0);
    });
    canvas.addEventListener("pointerleave", () => { this.pointer = null; this.onHover(null, 0, 0); });
    canvas.addEventListener("pointerdown", (e) => { down = { x: e.offsetX, y: e.offsetY }; });
    canvas.addEventListener("pointerup", (e) => {
      if (down && Math.hypot(e.offsetX - down.x, e.offsetY - down.y) < 6) {
        const hit = this.hitAt(e.offsetX, e.offsetY);
        if (hit) this.onPick(hit);
      }
      down = null;
    });
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => { this.dirty = true; });
  }

  private hitAt(x: number, y: number): Hit | null {
    const size = this.renderer.getSize(new Vector2());
    this.raycaster.setFromCamera(new Vector2((x / size.x) * 2 - 1, 1 - (y / size.y) * 2), this.camera);
    const targets = this.sockets.slice(0, this.view?.sockets ?? 1).flatMap((s) => s.pickable);
    const [first] = this.raycaster.intersectObjects(targets, false);
    return first?.instanceId === undefined ? null : first.object.userData.hit(first.instanceId);
  }

  private resize(width: number, height: number) {
    if (!width || !height) return;
    this.renderer.setSize(width, height);
    this.labelLayer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (!this.free && this.view) {
      const { position, target } = this.fit(this.view);
      this.flight = null;
      this.camera.position.copy(position);
      this.controls.target.copy(target);
    }
    this.dirty = true;
  }

  private dim(dt: number) {
    const hour = this.view!.dusk ? "dusk" : "day";
    const wanted = DIMMED[this.theme][hour];
    this.skyGoal.set(ROOM[this.theme][hour]);
    if (this.dusk === wanted && this.sky.equals(this.skyGoal)) return false;
    this.dusk = approach(this.dusk, wanted, dt, 3.5);
    for (const c of ["r", "g", "b"] as const) this.sky[c] = approach(this.sky[c], this.skyGoal[c], dt, 3.5);
    this.columns.ink(this.theme === "dark" ? "#dbe3e9" : COLOURS.ink);
    this.scene.fog!.color.copy(this.sky);
    this.scene.environmentIntensity = 0.55 - 0.27 * this.dusk;
    this.sun.intensity = 2.3 - 1.1 * this.dusk;
    return true;
  }

  /** Move through the current token; its next stretch may read from another memory. */
  private advance(dt: number) {
    const stretches = this.view!.pass?.stretches;
    if (!stretches) return;
    this.clock += dt;
    let next = this.stretch;
    let { clock } = this;
    while (clock >= stretches[next].seconds) {
      clock -= stretches[next].seconds;
      next = (next + 1) % stretches.length;
      if (next === 0) this.onToken();
    }
    this.clock = clock;
    if (next === this.stretch) return;
    this.stretch = next;
    this.sockets.forEach((s, i) => s.light(stretches[next].cores(i)));
    this.traffic.stream(stretches[next].flows);
  }

  private layerNow() {
    const now = this.view!.pass?.stretches[this.stretch];
    return now ? now.from + (this.clock / now.seconds) * (now.to - now.from) : null;
  }

  private frame(now: number) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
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
    if (this.playing) this.advance(dt);
    moving = this.decks.update(step, this.playing ? this.layerNow() : null) || moving;
    if (this.playing && this.traffic.active) {
      this.traffic.update(dt);
      moving = true;
    }

    if (this.pointer) {
      this.onHover(this.hitAt(this.pointer.x, this.pointer.y), this.pointer.x, this.pointer.y);
      this.pointer = null;
    }
    if (!moving) return;
    this.renderer.render(this.scene, this.camera);
    this.labelLayer.render(this.scene, this.camera);
  }
}
