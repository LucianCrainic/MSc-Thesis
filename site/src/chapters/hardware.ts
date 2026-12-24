/** Part 1, the hardware: what each state shows and says.  Pure functions of the state. */
import { Box3, Vector3 } from "three";
import { PEAK, at, cache, curves, measured, printed, whole, type Key } from "../data";
import { COLUMN_BASE, COLUMN_SCALE, columnX } from "../scene/domains";
import {
  CORES, CORES_PER_TILE, DIMM, HBM_TOP, coreCentre, dimmCentre, hbmCentre, sideX, sideZ, tileCentre,
} from "../scene/layout";
import type { Tier } from "../scene/routes";
import type { Label } from "../scene/stage";
import { allTiles, type Flow, type TimedRead } from "../scene/traffic";
import type { IconName } from "../ui/icons";
import { CORE_STOPS, GIB_STOPS, type HardwareId, type State } from "../state";
import {
  BOTH_SOCKETS, MAP, ONE_SOCKET, S0, THREE_QUARTER, V, anyOf, base, idleLook, pick, range, reading, src,
  FLAT, ONE, QUADRANT, type Control, type Fact, type Stat, type View,
} from "../view";

/* ---- 1. The processor ---------------------------------------------------------- */

const PARTS: Record<State["part"], { label: string; icon: IconName; text: string; note?: string; stats: Stat[] }> = {
  all: {
    label: "Everything", icon: "everything",
    text: "56 cores and two memories: high-bandwidth memory (HBM) inside the package, and DDR5 on the board with eight "
      + "times the space.",
    stats: [
      { label: "Cores", value: "56", unit: "", icon: "cores" },
      { label: "HBM", value: "64", unit: "GiB", tone: "hbm" },
      { label: "DDR5", value: "512", unit: "GiB", tone: "ddr" },
    ],
  },
  cores: {
    label: "Cores", icon: "cores",
    text: "Every core has its own caches, two vector units and a matrix unit (AMX). All 56 share one last-level cache.",
    note: "Each core has a 48 KiB L1 data cache and 512-bit vector units. The shared cache is not drawn.",
    stats: [
      { label: "Per tile", value: "14", unit: "cores", icon: "tiles" },
      { label: "L2 per core", value: "2", unit: "MiB" },
      { label: "Shared cache", value: "112.5", unit: "MiB" },
    ],
  },
  tiles: {
    label: "Tiles", icon: "tiles",
    text: "Four separate dies, called tiles, behave as one processor. Each brings its own HBM stack and two DDR5 channels.",
    stats: [
      { label: "Tiles", value: "4", unit: "", icon: "tiles" },
      { label: "DDR5 per tile", value: "2", unit: "channels", tone: "ddr" },
      { label: "HBM per tile", value: "16", unit: "GiB", tone: "hbm" },
    ],
  },
  hbm: {
    label: "HBM", icon: "hbm",
    text: "Four stacks of memory dies, one per tile. Small, but with more than five times the interface bandwidth of DDR5.",
    note: "The stacks are HBM2e.",
    stats: [
      { label: "Capacity", value: "64", unit: "GiB", tone: "hbm" },
      { label: "Interface peak", value: "1,638", unit: "GB/s", tone: "hbm" },
      { label: "Measured read", value: printed("quad.hbm.read56"), unit: "GB/s", tone: "hbm" },
    ],
  },
  ddr: {
    label: "DDR5", icon: "ddr",
    text: "Eight channels, one module each. Slower to stream from, but larger, and quicker to answer when the machine is idle.",
    note: "The modules are DDR5-4800.",
    stats: [
      { label: "Capacity", value: "512", unit: "GiB", tone: "ddr" },
      { label: "Interface peak", value: "307", unit: "GB/s", tone: "ddr" },
      { label: "Measured read", value: printed("quad.ddr.read56"), unit: "GB/s", tone: "ddr" },
    ],
  },
  bridges: {
    label: "Bridges", icon: "bridges",
    text: "Silicon bridges (EMIB) join the tiles into one processor. A request for another tile’s memory crosses them.",
    stats: [],
  },
};

