/**
 * Moving requests.  Two readings, both measured:
 *  - streams: dots leave memory at one dot per second for every 5 GB/s;
 *  - timed reads: one request travels to memory and back in its measured latency,
 *    slowed so that 100 ns last one second.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, Group, InstancedMesh, Matrix4,
  Mesh, MeshBasicMaterial, NormalBlending, Points, PointsMaterial, SphereGeometry, TubeGeometry, Vector3,
} from "three";
import { COLOURS } from "../palette";
import { TONES } from "./deck";
import { TILES } from "./layout";
import { MEMORY, installRoute, legsOf, pointOn, reversed, route, sumsRoute, type Device, type Path, type Tier } from "./routes";

export const GBS_PER_DOT = 5;
export const NS_PER_SECOND = 100;

export interface Flow {
  gbs: number;
  tier: Tier;
  /** Devices the data come from, chosen evenly. */
  from: { socket: number; tile: number }[];
  /** Cores that read, given the device that answers. */
  to: (from: { socket: number; tile: number }) => { socket: number; index: number };
  /** The engine: these reads fetch the KV cache, not the weights. */
  kv?: boolean;
  /** Cache mode: every missed line is also installed in HBM. */
  install?: boolean;
}

/** Partial sums between two ranks.  Far too few bytes for the scale of the streams: drawn for the path, not the rate. */
export interface Exchange {
  perSecond: number;
  pair: () => [{ socket: number; index: number }, { socket: number; index: number }];
}

/** One message of a scripted scene: leaves `at` seconds into its beat and takes `seconds`. */
export interface Signal { path: Path; at: number; seconds: number;
  /** Weights on their way into this memory; left out, a sum or a message between threads. */
  tier?: Tier }

export interface TimedRead { name: string; ns: number; device: Device; core: { socket: number; index: number } }

interface Dot { path: Path; distance: number; colour: Color; stale: boolean;
  /** Where the data arrive; sums and installs only pass by. */
  core?: { socket: number; index: number }; tier?: Tier }

/** One read, slowed down and explained on the way. */
interface Followed { path: Path; tier: Tier; title: string; legs: string[]; distance: number; rest: number }

const MAX_DOTS = 900;
const SPEED = 2.8;
const TRAIL = 9;
/** Spheres behind the head of a request, each smaller than the one before. */
const TAIL = 5;
const TAIL_STEP = 0.085;
/** Messages of one beat. */
export const MAX_SIGNALS = 160;
const HALOS = MAX_DOTS + MAX_SIGNALS + 8;
/** Seconds that a followed read takes, and rests at its core. */
const FOLLOW_SECONDS = 5;
const FOLLOW_REST = 1.6;
const MAX_READS = 5;
const TONE: Record<Tier, Color> = {
  hbm: new Color("#ff8a12"),
  ddr: new Color("#2c82f5"),
};

const SUMS = new Color(COLOURS.sums);

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const matrix = new Matrix4();
const point = new Vector3();

