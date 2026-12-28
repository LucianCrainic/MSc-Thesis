/**
 * Loading: how the weights get into HBM, and how the engine knows that they did.  The
 * order is the engine's own: reserve, bind, write, check, use.  Pure functions of the state.
 */
import { GIB, MODELS, weightBytes } from "../engine/plan";
import { DECK, layerX, type DeckView } from "../scene/deck";
import { CORES, HBM_LAYERS } from "../scene/layout";
import { reversed, route, type Tier } from "../scene/routes";
import type { Content, SocketLook } from "../scene/socket";
import type { Beat, Label, ScriptPart } from "../scene/stage";
import type { Signal } from "../scene/traffic";
import type { State } from "../state";
import { FLAT, ONE, V, base, engineBox, engineDirection, idleLook, memoryLabels, range, type View } from "../view";

const M = MODELS["8b"];
const [RESERVE, BIND, WRITE, CHECK, USE] = range(5);
/** The weights arrive in this many portions. */
const PORTIONS = 8;
const WRITERS = 16;

const gib = (share: number) => `${((weightBytes(M) * share) / GIB).toFixed(1)} GiB of weights`;

/** The cores write; under Quadrant the pages of a memory are spread over all four tiles. */
const writes = (portion: number, tier: Tier): Signal[] => range(WRITERS).map((j) => ({
  path: reversed(route({ tier, socket: 0, tile: j % 4 }, { socket: 0, index: (j * 11 + portion * 5) % CORES }, ((j * 5) % 7) / 3.5 - 1, j >> 2 & 1)),
  at: (j % 4) * 0.05, seconds: 0.7, tier,
}));

export function beatsOf(loader: State["loader"]): Beat[] {
  const engine = loader === "engine";
  const tier: Tier = engine ? "hbm" : "ddr";
  const where = engine ? "HBM" : "DDR5";

  const beat = (part: number, seconds: number, caption: string, written: number, title: string, change: Partial<Beat> = {},
    bound = engine && part >= BIND): Beat => {
    const deck: DeckView = {
      layers: M.layers, sockets: 1, kv: 0, state: () => null, bound: bound ? "hbm" : undefined,
      weights: (i) => (i < written * M.layers ? (engine ? 0 : 1) : null),
    };
    const units = (own: boolean): (Content | null)[] => range(HBM_LAYERS).map((i) => (own && written && i === 0 ? "weights" : null));
    const holds: SocketLook["holds"] = { hbm: units(engine), ddr: units(!engine) };
    const text = (own: boolean) => (own && written ? gib(written) : "Empty");
    const label: Label = { id: "deck", title, detail: `${M.layers} layers of weights`,
      tone: written || bound ? tier : undefined, at: V((layerX(0, 0, M.layers) + layerX(0, M.layers - 1, M.layers)) / 2, DECK.weights + 0.35, DECK.z) };
    return {
      part, seconds, caption, deck, holds, labels: [label, ...memoryLabels(text(engine), text(!engine))],
      flows: [], signals: [], cores: () => () => null, sums: () => 0, upi: false, ...change,
    };
  };

  const write = range(PORTIONS).map((k) => beat(WRITE, 0.9,
    engine ? "The cores write the weights, and every page lands in HBM" : "No rule was set, so each page lands next to the core that writes it: in DDR5",
    (k + 1) / PORTIONS, `Written to ${where}`, { signals: writes(k, tier), cores: () => () => "busy", still: k === 3 }));

  const reserve = beat(RESERVE, 3, "A range of addresses is reserved. No memory stands behind it yet", 0, "Reserved, still empty");
  if (!engine) {
    return [reserve, ...write, beat(USE, 4, "HBM stays empty, and nothing says so", 1, "All in DDR5")];
  }
  return [
    reserve,
    beat(BIND, 3, "The engine binds the whole range to HBM, before anything is written", 0, "Bound to HBM, still empty"),
    ...write,
    beat(CHECK, 5, "Then it asks the system where every page is, layer after layer", 1, "Where is every page?", { sweep: true }),
    beat(USE, 3.5, "All of them are in HBM: the weights are locked, and the run may start", 1, "Checked, and read-only"),
  ];
}

const script = (engine: boolean): ScriptPart[] => [
  { name: "Reserve" }, { name: "Bind", skipped: !engine }, { name: "Write" }, { name: "Check", skipped: !engine }, { name: "Use" },
];

export function load(s: State): View {
  const engine = s.loader === "engine";
  const amount = (weightBytes(M) / GIB).toFixed(1);
  return {
    scene: {
      ...base(), dusk: true, shot: "engine-1", box: engineBox(1), direction: engineDirection(1), clustering: "quadrant",
      look: () => idleLook({ holds: { hbm: range(HBM_LAYERS).map(() => null), ddr: range(HBM_LAYERS).map(() => null) } }),
      beats: beatsOf(s.loader), script: script(engine),
    },
    panel: {
      title: engine ? "First the place, then the data" : "Left alone, a model never reaches HBM",
      body: engine
        ? "The engine ties every large block of memory to HBM or DDR5 before the first byte is written. Afterwards it checks every page."
        : "Linux puts a page next to the core that writes it first. In Flat mode, no core belongs to the HBM.",
      controls: [{
        kind: "choice", key: "loader", label: "Loaded by",
        options: [{ value: "engine", label: "TinyLlama.c", icon: "engine" }, { value: "plain", label: "Plain program", icon: "text" }],
      }],
      stats: [
        { label: "Ends up in HBM", value: engine ? amount : "0", unit: "GiB", tone: "hbm" },
        { label: "Ends up in DDR5", value: engine ? "0" : amount, unit: "GiB", tone: "ddr" },
      ],
      finding: engine
        ? "One page in the wrong memory stops the run. So every measured speed of the engine belongs to a known placement."
        : "Nothing fails and nothing warns. The model just runs from the slower memory.",
      facts: [{ icon: "everything", text: "Llama 3.1 8B" }, ONE, FLAT],
    },
  };
}