function processor(s: State): View {
  const open = s.open / 100;
  const part = PARTS[s.part];
  const layers = Math.max(0, (open - 0.3) / 0.7);
  const labels: Label[] = [];
  if (open >= 0.4) {
    const tag = (id: State["part"], title: string, at3: Vector3, tone?: Tier) => {
      if (s.part === "all" || s.part === id) labels.push({ id, title, at: at3, tone });
    };
    tag("cores", "56 cores", coreCentre(0, 2).setY(0.7 + layers * 1.9));
    tag("hbm", "HBM stack", hbmCentre(0, 1).setY(HBM_TOP + 0.25 + layers * 1.9), "hbm");
    tag("ddr", "DDR5 module", dimmCentre(0, 3, 1).setY(DIMM.h + 0.15), "ddr");
    if (layers > 0.4) tag("tiles", "Compute tile", tileCentre(0, 0).add(V(-1, 0.35 + layers * 0.95, 0.6)));
    if (layers > 0.4) tag("bridges", "Bridge", V(S0 - 1.55, 0.3, 0));
  }
  return {
    scene: {
      ...base(),
      shot: open >= 0.7 ? "processor-open" : "processor",
      box: open >= 0.7 ? new Box3(V(S0 - 4.4, 0, -3.6), V(S0 + 4.4, 3, 3.6)) : ONE_SOCKET,
      direction: open >= 0.7 ? V(-0.55, 0.62, 1) : THREE_QUARTER,
      look: () => idleLook({ open, focus: s.part === "all" ? null : s.part }),
      labels,
    },
    panel: {
      title: "One processor, two memories",
      body: part.text,
      controls: [
        { kind: "slider", key: "open", label: "Open the package", stops: range(101), text: `${s.open}%`,
          ends: ["Closed", "In layers"] },
        { kind: "choice", key: "part", label: "Look at",
          options: Object.entries(PARTS).map(([value, p]) => ({ value, label: p.label, icon: p.icon })) },
      ],
      stats: part.stats,
      finding: s.part === "hbm" || s.part === "ddr"
        ? "Reads reach 34% of the interface peak on HBM and 85% on DDR5."
        : "Fast and small next to slow and large: the rest is about living with both.",
      facts: [{ icon: "distance", text: "Not to scale" }],
      note: `${part.note ? `${part.note} ` : ""}Schematic: which tile owns what is accurate, sizes and positions are not to scale.`,
      sources: ["Thesis, sections “The Xeon CPU Max 9480 processor” and “The memory subsystem”",
        ...(s.part === "hbm" ? src("quad.hbm.read56") : s.part === "ddr" ? src("quad.ddr.read56") : [])],
    },
  };
}

/* ---- 2. Two sockets ------------------------------------------------------------ */

const PLACES: Record<State["place"], { label: string; key: Key; finding: string }> = {
  local: {
    label: "Socket 0 reads its own HBM", key: "quad.hbm.local",
    finding: "All 56 cores read from the four stacks in their own package.",
  },
  remote: {
    label: "Socket 0 reads the other’s HBM", key: "quad.hbm.remote",
    finding: "Every byte crosses the links, and the same 56 cores get less than a tenth of the rate.",
  },
  both: {
    label: "Both read their own", key: "quad.hbm.both",
    finding: "Twice the bandwidth, as long as each socket stays with its own memory.",
  },
  interleaved: {
    label: "Both, pages spread over the two", key: "quad.hbm.interleaved",
    finding: "Half of the reads now cross the links, and the node loses 78% of its bandwidth.",
  },
};

