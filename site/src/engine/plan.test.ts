import { describe as suite, expect, it } from "vitest";
import { CONTEXT_STOPS, initial, type State } from "../state";
import raw from "../data/engine-results.json";
import { EARLIER, GIB, MODELS, layoutOf, plan, sum, weightBytes } from "./plan";
import { cellOf, ddrTeam, speed } from "./speed";

const run = (change: Partial<State>): State => ({ ...initial, ...change });

suite("the planner reproduces the plans of the thesis's earlier measurements", () => {
  // Section "Placement planner and hybrid mechanism", and chapter 7, 70B on one socket.
  it.each([
    ["2", 32768, 80, 80], ["2", 65536, 80, 56], ["2", 98304, 80, 37], ["2", 130816, 80, 28],
    ["1", 4096, 64, 9], ["1", 32768, 64, 0],
  ] as const)("70B, %s socket(s), %i positions", (sockets, context, weights, kv) => {
    const p = plan(run({ model: "70b", sockets, context, use: "layers" }), EARLIER);
    expect([p.weightLayers, p.kvLayers, p.fits]).toEqual([weights, kv, true]);
  });

  it("refuses the 70B in HBM alone on two sockets, at 73.2 GiB against 56", () => {
    const p = plan(run({ model: "70b", sockets: "2", context: 8192, use: "hbm" }), EARLIER);
    expect(p.fits).toBe(false);
    expect(p.hbm.weights / GIB).toBeCloseTo(34.4, 1);
    expect(p.hbm.packed / GIB).toBeCloseTo(33.9, 1);
    expect(Math.abs(sum(p.hbm) / GIB - 73.2)).toBeLessThan(0.3);
  });

  it("weighs the models as the thesis does", () => {
    // The table counts the input embedding too, which is not read whole for a token.
    const embedding = (m: "8b" | "70b") => MODELS[m].vocab * MODELS[m].dim * 1.0625;
    const weigh = (m: "8b" | "70b") => (weightBytes(MODELS[m], 1, EARLIER) + embedding(m)) / GIB;
    expect(weigh("70b")).toBeCloseTo(69.8, 1);
    expect(weigh("8b")).toBeCloseTo(7.9, 1);
  });

  it("keeps every byte in exactly one place", () => {
    for (const use of ["hbm", "ddr", "layers", "rows"] as const) for (const cluster of ["quad", "snc4"] as const) {
      const p = plan(run({ model: "70b", use, cluster, context: 32768 }));
      expect((p.read.weightsHbm + p.read.weightsDdr) * p.layout.ranks).toBeCloseTo(weightBytes(p.model), -3);
      if (use === "layers" || use === "rows") expect(p.fits).toBe(true);
    }
  });
});

suite("the plan describes the engine that was measured", () => {
  // Bytes per token from the memory counters of the main measurements, 128 tokens after the prompt.
  it.each([
    ["8b", "1", "hbm", 2048, 8.39], ["8b", "1", "hbm", 8192, 9.30], ["8b", "1", "hbm", 32768, 12.51],
    ["8b", "1", "ddr", 65536, 16.93], ["70b", "1", "ddr", 8192, 81.08], ["70b", "2", "layers", 8192, 80.49],
  ] as const)("%s, %s socket(s), %s, %i positions", (model, sockets, use, context, counted) => {
    const p = plan(run({ model, sockets, use, context }));
    const { weightsHbm, weightsDdr, kvHbm, kvDdr } = p.read;
    const read = ((weightsHbm + weightsDdr + kvHbm + kvDdr) * p.layout.ranks) / 1e9;
    expect(Math.abs(read / counted - 1)).toBeLessThan(0.04);
  });

  it("moves the engine's share of the rows to DDR5, for its number of cores", () => {
    // docs/results/packed-split.md of the engine: 27.8% and 20 of 56 cores, 29.1% and 6 of 14.
    for (const [cluster, share, cores] of [["quad", 0.278, 20], ["snc4", 0.291, 6]] as const) {
      const p = plan(run({ model: "70b", use: "rows", cluster, context: 8192 }));
      expect(Math.abs(p.ddrShare - share)).toBeLessThan(0.01);
      expect([ddrTeam(0, p), p.kvLayers, p.fits]).toEqual([cores, 80, true]);
    }
  });

  it("leaves DDR5 alone when everything fits", () => {
    const s = run({ model: "70b", use: "rows", sockets: "2" });
    const p = plan(s);
    expect([p.ddrShare, ddrTeam(0, p), ddrTeam(14, p)]).toEqual([0, 0, 0]);
    expect(speed(s, p)).toEqual(speed({ ...s, use: "layers" }, plan({ ...s, use: "layers" })));
  });
});

suite("speed", () => {
  it("has a state for every measured cell, below its bound", () => {
    const seen = new Set<string>();
    for (const model of ["8b", "70b"] as const) for (const sockets of ["1", "2"] as const) for (const cluster of ["quad", "snc4"] as const) {
      for (const use of ["hbm", "ddr", "layers", "rows"] as const) for (const context of CONTEXT_STOPS[model]) for (const unit of ["domain", "socket"] as const) {
        const s = run({ model, sockets, cluster, use, context, unit });
        const p = plan(s);
        const v = speed(s, p);
        if (!v.source) continue;
        seen.add(cellOf(s));
        expect(p.fits).toBe(true);
        expect(v.tokensPerSecond, cellOf(s)).toBeLessThan(speed(s, p, {}).tokensPerSecond);
      }
    }
    for (const key of Object.keys(raw.cells)) expect(seen).toContain(key);
  });

  it("is a placeholder until a measured cell exists, and says which", () => {
    const s = run({ model: "70b", use: "rows" });
    expect(speed(s, plan(s), {}).source).toBeNull();
    const known = speed(s, plan(s), { [cellOf(s)]: { tokensPerSecond: 5, src: "job 1" } });
    expect(known.source).toBe("job 1");
    expect(known.stretches.reduce((t, x) => t + x.seconds, 0)).toBeCloseTo(1 / 5, 6);
  });

  it("estimates a plan that reads only HBM by the measured rate of HBM alone, and still marks it", () => {
    const at = (use: State["use"]) => { const s = run({ use }); return speed(s, plan(s)); };
    expect(at("hbm").source).not.toBeNull();
    for (const use of ["layers", "rows"] as const) {
      expect(at(use)).toEqual({ ...at("hbm"), source: null });
    }
  });

  it("never reads faster than HBM alone", () => {
    for (const ddrCores of [4, 8, 14, 20, 28]) {
      const s = run({ model: "70b", use: "rows", ddrCores });
      for (const x of speed(s, plan(s), {}).stretches) expect(x.hbm + x.ddr).toBeLessThanOrEqual(553.5);
    }
  });

  it("scales the DDR5 cores to the team as the engine does", () => {
    const team = (cores: number, cluster: State["cluster"]) =>
      ddrTeam(cores, { layout: layoutOf({ sockets: "1", unit: "domain", cluster }), ddrShare: 0.25 });
    expect([team(14, "quad"), team(14, "snc4"), team(4, "snc4")]).toEqual([14, 4, 1]);
  });
});
