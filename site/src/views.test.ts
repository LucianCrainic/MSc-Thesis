import { describe as suite, expect, it } from "vitest";
import raw from "./data/measurements.json";
import { doing, kindOf, moved, ratesOf } from "./live";
import { CORES, coreCentre, hbmCentre } from "./scene/layout";
import { legsOf, pointOn, route, type Device } from "./scene/routes";
import { Vector3 } from "three";
import live from "./data/live-run.json";
import results from "./data/engine-results.json";
import { cut, meaningOf } from "./ui/words";
import { stepsOf } from "./scene/stage";
import { waiting } from "./ui/lanes";
import { targetOf } from "./chapters/hardware";
import { choose, clicked } from "./chapters/processor";
import type { Hit } from "./scene/socket";
import { FANOUT, PARTS_OF_LAYER, flatRatio, wokenBy } from "./chapters/rank";
import { crossingBytes, layoutOf, MODELS } from "./engine/plan";
import { GBS_PER_DOT, MAX_SIGNALS } from "./scene/traffic";
import { CHAPTERS, CONTEXT_STOPS, CORE_STOPS, GIB_STOPS, OPENING, STEPS, initial, ROUTE, isDeep, isHardware, type State } from "./state";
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
    kv: { kept: ["yes", "no"] },
    load: { loader: ["engine", "plain"] },
    race: { race: ["tier", "topology", "capacity", "engine"], phase: ["prompt", "answer"], sockets: ["1", "2"] },
    start: {},
    writing: {},
    rule: { spill: ["none", "kv", "weights"] },
    summary: {},
    placement: { ...models, use: ["hbm", "ddr", "layers"] },
    together: { use: ["layers", "rows"], ...models, model: ["70b"] },
    exchange: { sockets: ["1", "2"], model: ["8b", "70b"] },
    ranks: { cluster: ["quad", "snc4"], unit: ["domain", "socket"], sockets: ["1", "2"], use: ["hbm", "ddr"] },
    rank: { step: STEPS, cluster: ["quad", "snc4"], sockets: ["1", "2"] },
    results: { ...models, cluster: ["quad", "snc4"], unit: ["domain", "socket"], sockets: ["1", "2"],
      use: ["hbm", "ddr", "layers", "rows"] },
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
  it("has finite numbers and text", () => {
    expect(all.length).toBeGreaterThan(200);
    for (const [, v] of all) {
      for (const f of [...v.scene.flows, ...(v.scene.pass?.stretches ?? v.scene.beats ?? []).flatMap((x) => x.flows)]) {
        expect(f.gbs).toBeGreaterThan(0);
        expect(f.gbs).toBeLessThan(700);
        for (const from of f.from) expect(f.to(from).index).toBeLessThan(CORES);
      }
      for (const r of v.scene.reads) expect(r.ns).toBeGreaterThan(50);
      expect(v.panel.title && v.panel.body && v.panel.finding).toBeTruthy();
      expect(JSON.stringify(v.panel)).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it("names no cluster node", () => {
    for (const [, v] of all) expect(JSON.stringify([v.panel, v.scene.labels])).not.toMatch(/hbm\d\d/);
    expect(JSON.stringify(raw)).not.toMatch(/hbm\d\d/);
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
    ["local", values["quad.hbm.read56"]], ["remote", values["quad.hbm.remote"]],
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
      if (speeds.some(Boolean) || v.scene.pass?.placeholder) expect(v.panel.placeholder).toBe(true);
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

suite("scripts that a visitor plays step by step", () => {
  const scripted = all.filter(([, v]) => v.scene.beats);

  it("have steps, a still picture and short captions", () => {
    for (const [, v] of scripted) {
      const beats = v.scene.beats!;
      expect(stepsOf(beats)[0]).toBe(0);
      expect(beats.some((b) => b.still)).toBe(true);
      for (const b of beats) {
        expect(b.caption.split(" ").length, b.caption).toBeLessThanOrEqual(18);
        for (const x of b.signals) expect(x.at + x.seconds).toBeLessThanOrEqual(b.seconds + 1e-9);
      }
    }
  });

  it("belong to the parts named on their timeline, in order, and never to a skipped one", () => {
    for (const [s, v] of scripted) {
      const { script, beats } = v.scene;
      if (!script) continue;
      beats!.forEach((b, i) => {
        expect(script[b.part].skipped ?? false).toBe(false);
        if (i && s.chapter !== "rank") expect(b.part).toBeGreaterThanOrEqual(beats![i - 1].part);
      });
    }
  });
});

suite("the KV cache", () => {
  const frames = (kept: State["kept"]) => describe({ ...initial, chapter: "kv", kept }).scene.beats!.map((b) => b.frame!);

  it("adds one card per word, and none for the last", () => {
    const last = frames("yes").at(-1)!;
    expect([last.words, last.cards, last.made]).toEqual([9, 8, 8]);
  });

  it("without it, works out every card again", () => {
    expect(frames("no").at(-1)!.made).toBe(5 + 6 + 7 + 8);
  });

  it("looks back at the same cards either way, the word's own included", () => {
    const seen = (kept: State["kept"]) => frames(kept).filter((f) => f.looking !== null).map((f) => [f.looking, f.cards]);
    expect(seen("yes")).toEqual([[5, 6], [6, 7], [7, 8]]);
    expect(seen("no")).toEqual(seen("yes"));
  });
});

suite("loading", () => {
  const beats = (loader: State["loader"]) => describe({ ...initial, chapter: "load", loader }).scene.beats!;
  const layers = (b: { deck?: { weights: (i: number) => number | null } }) => Array.from({ length: 32 }, (_, i) => b.deck!.weights(i));

  it("binds before the first write and checks after the last", () => {
    const list = beats("engine");
    const bound = list.findIndex((b) => b.deck!.bound);
    const written = list.findIndex((b) => b.signals.length);
    const checked = list.findIndex((b) => b.sweep);
    expect(bound).toBeLessThan(written);
    expect(layers(list[bound]).every((x) => x === null)).toBe(true);
    expect(layers(list[checked]).every((x) => x === 0)).toBe(true);
  });

  it("ends in DDR5 when nobody binds", () => {
    const list = beats("plain");
    expect(list.some((b) => b.deck!.bound || b.sweep)).toBe(false);
    expect(layers(list.at(-1)!).every((x) => x === 1)).toBe(true);
    expect(list.at(-1)!.holds!.hbm.every((x) => x === null)).toBe(true);
  });
});

suite("the race", () => {
  const { race } = results;
  const view = (change: Partial<State>) => describe({ ...initial, chapter: "race", ...change });

  it("shows the values printed in the thesis", () => {
    // Tables of Chapter 6: the 8B model by placement, Quadrant against SNC4, and all metrics for one request.
    const printed = { "8b-1s-hbm": [1.41, 52.9], "8b-1s-cache": [1.42, 47.1], "8b-1s-ddr": [1.46, 28.1], "8b-1s-snc4": [1.45, 66.1],
      "8b-2s-hbm": [0.81, 95.8], "8b-2s-snc4": [0.86, 115.9], "vllm-8b-1s-hbm": [0.62, 40.6], "llamacpp-8b-1s-hbm": [4.52, 40.7] };
    for (const [key, [read, write]] of Object.entries(printed)) {
      const x = race[key as keyof typeof race];
      expect([key, x.readSeconds.toFixed(2), x.tokensPerSecond.toFixed(1)]).toEqual([key, read.toFixed(2), write.toFixed(1)]);
    }
    expect([race["70b-1s-both"], race["70b-1s-ddr"]].map((x) => x.tokensPerSecond.toFixed(2))).toEqual(["6.19", "3.16"]);
  });

  it("lets every runner finish at its measured speed", () => {
    for (const [, v] of all) {
      const { board, beats } = v.scene;
      if (board?.kind !== "race") continue;
      const slowest = Math.max(...board.runners.map((r) => r.seconds));
      expect(beats![0].seconds * board.haste).toBeCloseTo(slowest, 9);
      expect(beats![0].seconds).toBeLessThanOrEqual(8);
      expect(board.runners.filter((r) => r.first)).toHaveLength(1);
    }
    expect(view({ race: "tier", phase: "answer" }).scene.board).toMatchObject({ haste: 1 });
  });

  it("calls a tie only what the thesis calls one", () => {
    // Below 11 % in the time to first token (sec:method-differences).
    for (const keys of [["8b-1s-hbm", "8b-1s-cache", "8b-1s-ddr"], ["70b-1s-both", "70b-1s-cache", "70b-1s-ddr"]] as const) {
      const waits = keys.map((k) => race[k].readSeconds);
      expect(Math.max(...waits) / Math.min(...waits)).toBeLessThan(1.11);
    }
  });
});

suite("one token as time", () => {
  const scene = (change: Partial<State>) => describe({ ...initial, ...OPENING.together, chapter: "together", ...change }).scene;

  it("keeps every span within the token, and the slower way sets the scale", () => {
    const ends = (["layers", "rows"] as const).map((use) => {
      const { spans, end } = scene({ use }).lanes!;
      for (const list of Object.values(spans)) list.forEach(([a, b], i) => {
        expect(b).toBeGreaterThan(a);
        expect(b).toBeLessThanOrEqual(end + 1e-9);
        if (i) expect(a).toBeGreaterThanOrEqual(list[i - 1][1]);
      });
      return end;
    });
    expect(Math.max(...ends)).toBeCloseTo(1, 9);
    expect(ends[1]).toBeLessThan(ends[0]);
  });

  it("never reads both memories at once when whole layers move", () => {
    const { hbm, ddr } = scene({ use: "layers" }).lanes!.spans;
    for (const [a, b] of hbm) for (const [c, d] of ddr) expect(Math.min(b, d) - Math.max(a, c)).toBeLessThan(1e-9);
  });

  it("has one memory wait in turn with whole layers, and none with rows", () => {
    const layers = scene({ use: "layers" }).lanes!;
    expect([waiting(layers, 0, 0.1), waiting(layers, 0.9, 1)]).toEqual([["ddr"], ["hbm"]]);
    const rows = scene({ use: "rows" }).lanes!;
    expect(waiting(rows, 0, rows.end)).toEqual([]);
  });
});

suite("the way through the site", () => {
  it("starts with the question, ends with something to try, and stays short", () => {
    expect([ROUTE[0], ROUTE.at(-1)]).toEqual(["start", "results"]);
    expect(ROUTE.length).toBeLessThanOrEqual(15);
    expect(ROUTE.some(isDeep)).toBe(false);
  });

  it("lists the deeper chapters after the main ones of their part", () => {
    CHAPTERS.forEach((c, i) => {
      const next = CHAPTERS[i + 1];
      if (next?.part === c.part && isDeep(c.id)) expect(isDeep(next.id)).toBe(true);
    });
  });

  it("keeps the main route easy: three choices at most on a page of the engine", () => {
    for (const [s, v] of all) {
      if (isHardware(s.chapter) || isDeep(s.chapter) || s.chapter === "results") continue;
      expect(v.panel.controls.length, s.chapter).toBeLessThanOrEqual(3);
    }
  });
});

suite("the questions, the answers and the rule", () => {
  const cards = (chapter: "start" | "summary") => {
    const { board } = describe({ ...initial, chapter }).scene;
    return board?.kind === "cards" ? board.cards : [];
  };

  it("answers in the summary what the start asks, in the same order", () => {
    expect(cards("summary").map((c) => c.race)).toEqual(cards("start").map((c) => c.race));
    expect(cards("start").every((c) => !c.value) && cards("summary").every((c) => c.value)).toBe(true);
    // Chapter 8: about 1.9 (8B, one Quadrant socket, short context) and 1.95 to 2.05 (70B, split against DDR5).
    expect(cards("summary").map((c) => c.value)).toEqual(["1.9×", "2.2×", "2.0×"]);
  });

  it("fills HBM first in every case of the rule", () => {
    const shares = (spill: State["spill"]) => {
      const { board } = describe({ ...initial, chapter: "rule", spill }).scene;
      return board?.kind === "rule" ? board.shares : { weights: [], kv: [] };
    };
    const whole = (list: number[]) => list.length > 0 && list.every((x) => x === 1);
    expect([whole(shares("none").weights), whole(shares("none").kv)]).toEqual([true, true]);
    expect([whole(shares("kv").weights), whole(shares("kv").kv)]).toEqual([false, true]);
    expect([whole(shares("weights").weights), whole(shares("weights").kv)]).toEqual([false, true]);
    expect(shares("weights").weights.every((x) => x > 0.5 && x < 1)).toBe(true);
    expect(shares("kv").weights.every((x) => x > 0.5 && x < 1)).toBe(true);
  });

  it("shows the second socket as the thesis does: a gain for two engines, a loss for the third", () => {
    const { race } = results;
    const gain = (a: keyof typeof race, b: keyof typeof race) => race[a].tokensPerSecond / race[b].tokensPerSecond;
    expect(gain("8b-2s-hbm", "8b-1s-hbm")).toBeGreaterThan(1.6);
    expect(gain("vllm-8b-2s-hbm", "vllm-8b-1s-hbm")).toBeGreaterThan(1.2);
    expect(gain("llamacpp-8b-2s-hbm", "llamacpp-8b-1s-hbm")).toBeCloseTo(0.5, 1);
  });

  it("shows a socket rank under SNC4 as slower than Quadrant", () => {
    const speeds = (change: Partial<State>) => {
      const v = describe({ ...initial, ...OPENING.ranks, chapter: "ranks", ...change });
      const x = v.panel.stats.find((stat) => stat.unit === "tokens/s")!;
      expect(x.placeholder).toBe(false);
      return Number(x.value);
    };
    for (const sockets of ["1", "2"] as const) {
      expect(speeds({ cluster: "snc4", unit: "socket", sockets })).toBeLessThan(speeds({ cluster: "quad", sockets }));
    }
  });
});

suite("the recorded text", () => {
  it("is timed token by token, at the speeds of the race", () => {
    for (const [run, key] of [["both", "70b-1s-both"], ["ddr", "70b-1s-ddr"]] as const) {
      const { times } = live.runs[run];
      expect(times).toHaveLength(live.pieces.length);
      times.forEach((t, i) => { if (i) expect(t).toBeGreaterThan(times[i - 1]); });
      expect((times.length - 1) / times.at(-1)!).toBeCloseTo(results.race[key].tokensPerSecond, 1);
    }
    expect(JSON.stringify(live)).not.toMatch(/hbm\d\d/);
  });
});

suite("words that can be explained", () => {
  it("cuts a text without losing any of it, and marks each word once", () => {
    for (const [, v] of all) {
      const parts = cut(v.panel.body);
      expect(parts.map((p) => p.text).join("")).toBe(v.panel.body);
      const marked = parts.filter((p) => p.meaning).map((p) => p.meaning);
      expect(new Set(marked).size).toBe(marked.length);
      expect(marked.length).toBeLessThanOrEqual(3);
    }
    expect(meaningOf("KV cache")).toMatch(/remembers/);
    expect(meaningOf("ranks")).toBe(meaningOf("Rank"));
  });
});