function node(s: State): View {
  const place = PLACES[s.place];
  const gbs = measured(place.key).value;
  const two = s.place === "both" || s.place === "interleaved";
  const flow = (share: number, from: number, to: number): Flow =>
    ({ gbs: gbs * share, tier: "hbm", from: allTiles(from), to: anyOf(to, CORES) });
  const flows: Record<State["place"], Flow[]> = {
    local: [flow(1, 0, 0)],
    remote: [flow(1, 1, 0)],
    both: [flow(0.5, 0, 0), flow(0.5, 1, 1)],
    interleaved: [flow(0.25, 0, 0), flow(0.25, 1, 0), flow(0.25, 0, 1), flow(0.25, 1, 1)],
  };
  const holds = (socket: number) => two || (s.place === "local" ? socket === 0 : socket === 1);
  return {
    scene: {
      ...base(), shot: "node", box: BOTH_SOCKETS, direction: V(-0.12, 1.15, 1), sockets: 2,
      look: (socket) => idleLook({
        cores: reading(two || socket === 0 ? CORES : 0, "hbm"),
        hbm: () => holds(socket), ddr: () => false,
      }),
      flows: flows[s.place],
      labels: [
        { id: "s0", title: "Socket 0", detail: "56 cores", at: V(S0, 0, 3.8), below: true },
        { id: "s1", title: "Socket 1", detail: two ? "56 cores" : "cores idle", at: V(-S0, 0, 3.8), below: true },
        { id: "upi", title: "UPI links", detail: "192 GB/s each way", at: V(0, 0.55, 0) },
      ],
    },
    panel: {
      title: "Two sockets, one node",
      body: "Four links (UPI) join two processors into one node. Any core can read any byte, but the far side costs more.",
      controls: [{
        kind: "bars", key: "place", label: "Where the data are", unit: "GB/s",
        options: Object.entries(PLACES).map(([value, p]) => ({
          value, label: p.label, amount: measured(p.key).value, text: printed(p.key), tone: "hbm" as const,
        })),
      }],
      stats: [],
      finding: place.finding,
      facts: [FLAT, QUADRANT],
      note: "Measured on the Flat node with Quadrant clustering. Reading only the other socket’s HBM uses about 24% of what the "
        + "links could carry in one direction. With both sockets, the two cases use the same 112 threads and 16 GiB of HBM.",
      sources: src(...Object.values(PLACES).map((p) => p.key)),
    },
  };
}

/* ---- Timed reads, shared by two chapters --------------------------------------- */

function race(node: "quad" | "snc4", load: State["load"]): { reads: TimedRead[]; stats: Stat[] } {
  const core = { socket: 0, index: 5 };
  const keys = { hbm: `${node}.hbm.${load}` as Key, ddr: `${node}.ddr.${load}` as Key };
  return {
    reads: (["hbm", "ddr"] as const).map((tier) => ({
      ns: measured(keys[tier]).value, device: { tier, socket: 0, tile: 0 }, core,
    })),
    stats: (["hbm", "ddr"] as const).map((tier) => ({
      label: tier === "hbm" ? "HBM answers in" : "DDR5 answers in", value: printed(keys[tier]), unit: "ns", tone: tier,
    })),
  };
}

/** One core waits for its reads; the other 55 are idle or stream in the background. */
const timedCores = (load: State["load"]) => (i: number) =>
  (i === 5 ? "hbm" : load === "loaded" ? "busy" : null);

const METRIC: Control = {
  kind: "choice", key: "metric", label: "Show",
  options: [{ value: "bandwidth", label: "Bandwidth", icon: "bandwidth" }, { value: "latency", label: "Response time", icon: "latency" }],
};
const LOAD: Control = {
  kind: "choice", key: "load", label: "The other 55 cores",
  options: [{ value: "idle", label: "Idle" }, { value: "loaded", label: "Streaming" }],
};
const TIER: Control = {
  kind: "choice", key: "tier", label: "Read from",
  options: [{ value: "hbm", label: "HBM", icon: "hbm" }, { value: "ddr", label: "DDR5", icon: "ddr" }],
};
const SLOWED = "Reads are slowed down: one second on screen is 100 ns.";

/* ---- 3. Flat or Cache ---------------------------------------------------------- */

const MODE: Control = {
  kind: "choice", key: "mode", label: "Memory mode",
  options: [{ value: "flat", label: "Flat", icon: "flat" }, { value: "cache", label: "Cache", icon: "cache" }],
};

function memoryLabels(flat: boolean): Label[] {
  return [
    { id: "hbm", tone: "hbm", at: V(S0, HBM_TOP + 0.2, -3.2),
      title: flat ? "HBM: 64 GiB" : "HBM: a 64 GiB cache",
      detail: flat ? "Linux sees a memory of its own" : "hidden from Linux" },
    { id: "ddr", tone: "ddr", at: V(S0 + 3.7, DIMM.h + 0.2, 1.9),
      title: "DDR5: 512 GiB", detail: flat ? "Linux sees it with the 56 cores" : "all the memory Linux sees" },
  ];
}

