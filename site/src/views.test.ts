import { describe as suite, expect, it } from "vitest";
import raw from "./data/measurements.json";
import { CORES, coreCentre, hbmCentre } from "./scene/layout";
import { route } from "./scene/routes";
import { targetOf } from "./chapters/hardware";
import { CHAPTERS, CONTEXT_STOPS, CORE_STOPS, DDR_CORE_STOPS, GIB_STOPS, initial, isHardware, type State } from "./state";
import type { View } from "./view";
import { describe } from "./views";

/** Every state a visitor can reach, chapter by chapter. */
function* states(): Generator<State> {
  const models = { model: ["8b", "70b"], context: [...new Set(Object.values(CONTEXT_STOPS).flat())] };
  const options: { [K in State["chapter"]]: Partial<Record<keyof State, readonly unknown[]>> } = {
    processor: { open: [0, 40, 70, 100], part: ["all", "cores", "tiles", "hbm", "ddr", "bridges"] },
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
    results: { ...models, cluster: ["quad", "snc4"], unit: ["domain", "socket"], sockets: ["1", "2"],
      use: ["hbm", "ddr", "layers", "rows"], ddrCores: [4, 14] },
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
      for (const f of [...v.scene.flows, ...(v.scene.pass?.stretches.flatMap((x) => x.flows) ?? [])]) {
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
      // The full sentence is folded away, so the short form has to be in sight.
      expect(v.panel.facts.some((f) => f.warn && /different nodes/.test(f.text))).toBe(true);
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

suite("the engine part", () => {
  const engine = all.filter(([s]) => !isHardware(s.chapter));

  it("marks every speed as a placeholder while nothing is measured", () => {
    for (const [, v] of engine) {
      const speeds = [...v.panel.stats.filter((x) => x.unit === "tokens/s").map((x) => x.placeholder),
        ...v.panel.controls.flatMap((c) => (c.kind === "bars" ? c.options.map((o) => o.placeholder) : []))];
      expect(speeds.every(Boolean)).toBe(true);
      if (speeds.length && v.scene.pass) expect(v.panel.placeholder).toMatch(/placeholder/);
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
