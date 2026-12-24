/**
 * Moving requests.  Two readings, both measured:
 *  - streams: dots leave memory at one dot per second for every 5 GB/s;
 *  - timed reads: one request travels to memory and back in its measured latency,
 *    slowed so that 100 ns last one second.
 */
import { Color, InstancedMesh, Matrix4, MeshBasicMaterial, SphereGeometry, Vector3 } from "three";
import { COLOURS } from "../palette";
import { TILES } from "./layout";
import { installRoute, pointOn, reversed, route, sumsRoute, type Device, type Path, type Tier } from "./routes";

export const GBS_PER_DOT = 5;
export const NS_PER_SECOND = 100;

export interface Flow {
  gbs: number;
  tier: Tier;
  /** Devices the data come from, chosen evenly. */
  from: { socket: number; tile: number }[];
  /** Cores that read, given the device that answers. */
  to: (from: { socket: number; tile: number }) => { socket: number; index: number };
  /** Cache mode: every missed line is also installed in HBM. */
  install?: boolean;
}

/** Partial sums between two ranks.  Far too few bytes for the scale of the streams: drawn for the path, not the rate. */
export interface Exchange {
  perSecond: number;
  pair: () => [{ socket: number; index: number }, { socket: number; index: number }];
}

export interface TimedRead { ns: number; device: Device; core: { socket: number; index: number } }

interface Dot { path: Path; distance: number; colour: Color; stale: boolean }

const MAX_DOTS = 900;
const SPEED = 2.8;
const TRAIL = 9;
const MAX_READS = 5;
const TONE: Record<Tier, Color> = {
  hbm: new Color(COLOURS.hbm).lerp(new Color("#ff8a1a"), 0.55),
  ddr: new Color(COLOURS.ddr).lerp(new Color("#2f86f0"), 0.5),
};

const SUMS = new Color(COLOURS.sums);

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const matrix = new Matrix4();
const point = new Vector3();

export class Traffic {
  readonly dots: InstancedMesh;
  readonly reads: InstancedMesh;
  private live: Dot[] = [];
  private flows: Flow[] = [];
  private due: number[] = [];
  private exchange: Exchange | null = null;
  private dueSums = 0;
  private timed: { ns: number; out: Path; back: Path; tier: Tier }[] = [];
  private clock = 0;

  constructor() {
    const material = new MeshBasicMaterial({ toneMapped: false });
    this.dots = new InstancedMesh(new SphereGeometry(0.066, 10, 8), material, MAX_DOTS);
    this.reads = new InstancedMesh(new SphereGeometry(0.15, 16, 12), material.clone(), MAX_READS * TRAIL);
    for (const mesh of [this.dots, this.reads]) {
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.setColorAt(0, TONE.hbm);
    }
  }

  get active() {
    return this.live.length > 0 || this.flows.length > 0 || this.exchange !== null || this.timed.length > 0;
  }

  set(flows: Flow[], reads: TimedRead[], exchange: Exchange | null = null) {
    for (const dot of this.live) dot.stale = true;
    this.stream(flows);
    this.exchange = exchange;
    this.timed = reads.slice(0, MAX_READS).map((r) => {
      const back = route(r.device, r.core);
      return { ns: r.ns, out: reversed(back), back, tier: r.device.tier };
    });
    this.clock = 0;
  }

  /** New streams while the old requests finish at their own pace: the next stretch of the same token. */
  stream(flows: Flow[]) {
    this.flows = flows;
    this.due = flows.map(() => 0);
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
        this.launch(path, TONE[flow.tier]);
        if (flow.install) this.launch(installRoute(from.socket, from.tile, spread), TONE[flow.tier]);
      }
    });
    if (this.exchange) {
      this.dueSums += dt * this.exchange.perSecond;
      while (this.dueSums >= 1) {
        this.dueSums -= 1;
        const [from, to] = this.exchange.pair();
        this.launch(sumsRoute(from, to, Math.random() * 2 - 1), SUMS);
      }
    }
    for (const dot of this.live) dot.distance += dt * SPEED * (dot.stale ? 3 : 1);
    this.live = this.live.filter((d) => d.distance < d.path.length);
    this.clock += dt;
  }

  private launch(path: Path, colour: Color) {
    if (this.live.length < MAX_DOTS) this.live.push({ path, distance: 0, colour, stale: false });
  }

  private draw() {
    this.live.forEach((dot, i) => {
      pointOn(dot.path, dot.distance, point);
      this.dots.setMatrixAt(i, matrix.makeTranslation(point.x, point.y, point.z));
      this.dots.setColorAt(i, dot.colour);
    });
    this.dots.count = this.live.length;
    this.dots.instanceMatrix.needsUpdate = true;
    this.dots.instanceColor!.needsUpdate = true;

    // All reads start together; the next round waits for the slowest.
    const slowest = Math.max(0, ...this.timed.map((t) => t.ns)) / NS_PER_SECOND;
    const now = this.clock % (slowest + 0.9);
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
        n++;
      }
    }
    this.reads.count = n;
    this.reads.instanceMatrix.needsUpdate = true;
    if (this.reads.instanceColor) this.reads.instanceColor.needsUpdate = true;
  }
}

export const allTiles = (socket: number) =>
  Array.from({ length: TILES }, (_, tile) => ({ socket, tile }));