function flatMode(s: State): View {
  const body = "Two separate memories. Software picks one for each allocation; if it says nothing, the data land in DDR5.";
  const title = "Flat: you choose the memory";
  if (s.metric === "latency") {
    const { reads, stats } = race("quad", s.load);
    return {
      scene: {
        ...base(), shot: "memory-near", box: new Box3(V(S0 - 4.6, 0, -3.6), V(S0 + 1.4, 1, 1)),
        look: () => idleLook({
          hbm: (t) => t === 0, ddr: (t) => t === 0,
          cores: timedCores(s.load),
        }),
        reads, labels: raceLabels("quad", s.load),
      },
      panel: {
        title, body, controls: [MODE, METRIC, LOAD], stats,
        finding: s.load === "idle"
          ? "On an idle machine DDR5 answers first. HBM is about bandwidth, not speed of reply."
          : "Under load the order flips: DDR5 is full and its response time more than triples.",
        facts: [ONE, QUADRANT, { icon: "cores", text: "One core timed" }],
        note: `${SLOWED} One core follows a chain of reads. Under load, each memory was tested while the other 55 cores `
          + "streamed from that same memory.",
        sources: src("quad.hbm.idle", "quad.ddr.idle", "quad.hbm.loaded", "quad.ddr.loaded"),
      },
    };
  }
  const hbm = at(curves["quad.hbm"], s.cores);
  const ddr = at(curves["quad.ddr"], s.cores);
  const gbs = s.tier === "hbm" ? hbm : ddr;
  return {
    scene: {
      ...base(), shot: "memory",
      look: () => idleLook({
        cores: reading(s.cores, s.tier), hbm: () => s.tier === "hbm", ddr: () => s.tier === "ddr",
      }),
      flows: [{ gbs, tier: s.tier, from: allTiles(0), to: anyOf(0, s.cores) }],
      labels: memoryLabels(true),
    },
    panel: {
      title, body,
      controls: [MODE, METRIC, TIER,
        { kind: "slider", key: "cores", label: "Cores reading", stops: CORE_STOPS, text: String(s.cores) }],
      stats: [
        { label: "HBM", value: whole(hbm), unit: "GB/s", tone: "hbm" },
        { label: "DDR5", value: whole(ddr), unit: "GB/s", tone: "ddr" },
      ],
      finding: s.cores <= 14
        ? `With ${s.cores === 1 ? "one core" : `${s.cores} cores`} the two memories are about equally fast: `
          + "the cores are the limit, not the memory."
        : s.cores === 28
          ? "DDR5 is full with 28 cores. HBM keeps growing."
          : "With all 56 cores HBM delivers about twice as much as DDR5.",
      chart: {
        title: "Read bandwidth by number of cores",
        x: { label: "Cores", ticks: CORE_STOPS },
        y: { label: "GB/s", max: 600, step: 200 },
        series: [
          { name: "HBM", tone: "hbm", points: curves["quad.hbm"] },
          { name: "DDR5", tone: "ddr", points: curves["quad.ddr"] },
        ],
        marker: s.cores,
      },
      facts: [ONE, QUADRANT],
      note: `Flat node, Quadrant clustering. This sweep reached 542 GB/s; the thesis uses `
        + `${printed("quad.hbm.read56")} GB/s, counted at the memory controllers in a later run.`,
      sources: ["Thesis figure flat-read-scaling.tex (campaign flat-bandwidth2-20261011T230637Z)",
        ...src("quad.hbm.read56", "quad.ddr.read56")],
    },
  };
}

function raceLabels(node: "quad" | "snc4", load: State["load"]): Label[] {
  return [
    { id: "race-hbm", tone: "hbm", at: hbmCentre(0, 0).setY(HBM_TOP + 0.3), title: `${printed(`${node}.hbm.${load}`)} ns`,
      detail: "HBM" },
    { id: "race-ddr", tone: "ddr", at: dimmCentre(0, 0, 1).setY(DIMM.h + 0.2), title: `${printed(`${node}.ddr.${load}`)} ns`,
      detail: "DDR5" },
  ];
}