export class Traffic {
  readonly group = new Group();
  onArrive: (core: { socket: number; index: number }, tier: Tier) => void = () => {};
  /** The followed read: where it is and what happens to it there. */
  tale: { at: Vector3; title: string; detail: string; tier: Tier } | null = null;
  private readonly dots: InstancedMesh;
  private readonly reads: InstancedMesh;
  private readonly halo: Points<BufferGeometry, PointsMaterial>;
  private readonly wire = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ transparent: true, opacity: 0.85, toneMapped: false }));
  private readonly marker = new Mesh(new SphereGeometry(0.15, 20, 14), new MeshBasicMaterial({ toneMapped: false }));
  private following = false;
  private followed: Followed | null = null;
  private live: Dot[] = [];
  private flows: Flow[] = [];
  private due: number[] = [];
  private exchange: Exchange | null = null;
  private dueSums = 0;
  private timed: { ns: number; out: Path; back: Path; tier: Tier }[] = [];
  private clock = 0;
  private signals: Signal[] = [];
  /** Seconds into the beat that the signals belong to. */
  private beat = 0;

  constructor() {
    const material = new MeshBasicMaterial({ toneMapped: false });
    this.dots = new InstancedMesh(new SphereGeometry(0.066, 10, 8), material, (MAX_DOTS + MAX_SIGNALS) * TAIL);
    this.reads = new InstancedMesh(new SphereGeometry(0.15, 16, 12), material.clone(), MAX_READS * TRAIL);
    for (const mesh of [this.dots, this.reads]) {
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.setColorAt(0, TONE.hbm);
    }
    const glow = new BufferGeometry();
    glow.setAttribute("position", new BufferAttribute(new Float32Array(HALOS * 3), 3));
    glow.setAttribute("color", new BufferAttribute(new Float32Array(HALOS * 3), 3));
    this.halo = new Points(glow, new PointsMaterial({
      size: 0.62, map: softDisc(), vertexColors: true, transparent: true, depthWrite: false, toneMapped: false,
    }));
    this.halo.frustumCulled = false;
    glow.setDrawRange(0, 0);
    this.group.add(this.dots, this.reads, this.halo, this.wire, this.marker);
    this.wire.visible = this.marker.visible = false;
  }

  /** Light adds up in the dark; on a bright page it would vanish, so there the halo is a tint. */
  set dark(dark: boolean) {
    this.halo.material.blending = dark ? AdditiveBlending : NormalBlending;
    this.halo.material.opacity = dark ? 0.6 : 0.34;
    this.halo.material.needsUpdate = true;
  }

  /** Pick one read after another and show its whole way. */
  follow(on: boolean) {
    this.following = on;
    this.drop();
  }

  private drop() {
    this.followed = this.tale = null;
    this.wire.visible = this.marker.visible = false;
  }

  /** How far the timed reads are: nanoseconds since they started. */
  get elapsed() {
    return (this.clock % this.round) * NS_PER_SECOND;
  }

  /** All reads start together; the next round waits for the slowest. */
  private get round() {
    return Math.max(0, ...this.timed.map((t) => t.ns)) / NS_PER_SECOND + 0.9;
  }

  get active() {
    return this.live.length > 0 || this.flows.length > 0 || this.exchange !== null || this.timed.length > 0 || this.signals.length > 0;
  }

  set(flows: Flow[], reads: TimedRead[], exchange: Exchange | null = null) {
    for (const dot of this.live) dot.stale = true;
    this.stream(flows);
    this.exchange = exchange;
    this.signals = [];
    this.timed = reads.slice(0, MAX_READS).map((r) => {
      const back = route(r.device, r.core);
      return { ns: r.ns, out: reversed(back), back, tier: r.device.tier };
    });
    this.clock = 0;
    this.drop();
  }

  /** New streams while the old requests finish at their own pace: the next stretch of the same token. */
  stream(flows: Flow[]) {
    this.flows = flows;
    this.due = flows.map(() => 0);
  }

  /** The messages of the next beat; where they are follows from its clock alone. */
  cue(signals: Signal[], beat: number) {
    this.signals = signals;
    this.beat = beat;
  }

  /** Fill the paths at once, so that a paused view still shows its traffic. */
  settle() {
    this.live = [];
    for (let i = 0; i < 150; i++) this.step(1 / 30);
    this.clock = 0.45;
    this.draw();
  }

  update(dt: number) {
    this.step(dt);
    this.draw();
  }

  private step(dt: number) {
    this.flows.forEach((flow, f) => {
      this.due[f] += (dt * flow.gbs) / GBS_PER_DOT;
      while (this.due[f] >= 1) {
        this.due[f] -= 1;
        const from = pick(flow.from);
        const spread = Math.random() * 2 - 1;
        const core = flow.to(from);
        const path = route({ ...from, tier: flow.tier }, core, spread, Math.random() < 0.5 ? 0 : 1);
        this.launch(path, flow.tier, core, flow.kv);
        if (flow.install) this.launch(installRoute(from.socket, from.tile, spread), flow.tier);
      }
    });
    if (this.exchange) {
      this.dueSums += dt * this.exchange.perSecond;
      while (this.dueSums >= 1) {
        this.dueSums -= 1;
        const [from, to] = this.exchange.pair();
        this.launch(sumsRoute(from, to, Math.random() * 2 - 1), null);
      }
    }
    for (const dot of this.live) dot.distance += dt * SPEED * (dot.stale ? 3 : 1);
    this.live = this.live.filter((d) => {
      if (d.distance < d.path.length) return true;
      if (d.core && d.tier) this.onArrive(d.core, d.tier);
      return false;
    });
    this.clock += dt;
    if (this.following) this.tell(dt);
  }

  private launch(path: Path, tier: Tier | null, core?: Dot["core"], kv = false) {
    if (this.live.length >= MAX_DOTS) return;
    this.live.push({ path, distance: 0, colour: tier ? (kv ? TONES.kv : TONE)[tier] : SUMS, stale: false, core, tier: tier ?? undefined });
  }

  private tell(dt: number) {
    if (!this.followed || this.followed.rest > FOLLOW_REST) {
      if (!this.flows.length) return this.drop();
      const flow = pick(this.flows);
      const from = pick(flow.from);
      const device = { ...from, tier: flow.tier };
      const core = flow.to(from);
      const path = route(device, core, Math.random() * 1.2 - 0.6, Math.random() < 0.5 ? 0 : 1);
      this.followed = { path, tier: flow.tier, ...legsOf(device, core), distance: 0, rest: 0 };
      if (flow.kv !== undefined) this.followed.title = `${flow.kv ? "KV cache" : "Weights"}, read from ${MEMORY[flow.tier]}`;
      this.wire.geometry.dispose();
      this.wire.geometry = new TubeGeometry(new CatmullRomCurve3(path.points, false, "centripetal"), 90, 0.028, 6);
      for (const mesh of [this.wire, this.marker]) mesh.material.color.copy(TONE[flow.tier]);
      this.wire.visible = this.marker.visible = true;
    }
    const f = this.followed;
    const before = f.distance;
    f.distance = Math.min(f.path.length, f.distance + (dt * f.path.length) / FOLLOW_SECONDS);
    if (f.distance === f.path.length) f.rest += dt;
    pointOn(f.path, f.distance, this.marker.position);
    const leg = f.path.corners.findIndex((at, i) => i > 0 && f.distance < at);
    const detail = leg < 0 ? f.legs[f.legs.length - 1] : f.legs[Math.min(leg - 1, f.legs.length - 2)];
    if (!this.tale || before === 0 || this.tale.detail !== detail) this.tale = { at: this.marker.position, title: f.title, detail, tier: f.tier };
  }

  private draw() {
    const place = this.halo.geometry.getAttribute("position");
    const tint = this.halo.geometry.getAttribute("color");
    let halos = 0;
    const shine = (at: Vector3, colour: Color) => {
      place.setXYZ(halos, at.x, at.y, at.z);
      tint.setXYZ(halos++, colour.r, colour.g, colour.b);
    };

    // While one read is followed, the others step back.
    const scale = this.followed ? 0.6 : 1;
    let k = 0;
    for (const dot of this.live) {
      for (let tail = 0; tail < TAIL; tail++) {
        const distance = dot.distance - tail * TAIL_STEP * (dot.stale ? 2 : 1);
        if (distance < 0) break;
        pointOn(dot.path, distance, point);
        const size = scale * (1 - tail / TAIL);
        this.dots.setMatrixAt(k, matrix.makeScale(size, size, size).setPosition(point));
        this.dots.setColorAt(k++, dot.colour);
        if (tail === 0 && !this.followed) shine(point, dot.colour);
      }
    }
    for (const { path, at, seconds, tier } of this.signals) {
      const colour = tier ? TONE[tier] : SUMS;
      const distance = ((this.beat - at) / seconds) * path.length;
      if (distance < 0 || distance > path.length) continue;
      for (let tail = 0; tail < TAIL; tail++) {
        pointOn(path, Math.max(0, distance - tail * TAIL_STEP), point);
        const size = 1.25 * (1 - tail / TAIL);
        this.dots.setMatrixAt(k, matrix.makeScale(size, size, size).setPosition(point));
        this.dots.setColorAt(k++, colour);
        if (tail === 0) shine(point, colour);
      }
    }
    this.dots.count = k;
    this.dots.instanceMatrix.needsUpdate = true;
    this.dots.instanceColor!.needsUpdate = true;
    if (this.followed) shine(this.marker.position, TONE[this.followed.tier]);

    const now = this.clock % this.round;
    let n = 0;
    for (const read of this.timed) {
      const duration = read.ns / NS_PER_SECOND;
      for (let k = 0; k < TRAIL; k++) {
        const u = Math.min(1, Math.max(0, now / duration - k * 0.012));
        const leg = u < 0.5 ? read.out : read.back;
        pointOn(leg, (u < 0.5 ? u * 2 : u * 2 - 1) * leg.length, point);
        const size = 1 - k / TRAIL;
        matrix.makeScale(size, size, size).setPosition(point);
        this.reads.setMatrixAt(n, matrix);
        this.reads.setColorAt(n, TONE[read.tier]);
        if (k === 0) shine(point, TONE[read.tier]);
        n++;
      }
    }
    this.reads.count = n;
    this.reads.instanceMatrix.needsUpdate = true;
    if (this.reads.instanceColor) this.reads.instanceColor.needsUpdate = true;
    this.halo.geometry.setDrawRange(0, halos);
    place.needsUpdate = tint.needsUpdate = true;
  }
}

function softDisc() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d")!;
  const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "rgb(255 255 255 / 1)");
  fade.addColorStop(0.35, "rgb(255 255 255 / 0.45)");
  fade.addColorStop(1, "rgb(255 255 255 / 0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

export const allTiles = (socket: number) =>
  Array.from({ length: TILES }, (_, tile) => ({ socket, tile }));
