import { describe as suite, expect, it } from "vitest";
import raw from "./data/measurements.json";
import { doing, kindOf, moved, ratesOf } from "./live";
import { CORES, coreCentre, hbmCentre } from "./scene/layout";
import { legsOf, pointOn, route, type Device } from "./scene/routes";
import { Vector3 } from "three";
import { targetOf } from "./chapters/hardware";
import { choose, clicked } from "./chapters/processor";
import type { Hit } from "./scene/socket";
import { FANOUT, PARTS_OF_LAYER, flatRatio, wokenBy } from "./chapters/rank";
import { crossingBytes, layoutOf, MODELS } from "./engine/plan";
import { GBS_PER_DOT, MAX_SIGNALS } from "./scene/traffic";
import { CHAPTERS, CONTEXT_STOPS, CORE_STOPS, DDR_CORE_STOPS, GIB_STOPS, OPENING, STEPS, initial, isHardware, type State } from "./state";
import type { View } from "./view";
import { describe } from "./views";

/** Every state a visitor can reach, chapter by chapter. */
function* states(): Generator<State> {
  const models = { model: ["8b", "70b"], context: [...new Set(Object.values(CONTEXT_STOPS).flat())] };
  const options: { [K in State["chapter"]]: Partial<Record<keyof State, readonly unknown[]>> } = {
    processor: { package: ["closed", "open", "layers"], part: ["all", "cores", "tiles", "hbm", "ddr", "bridges"],
      zoom: ["all", "one"], piece: [0, 3, 7, 30, 55] },
    node: { place: ["local", "remote", "both", "interleaved"] },
    memory: { mode: ["flat", "cache"], metric: ["bandwidth", "latency"], tier: ["hbm", "ddr"],
      load: ["idle", "loaded"], cores: CORE_STOPS, gib: GIB_STOPS },
    clustering: { cluster: ["quad", "snc4"], metric: ["bandwidth", "latency"], tier: ["hbm", "ddr"],
      load: ["idle", "loaded"], readers: ["56", "14"] },
    distance: { target: ["own", "d1", "d2", "d3", "remote"], metric: ["bandwidth", "latency"] },
    compare: { config: ["quad", "snc4", "cache"], gib: GIB_STOPS },
    token: { model: ["8b"], phase: ["prompt", "answer"], context: CONTEXT_STOPS["8b"] },
    placement: { ...models, use: ["hbm", "ddr", "layers"] },
    together: { use: ["layers", "rows"], ddrCores: DDR_CORE_STOPS, cluster: ["quad", "snc4"],
      ...models, model: ["70b"] },
    exchange: { sockets: ["1", "2"], model: ["8b", "70b"] },
    ranks: { cluster: ["quad", "snc4"], unit: ["domain", "socket"], sockets: ["1", "2"], use: ["hbm", "ddr"] },
    rank: { step: STEPS, cluster: ["quad", "snc4"], sockets: ["1", "2"] },
    results: { ...models, cluster: ["quad", "snc4"], unit: ["domain", "socket"], sockets: ["1", "2"],
      use: ["hbm", "ddr", "layers", "rows"], ddrCores: [0, 4, 14] },
  };
  for (const { id } of CHAPTERS) {
    let list: State[] = [{ ...initial, chapter: id }];
    for (const [key, values] of Object.entries(options[id])) {
      list = list.flatMap((s) => values!.map((v) => ({ ...s, [key]: v }) as State));
    }
    // As in the page, a model is only shown with contexts it offers.
    yield* list.filter((s) => isHardware(id) || CONTEXT_STOPS[s.model].includes(s.context));
  }
}
const all: [State, View][] = [...states()].map((s) => [s, describe(s)]);
const total = (v: View) => v.scene.flows.reduce((sum, f) => sum + f.gbs, 0);