function cacheMode(s: State): View {
  const row = cache.find((c) => c.gib === s.gib)!;
  const ddrAlone = measured("quad.ddr.read56");
  const slower = row.lookups < ddrAlone.value;
  return {
    scene: {
      ...base(), shot: "memory",
      look: () => idleLook({
        cached: true,
        // The share of misses, spread evenly over the tiles.
        cores: (i) => (((i % CORES_PER_TILE) * 4 + Math.floor(i / CORES_PER_TILE)) / CORES < row.hit / 100 ? "hbm" : "ddr"),
      }),
      flows: [
        { gbs: row.lookups - row.fills, tier: "hbm", from: allTiles(0), to: anyOf(0, CORES) },
        { gbs: row.fills, tier: "ddr", from: allTiles(0), to: anyOf(0, CORES), install: true },
      ],
      labels: memoryLabels(false),
    },
    panel: {
      title: "Cache: the hardware chooses",
      body: "HBM becomes a cache in front of DDR5, run by the hardware. No code changes, but data can push each other out.",
      controls: [MODE,
        { kind: "slider", key: "gib", label: "Data being read", stops: GIB_STOPS, text: `${s.gib} GiB` }],
      stats: [
        { label: "Read rate", value: whole(row.lookups), unit: "GB/s", tone: "hbm" },
        { label: "Fetched from DDR5", value: whole(row.fills), unit: "GB/s", tone: "ddr" },
        { label: "Found in HBM", value: String(Math.round(row.hit)), unit: "%", icon: "hit" },
      ],
      finding: slower
        ? `Slower than plain DDR5 (${ddrAlone.printed} GB/s in Flat mode): a cache that misses costs more than no cache.`
        : s.gib <= 16
          ? "Small data mostly stay in HBM: nearly as fast as placing them there by hand."
          : "The data would still fit in 64 GiB, but they already push each other out.",
      chart: {
        title: "Read rate by size of the data",
        x: { label: "GiB", ticks: [8, 16, 32, 64, 128] },
        y: { label: "GB/s", max: 600, step: 200 },
        series: [
          { name: "Read rate", tone: "hbm", points: cache.map((c) => [c.gib, c.lookups]) },
          { name: "Fetched from DDR5", tone: "ddr", points: cache.map((c) => [c.gib, c.fills]) },
        ],
        reference: { value: ddrAlone.value, label: `DDR5 in Flat mode, ${ddrAlone.printed}` },
        marker: s.gib,
      },
      facts: [ONE, QUADRANT, { icon: "warning", text: "Flat line: another node", warn: true }],
      note: "Cache node, 56 cores of one socket, Quadrant clustering. Eight lines of DDR5 share each place in the cache. The read rate is the traffic of requests to the HBM "
        + "cache; the share found in HBM is estimated from the controllers’ counters. The Flat reference is another node.",
      sources: ["Thesis figure cache-working-set.tex (campaign cache-ucapacity-20261031T192305Z)", ...src("quad.ddr.read56")],
    },
  };
}

/* ---- 4. Quadrant or SNC4 ------------------------------------------------------- */

const OTHER_NODE = "Quadrant and SNC4 were measured on two different nodes, so part of any difference may come from the "
  + "node and not from the mode.";

const TWO_NODES: Fact = { icon: "warning", text: "Measured on different nodes", warn: true };

function domainLabels(cluster: State["cluster"]): Label[] {
  if (cluster === "quad") {
    return [{ id: "dom-q", title: "One domain", detail: "56 cores, 64 GiB HBM, 8 DDR5 channels", at: V(S0, 0, 3.85), below: true }];
  }
  return range(4).map((d) => ({
    id: `dom-${d}`, title: `Domain ${d}`, detail: "14 cores, 16 GiB HBM",
    at: V(S0 + sideX(d) * 3.1, sideZ(d) < 0 ? 1.15 : 0, sideZ(d) * 3.8), below: sideZ(d) > 0,
  }));
}

