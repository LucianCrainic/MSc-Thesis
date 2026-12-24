import { describe as suite, expect, it } from "vitest";
import { initial, type State } from "../state";
import { GIB, MODELS, plan, sum, weightBytes } from "./plan";
import { cellOf, ddrTeam, speed } from "./speed";

const run = (change: Partial<State>): State => ({ ...initial, ...change });

suite("the planner reproduces the plans recorded in the thesis", () => {
  // Section "Placement planner and hybrid mechanism", and chapter 7, 70B on one socket.
  it.each([
    ["2", 32768, 80, 80], ["2", 65536, 80, 56], ["2", 98304, 80, 37], ["2", 130816, 80, 28],
    ["1", 4096, 64, 9], ["1", 32768, 64, 0],
  ] as const)("70B, %s socket(s), %i positions", (sockets, context, weights, kv) => {
    const p = plan(run({ model: "70b", sockets, context, use: "layers" }));
    expect([p.weightLayers, p.kvLayers, p.fits]).toEqual([weights, kv, true]);
  });

  it("refuses the 70B in HBM alone on two sockets, at 73.2 GiB against 56", () => {
    const p = plan(run({ model: "70b", sockets: "2", context: 8192, use: "hbm" }));
    expect(p.fits).toBe(false);
    expect(p.hbm.weights / GIB).toBeCloseTo(34.4, 1);
    expect(p.hbm.packed / GIB).toBeCloseTo(33.9, 1);
    expect(Math.abs(sum(p.hbm) / GIB - 73.2)).toBeLessThan(0.3);
  });

  it("weighs the models as the thesis does", () => {
    // The table counts the input embedding too, which is not read whole for a token.
    const embedding = (m: "8b" | "70b") => MODELS[m].vocab * MODELS[m].dim * 1.0625;
    expect((weightBytes(MODELS["70b"]) + embedding("70b")) / GIB).toBeCloseTo(69.8, 1);
    expect((weightBytes(MODELS["8b"]) + embedding("8b")) / GIB).toBeCloseTo(7.9, 1);
  });

  it("keeps every byte in exactly one place", () => {
    for (const use of ["hbm", "ddr", "layers", "rows"] as const) for (const cluster of ["quad", "snc4"] as const) {
      const p = plan(run({ model: "70b", use, cluster, context: 32768 }));
      expect((p.read.weightsHbm + p.read.weightsDdr) * p.layout.ranks).toBeCloseTo(weightBytes(p.model), -3);
      if (use === "layers" || use === "rows") expect(p.fits).toBe(true);
    }
  });
});

suite("speed", () => {
  it("is a placeholder until a measured cell exists, and says which", () => {
    const s = run({ model: "70b", use: "rows" });
    expect(speed(s, plan(s), {}).source).toBeNull();
    const known = speed(s, plan(s), { [cellOf(s)]: { tokensPerSecond: 5, src: "job 1" } });
    expect(known.source).toBe("job 1");
    expect(known.stretches.reduce((t, x) => t + x.seconds, 0)).toBeCloseTo(1 / 5, 6);
  });

  it("never reads faster than HBM alone", () => {
    for (const ddrCores of [4, 8, 14, 20, 28]) {
      const s = run({ model: "70b", use: "rows", ddrCores });
      for (const x of speed(s, plan(s), {}).stretches) expect(x.hbm + x.ddr).toBeLessThanOrEqual(553.5);
    }
  });

  it("scales the DDR5 cores to the team as the engine does", () => {
    expect([ddrTeam(14, 56), ddrTeam(14, 14), ddrTeam(4, 14)]).toEqual([14, 4, 1]);
  });
});