suite("every reachable state", () => {
  it("has finite numbers, text and sources", () => {
    expect(all.length).toBeGreaterThan(200);
    for (const [, v] of all) {
      for (const f of [...v.scene.flows, ...(v.scene.pass?.stretches ?? v.scene.beats ?? []).flatMap((x) => x.flows)]) {
        expect(f.gbs).toBeGreaterThan(0);
        expect(f.gbs).toBeLessThan(700);
        for (const from of f.from) expect(f.to(from).index).toBeLessThan(CORES);
      }
      for (const r of v.scene.reads) expect(r.ns).toBeGreaterThan(50);
      expect(v.panel.title && v.panel.body && v.panel.finding).toBeTruthy();
      expect(v.panel.sources.length).toBeGreaterThan(0);
      expect(JSON.stringify(v.panel)).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it("names no cluster node", () => {
    for (const [, v] of all) expect(JSON.stringify([v.panel, v.scene.labels])).not.toMatch(/hbm\d\d/);
    expect(JSON.stringify(raw)).not.toMatch(/hbm\d\d/);
  });

  it("says so wherever Quadrant and SNC4 are compared", () => {
    for (const [s, v] of all) {
      if (s.chapter !== "clustering" && s.chapter !== "compare") continue;
      expect(v.panel.note).toMatch(/two different nodes/);
    }
  });

  it("stays short: the picture explains, the text only points", () => {
    const words = (text: string) => text.split(/\s+/).length;
    for (const [, v] of all) {
      expect(words(v.panel.body), v.panel.body).toBeLessThanOrEqual(24);
      expect(words(v.panel.finding), v.panel.finding).toBeLessThanOrEqual(28);
      for (const f of v.panel.facts) expect(words(f.text), f.text).toBeLessThanOrEqual(4);
    }
  });
});

suite("the picture carries the measured rate", () => {
  const values = raw.values;
  it.each([
    ["local", values["quad.hbm.local"]], ["remote", values["quad.hbm.remote"]],
    ["both", values["quad.hbm.both"]], ["interleaved", values["quad.hbm.interleaved"]],
  ] as const)("two sockets, %s", (place, m) => {
    expect(total(describe({ ...initial, chapter: "node", place }))).toBeCloseTo(m.value, 5);
  });

  it("in Cache mode, hits and misses add up to the read rate", () => {
    for (const row of raw.cache) {
      const view = describe({ ...initial, chapter: "memory", mode: "cache", gib: row.gib });
      expect(total(view)).toBeCloseTo(row.lookups, 5);
    }
  });

  it("under SNC4 every request stays on its tile", () => {
    const [flow] = describe({ ...initial, chapter: "clustering", cluster: "snc4" }).scene.flows;
    for (const from of flow.from) for (let i = 0; i < 50; i++) {
      expect(Math.floor(flow.to(from).index / 14)).toBe(from.tile);
    }
  });
});

suite("taking the processor apart", () => {
  const start: State = { ...initial, chapter: "processor" };
  const click = (s: State, hit: Hit | null): State => ({ ...s, ...clicked(s, hit) });
  const core: Hit = { part: "cores", socket: 0, tile: 2, index: 33 };
  const look = (s: State) => describe(s).scene.look(0);

  it("opens by itself when a part is chosen, and lights only that part", () => {
    expect(look(start).lid).toBe(true);
    for (const part of ["cores", "tiles", "hbm", "ddr", "bridges"] as const) {
      const now = look({ ...start, ...choose("part", part) });
      expect(now.lid).toBe(false);
      expect(now.lit(part, 0)).toBe(true);
      expect(now.lit(part === "ddr" ? "hbm" : "ddr", 0)).toBe(false);
    }
  });

  it("goes in with each click and out again", () => {
    const opened = click(start, { part: "lid", socket: 0, tile: 0, index: 0 });
    expect([opened.part, look(opened).lid]).toEqual(["all", false]);
    const cores = click(opened, core);
    expect([cores.part, cores.zoom]).toEqual(["cores", "all"]);
    const inside = click(cores, core);
    expect(look(inside).inside).toEqual({ part: "cores", index: 33 });
    expect(describe(inside).trail!.steps.map((x) => x.label)).toEqual(["Processor", "Cores", "Core 33"]);
    // From one piece straight to a piece of another kind.
    expect(look(click(inside, { part: "hbm", socket: 0, tile: 1, index: 1 })).inside).toEqual({ part: "hbm", index: 1 });
    expect(click(cores, { part: "tiles", socket: 0, tile: 2, index: 2 })).toEqual(cores);
    const out = click(click(inside, null), null);
    expect([out.part, out.zoom, look(out).lid]).toEqual(["all", "all", false]);
    expect(click(out, null)).toEqual(out);
  });

  it("raises one piece and leaves its neighbours in place", () => {
    const one = look({ ...start, part: "ddr", zoom: "one", piece: 5 });
    expect(one.raise("ddr", 5, 0)).toBeGreaterThan(0);
    expect(one.raise("ddr", 4, 0)).toBe(0);
  });
});

suite("the engine part", () => {
  const engine = all.filter(([s]) => !isHardware(s.chapter));

  it("marks every speed that is not measured, and only those", () => {
    let measured = 0;
    for (const [s, v] of engine) {
      const speeds = [...v.panel.stats.filter((x) => x.unit === "tokens/s").map((x) => x.placeholder),
        ...v.panel.controls.flatMap((c) => (c.kind === "bars" ? c.options.filter((o) => o.amount).map((o) => o.placeholder) : []))];
      if (!speeds.length || s.chapter === "rank") continue;
      const cited = v.panel.sources.some((x) => x.includes("main measurements"));
      if (speeds.some(Boolean)) expect(v.panel.placeholder).toMatch(/placeholder/);
      if (v.scene.pass?.msPerSecond && !v.scene.pass.placeholder) expect(cited).toBe(true);
      if (speeds.every((x) => !x)) measured++;
    }
    expect(measured).toBeGreaterThan(0);
  });

  it("opens every chapter with a speed on a measured one, except where the thesis has none", () => {
    for (const { id, part } of CHAPTERS) {
      const { pass } = describe({ ...initial, ...OPENING[id], chapter: id }).scene;
      if (part === "engine" && pass) expect([id, !!pass.placeholder]).toEqual([id, id === "together"]);
    }
  });

  it("covers every layer once per token, in order", () => {
    for (const [, v] of engine) {
      if (!v.scene.pass) continue;
      const { stretches } = v.scene.pass;
      expect(stretches[0].from).toBe(0);
      expect(stretches.at(-1)!.to).toBe(v.scene.deck!.layers);
      stretches.slice(1).forEach((x, i) => expect(x.from).toBe(stretches[i].to));
    }
  });

  it("runs nothing when a plan is refused", () => {
    const refused = describe({ ...initial, chapter: "placement", model: "70b", use: "hbm" });
    expect(refused.scene.pass).toBeUndefined();
    expect(refused.panel.finding).toMatch(/refuses to start/);
  });

  it("gives the row split's two groups different cores", () => {
    for (const cluster of ["quad", "snc4"] as const) {
      const [x] = describe({ ...initial, chapter: "together", model: "70b", use: "rows", cluster }).scene.pass!.stretches;
      const cores = x.cores(0);
      for (const f of x.flows) for (const from of f.from) for (let i = 0; i < 40; i++) {
        expect(cores(f.to(from).index)).toBe(f.tier);
      }
    }
  });
});

suite("weights and KV cache", () => {
  const view = (change: Partial<State>) => describe({ ...initial, chapter: "placement", ...change });
  const holds = (change: Partial<State>) => view(change).scene.look(0).holds!;

  it("are shown in the memory that holds them", () => {
    expect(holds({ use: "hbm" }).hbm.slice(0, 3)).toEqual(["weights", "kv", "rest"]);
    expect(holds({ use: "hbm" }).ddr.every((x) => x === null)).toBe(true);
    expect(holds({ use: "ddr" }).hbm.every((x) => x === null)).toBe(true);
    // The 70B with a long text: the KV cache of a few layers fills the gap beside the weights, the rest has left HBM.
    const long = holds({ model: "70b", use: "layers", context: 65536 });
    expect(long.hbm.filter((x) => x === "kv").length).toBeLessThanOrEqual(1);
    expect(long.ddr).toContain("kv");
  });

  it("have their own traffic, in the proportion of the bytes read", () => {
    const { flows } = view({ use: "hbm", context: 32768 }).scene.pass!.stretches[0];
    const [weights, kv] = [false, true].map((k) => flows.find((f) => f.kv === k)!.gbs);
    // 7.8 GiB of weights, 4 GiB of KV cache.
    expect(kv / weights).toBeCloseTo(4 / 7.8, 1);
  });

  it("agree between the layers, the labels and the plan", () => {
    const { scene } = view({ model: "70b", use: "layers" });
    const inDdr = Array.from({ length: 80 }, (_, i) => scene.deck!.state(i)).filter((x) => x === 1).length;
    expect(scene.labels.find((l) => l.id === "kv-ddr")!.detail).toBe(`${inDdr} of 80 layers`);
  });
});

suite("live information", () => {
  const none = { hbm: 0, ddr: 0 };
  const stack = { part: "hbm", socket: 0, tile: 0, index: 0 } as const;

  it("counts at the measured rate", () => {
    const { scene } = describe({ ...initial, chapter: "clustering" });
    expect(ratesOf(scene)).toEqual([{ tier: "hbm", gbs: raw.values["quad.hbm.read56"].value }]);
    expect(moved(553, 1)).toBe("553 GB");
    expect(moved(553, 4)).toBe("2.21 TB");
  });

  it("gives each stack its share, and says when a memory rests", () => {
    const { scene } = describe({ ...initial, chapter: "clustering" });
    const all = raw.values["quad.hbm.read56"].value;
    expect(doing(scene, stack, none)).toBe(`Now: about ${Math.round(all / 4)} GB/s, an even share of ${Math.round(all)}`);
    expect(doing(scene, { ...stack, part: "ddr" }, none)).toBe("Now: not read");
  });

  it("never states a memory rate for the engine, whose traffic is derived", () => {
    for (const [, v] of all) {
      if (kindOf(v.scene) !== "pass") continue;
      for (const part of ["hbm", "ddr"] as const) expect(doing(v.scene, { ...stack, part }, none) ?? "").not.toMatch(/GB\/s/);
    }
  });

  it("tells one step for every leg of a followed read", () => {
    for (const tier of ["hbm", "ddr"] as const) for (const socket of [0, 1]) for (const tile of [0, 1, 2, 3]) {
      const device: Device = { tier, socket, tile };
      const core = { socket: 0, index: 20 };
      const path = route(device, core);
      expect(legsOf(device, core).legs).toHaveLength(path.corners.length);
      expect(path.corners.every((at, i) => i === 0 || at > path.corners[i - 1])).toBe(true);
      expect(path.corners.at(-1)).toBeCloseTo(path.length, 9);
      expect(pointOn(path, path.length, new Vector3()).distanceTo(path.points.at(-1)!)).toBeLessThan(1e-9);
    }
  });
});

suite("layout", () => {
  it("gives 56 cores distinct places and routes that end on them", () => {
    const seen = new Set<string>();
    for (let i = 0; i < CORES; i++) {
      const c = coreCentre(0, i);
      seen.add(`${c.x.toFixed(3)},${c.z.toFixed(3)}`);
      const end = route({ tier: "hbm", socket: 1, tile: 3 }, { socket: 0, index: i }).points.at(-1)!;
      expect(Math.hypot(end.x - c.x, end.z - c.z)).toBeLessThan(1e-9);
    }
    expect(seen.size).toBe(CORES);
  });

  it("maps a clicked stack to the target drawn there", () => {
    for (const tile of [0, 1, 2, 3]) {
      const view = describe({ ...initial, chapter: "distance", target: targetOf(0, tile) });
      expect(view.scene.flows[0].from[0]).toEqual({ socket: 0, tile });
      expect(hbmCentre(0, tile).x).toBeLessThan(0);
    }
  });
});

suite("inside a rank", () => {
  const views = all.filter(([s]) => s.chapter === "rank");
  const ranksOf = (s: State) => layoutOf({ ...s, unit: "domain" });
  const socketAt = (x: number) => (x < 0 ? 0 : 1);
  const beats = (change: Partial<State>) => describe({ ...initial, chapter: "rank", cluster: "snc4", sockets: "2", ...change }).scene.beats!;

  it("wakes every thread once, through the heads of the groups", () => {
    for (const [s, v] of views) {
      if (s.step !== "wake") continue;
      const { coresPerRank } = ranksOf(s);
      const hops = v.scene.beats!.map((b) => b.signals.length);
      expect(hops.reduce((a, b) => a + b)).toBe(coresPerRank - 1);
      for (let t = 1; t < coresPerRank; t++) expect(wokenBy(t) % FANOUT).toBe(0);
    }
    expect([1, 8, 9, 13, 16, 17].map(wokenBy)).toEqual([0, 0, 8, 8, 0, 16]);
  });

  it("uses the UPI links only to add up, and only with two sockets", () => {
    for (const [s, v] of views) for (const b of v.scene.beats!) {
      const crosses = b.signals.some((x) => socketAt(x.path.points[0].x) !== socketAt(x.path.points.at(-1)!.x));
      expect(crosses).toBe(b.upi);
      if (b.upi) expect([PARTS_OF_LAYER[b.part].meets, s.sockets]).toEqual([true, "2"]);
      // Weights and KV cache never leave their socket, nor their domain.
      for (const f of b.flows) for (const from of f.from) for (let i = 0; i < 20; i++) {
        const to = f.to(from);
        expect(to.socket).toBe(from.socket);
        if (s.cluster === "snc4") expect(Math.floor(to.index / 14)).toBe(from.tile);
      }
    }
  });

  it("crosses twice in a whole layer", () => {
    expect(beats({ step: "layer" }).filter((b) => b.upi).map((b) => PARTS_OF_LAYER[b.part].name)).toEqual(["Add up", "Add up"]);
    expect(beats({ step: "layer", sockets: "1" }).some((b) => b.upi)).toBe(false);
  });

  it("ends every layer with the complete sum on every rank", () => {
    for (const [s, v] of views) {
      if (s.step !== "layer") continue;
      const l = ranksOf(s);
      const last = v.scene.beats!.at(-1)!;
      for (let r = 0; r < l.ranks; r++) for (let j = 0; j < l.perSocket; j++) expect(last.sums(r, j)).toBe(1);
    }
  });

  it("never loses a partial sum on the way", () => {
    // From the moment a rank has written its part, a slice only gains.
    for (const step of ["socket", "upi", "copy"] as const) {
      const list = beats({ step });
      for (let r = 0; r < 8; r++) for (let j = 0; j < 4; j++) {
        list.slice(1).forEach((b, i) => expect(b.sums(r, j)).toBeGreaterThanOrEqual(list[i].sums(r, j)));
      }
    }
    expect(beats({ step: "socket" }).at(-1)!.sums(5, 1)).toBe(4 / 8);
    expect(beats({ step: "upi" }).at(-1)!.sums(5, 1)).toBe(1);
    expect(beats({ step: "upi" }).at(-1)!.sums(5, 0)).toBe(1 / 8);
  });

  it("agrees with the engine's own arithmetic", () => {
    // docs/research/snc4-design.md, section 4.4: 32 KiB per reduction, against 512 KiB with every rank reading all partials.
    expect(crossingBytes(MODELS["8b"]) / (2 * MODELS["8b"].layers)).toBe(32 * 1024);
    expect(flatRatio(layoutOf({ sockets: "2", cluster: "snc4", unit: "domain" }))).toBe(16);
  });

  it("fits its messages into the picture and into their beats", () => {
    for (const [, v] of views) {
      expect(v.scene.beats!.some((b) => b.still)).toBe(true);
      for (const b of v.scene.beats!) {
        expect(b.signals.length).toBeLessThanOrEqual(MAX_SIGNALS);
        for (const x of b.signals) expect(x.at + x.seconds).toBeLessThanOrEqual(b.seconds + 1e-9);
        expect(b.flows.every((f) => f.gbs > GBS_PER_DOT)).toBe(true);
      }
    }
  });
});