function clustering(s: State): View {
  const snc = s.cluster === "snc4";
  const cluster: Control = {
    kind: "choice", key: "cluster", label: "Clustering",
    options: [{ value: "quad", label: "Quadrant", icon: "quadrant" }, { value: "snc4", label: "SNC4", icon: "snc4" }],
  };
  const title = snc ? "SNC4: four small machines" : "Quadrant: one large machine";
  const body = snc
    ? "One firmware setting splits the socket into four domains, one per tile. A core reading its own domain never "
      + "leaves the tile."
    : "The socket is one domain. Addresses spread over all four tiles, so many requests cross to another tile.";
  const outline = snc ? "snc4" as const : "quadrant" as const;

  if (s.metric === "latency") {
    const { reads, stats } = race(s.cluster, s.load);
    return {
      scene: {
        ...base(), shot: "memory-near", box: new Box3(V(S0 - 4.6, 0, -3.6), V(S0 + 1.4, 1, 1)), clustering: outline,
        look: () => idleLook({
          hbm: (t) => !snc || t === 0, ddr: (t) => !snc || t === 0,
          cores: timedCores(s.load),
        }),
        reads, labels: raceLabels(s.cluster, s.load),
      },
      panel: {
        title, body, controls: [cluster, METRIC, LOAD], stats,
        finding: s.load === "idle"
          ? "A shorter path: both memories answer about 12 ns sooner on the SNC4 node."
          : "Under load HBM answers sooner on the SNC4 node, but DDR5 answers later.",
        table: {
          head: ["Response time, ns", "Quadrant", "SNC4"],
          rows: (["hbm", "ddr"] as const).flatMap((t) => (["idle", "loaded"] as const).map((l) => [
            `${t === "hbm" ? "HBM" : "DDR5"}, ${l === "idle" ? "idle" : "under load"}`,
            printed(`quad.${t}.${l}`), printed(`snc4.${t}.${l}`),
          ])),
        },
        facts: [FLAT, TWO_NODES],
        note: `${SLOWED} The path is drawn for the core’s own tile; under Quadrant a read can go to any of the four. ${OTHER_NODE}`,
        sources: src(`quad.hbm.${s.load}`, `quad.ddr.${s.load}`, `snc4.hbm.${s.load}`, `snc4.ddr.${s.load}`),
      },
    };
  }

  const n = Number(s.readers) as 56 | 14;
  const key = (c: State["cluster"]) => `${c}.${s.tier}.read${n}` as Key;
  const gbs = measured(key(s.cluster)).value;
  const used = (tier: Tier) => (tile: number) => s.tier === tier && (!snc || n === CORES || tile === 0);
  const findings: Record<string, string> = {
    "hbm56": "The SNC4 node delivers 1.24 times the HBM bandwidth, at the same package power.",
    "hbm14": "With 14 cores HBM is equally fast either way: the gain appears when more cores join in.",
    "ddr56": "No difference: the socket still has the same eight channels.",
    "ddr14": "Under SNC4 these cores reach only two of the eight channels, and get a third of the bandwidth.",
  };
  const tone = s.tier;
  return {
    scene: {
      ...base(), shot: "clustering", box: new Box3(V(S0 - 4.6, 0, -4), V(S0 + 4.6, 1.9, 4.5)), direction: MAP,
      clustering: outline,
      look: () => idleLook({ cores: reading(n, s.tier), hbm: used("hbm"), ddr: used("ddr") }),
      flows: [{
        gbs, tier: s.tier,
        from: snc && n === 14 ? [{ socket: 0, tile: 0 }] : allTiles(0),
        to: snc
          ? (from) => ({ socket: 0, index: from.tile * CORES_PER_TILE + pick(CORES_PER_TILE) })
          : anyOf(0, n),
      }],
      labels: domainLabels(s.cluster),
    },
    panel: {
      title, body,
      controls: [cluster, METRIC, TIER, {
        kind: "choice", key: "readers", label: "Cores reading",
        options: [{ value: "56", label: "All 56" }, { value: "14", label: "First 14" }],
      }, {
        kind: "bars", key: "cluster", label: `${s.tier === "hbm" ? "HBM" : "DDR5"} read, ${n} cores`, unit: "GB/s",
        options: [
          { value: "quad", label: "Quadrant", amount: measured(key("quad")).value, text: printed(key("quad")), tone },
          { value: "snc4", label: "SNC4", amount: measured(key("snc4")).value, text: printed(key("snc4")), tone },
        ],
      }],
      stats: [],
      finding: findings[`${s.tier}${n}`],
      facts: [FLAT, TWO_NODES],
      note: `Flat mode in both. ${OTHER_NODE}`,
      sources: src(key("quad"), key("snc4")),
    },
  };
}

/* ---- 5. Distance --------------------------------------------------------------- */

const TARGETS: Record<State["target"], { label: string; socket: number; tile: number }> = {
  own: { label: "Its own", socket: 0, tile: 0 },
  d1: { label: "Domain 1", socket: 0, tile: 1 },
  d2: { label: "Domain 2", socket: 0, tile: 2 },
  d3: { label: "Domain 3", socket: 0, tile: 3 },
  remote: { label: "Other socket", socket: 1, tile: 0 },
};

/** The stack that a click on the model selects. */
export function targetOf(socket: number, tile: number): State["target"] {
  if (socket === 1) return "remote";
  return (["own", "d1", "d2", "d3"] as const)[tile];
}

function distance(s: State): View {
  const ids = Object.keys(TARGETS) as State["target"][];
  const target = TARGETS[s.target];
  const timed = s.metric === "latency";
  const field = timed ? "idle" : "read";
  const key = (id: State["target"]) => `distance.${id}.${field}` as Key;
  const unit = timed ? "ns" : "GB/s";
  const home = { socket: 0, index: 5 };
  return {
    scene: {
      ...base(), shot: "distance", box: BOTH_SOCKETS, direction: V(-0.08, 1.6, 1), sockets: 2, clustering: "snc4",
      look: (socket) => idleLook({
        ddr: () => false,
        cores: (i) => (socket === 0 && i < CORES_PER_TILE && (!timed || i === home.index) ? "hbm" : null),
        hbm: (tile) => target.socket === socket && target.tile === tile,
      }),
      flows: timed ? [] : [{
        gbs: measured(key(s.target)).value, tier: "hbm", from: [{ socket: target.socket, tile: target.tile }],
        to: anyOf(0, CORES_PER_TILE),
      }],
      reads: timed ? ids.map((id) => ({
        ns: measured(key(id)).value, core: home,
        device: { tier: "hbm" as const, socket: TARGETS[id].socket, tile: TARGETS[id].tile },
      })) : [],
      labels: ids.map((id) => ({
        id: `t-${id}`, tone: "hbm" as const,
        // Neighbouring labels lean apart, so that they stay readable on a phone.
        lean: TARGETS[id].socket ? 0.5 : sideX(TARGETS[id].tile) < 0 ? 0.85 : 0.15,
        ...(sideZ(TARGETS[id].tile) < 0
          ? { at: hbmCentre(TARGETS[id].socket, TARGETS[id].tile).setY(HBM_TOP + 0.2) }
          : { at: hbmCentre(TARGETS[id].socket, TARGETS[id].tile).setZ(3.45), below: true }),
        title: `${printed(key(id))} ${unit}`, detail: TARGETS[id].label,
      })),
    },
    panel: {
      title: "How far is a byte?",
      body: "The 14 cores of domain 0 read one HBM stack at a time. Pick a stack below, or click it in the model.",
      controls: [METRIC, {
        kind: "bars", key: "target", label: "Domain 0 reads HBM of", unit,
        options: ids.map((id) => ({
          value: id, label: TARGETS[id].label, amount: measured(key(id)).value, text: printed(key(id)), tone: "hbm" as const,
        })),
      }],
      stats: [],
      finding: timed
        ? s.target === "own"
          ? "All five reads start together, and the one from its own stack is back first."
          : s.target === "remote"
            ? "The answer from the other socket takes almost twice as long as the one from its own stack."
            : `${Math.round(measured(key(s.target)).value - measured(key("own")).value)} ns longer than from its own stack, `
              + "without leaving the package."
        : s.target === "own"
          ? "At home the 14 cores get the full 222 GB/s."
          : s.target === "remote"
            ? "Across the links, the same cores get less than a fifth of the local rate."
            : "Leaving the tile costs 36 to 46% of the bandwidth, even inside the same package.",
      facts: [FLAT, { icon: "snc4", text: "SNC4" }, { icon: "cores", text: timed ? "One core timed" : "14 cores" }],
      note: `${timed ? `${SLOWED} ` : ""}SNC4 node, Flat mode. The rate from the other socket is that of one stack, not the limit of the links. The positions of domains 1 to 3 are inferred from these response times.`,
      sources: src(...ids.map(key)),
    },
  };
}

/* ---- 6. Side by side ----------------------------------------------------------- */

function compare(s: State): View {
  const row = cache.find((c) => c.gib === s.gib)!;
  const cached = s.config === "cache";
  const rates = cached
    ? { hbm: row.lookups, ddr: row.fills }
    : { hbm: measured(`${s.config}.hbm.read56` as Key).value, ddr: measured(`${s.config}.ddr.read56` as Key).value };
  const top = (tier: Tier, gbs: number) => V(columnX(tier), COLUMN_BASE[tier] + gbs * COLUMN_SCALE, 0);
  const share = (tier: Tier) => `${Math.round((rates[tier] / PEAK[tier]) * 100)}% of peak`;
  const cacheRow = (gib: number) => cache.find((c) => c.gib === gib)!;
  return {
    scene: {
      ...base(), shot: "compare", box: new Box3(V(S0 - 4.4, 0, -3.4), V(S0 + 4.4, 6.3, 3.4)), direction: V(-0.5, 0.42, 1),
      clustering: s.config === "snc4" ? "snc4" : "quadrant", columns: rates,
      look: () => idleLook({ cached }),
      labels: [
        { id: "peak-hbm", at: top("hbm", PEAK.hbm).add(V(0, 0.1, 0)), title: "1,638 GB/s", detail: "HBM interface peak" },
        { id: "peak-ddr", at: top("ddr", PEAK.ddr).add(V(0, 0.1, 0)), title: `${whole(rates.ddr)} GB/s`, tone: "ddr",
          detail: cached ? "fetched from DDR5" : share("ddr") },
        { id: "rate-hbm", at: V(S0 - 1.75, COLUMN_BASE.hbm + rates.hbm * COLUMN_SCALE + 0.05, 0.85), tone: "hbm",
          title: `${whole(rates.hbm)} GB/s`, detail: cached ? "read rate" : share("hbm") },
      ],
    },
    panel: {
      title: "Three configurations, side by side",
      body: "Each column is the measured read bandwidth of one socket; its frame is what the interface could carry in theory.",
      controls: [{
        kind: "choice", key: "config", label: "Configuration",
        options: [{ value: "quad", label: "Flat, Quadrant", icon: "quadrant" }, { value: "snc4", label: "Flat, SNC4", icon: "snc4" },
          { value: "cache", label: "Cache, Quadrant", icon: "cache" }],
      }, ...(cached ? [{
        kind: "slider" as const, key: "gib" as const, label: "Data being read", stops: GIB_STOPS, text: `${s.gib} GiB`,
      }] : [])],
      stats: [],
      finding: {
        quad: "HBM delivers 2.1 times DDR5, not the 5.3 times that the interfaces promise.",
        snc4: "The highest HBM rate measured, 2.6 times DDR5, for programs that keep each domain’s data at home.",
        cache: "The easiest to use and the least predictable: the rate depends on how much data is in play.",
      }[s.config],
      table: {
        head: ["One socket, 56 cores", "Quadrant", "SNC4"],
        rows: [
          ["HBM read, GB/s", printed("quad.hbm.read56"), printed("snc4.hbm.read56")],
          ["DDR5 read, GB/s", printed("quad.ddr.read56"), printed("snc4.ddr.read56")],
          ["HBM response, idle / loaded, ns", `${printed("quad.hbm.idle")} / ${printed("quad.hbm.loaded")}`,
            `${printed("snc4.hbm.idle")} / ${printed("snc4.hbm.loaded")}`],
          ["DDR5 response, idle / loaded, ns", `${printed("quad.ddr.idle")} / ${printed("quad.ddr.loaded")}`,
            `${printed("snc4.ddr.idle")} / ${printed("snc4.ddr.loaded")}`],
          ["Both sockets, own HBM, GB/s", printed("quad.hbm.both"), printed("snc4.hbm.both")],
          ["Cache mode, 8 GiB of data, GB/s", whole(cacheRow(8).lookups), "not measured"],
          ["Cache mode, 128 GiB of data, GB/s", whole(cacheRow(128).lookups), "not measured"],
        ],
      },
      facts: [ONE, TWO_NODES],
      note: `Three different nodes, one per configuration. ${OTHER_NODE}`,
      sources: src("quad.hbm.read56", "quad.ddr.read56", "snc4.hbm.read56", "snc4.ddr.read56", "quad.hbm.both", "snc4.hbm.both"),
    },
  };
}

export function describeHardware(s: State, chapter: HardwareId): View {
  switch (chapter) {
    case "processor": return processor(s);
    case "node": return node(s);
    case "memory": return s.mode === "flat" ? flatMode(s) : cacheMode(s);
    case "clustering": return clustering(s);
    case "distance": return distance(s);
    case "compare": return compare(s);
  }
}
