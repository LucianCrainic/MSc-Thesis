# Interactive companion to the thesis

*Memory-Tier-Aware LLM Inference on HBM-Equipped CPUs: Characterisation, Placement and a Purpose-Built
Engine*, in 3D and in two parts on the same model:

1. **The hardware** (Chapter 3): the processor, the two-socket node, Flat and Cache mode, Quadrant
   and SNC4, with the measured bandwidth and response times drawn as traffic.
2. **The engine** (Chapters 4 to 8): how TinyLlama.c places a language model in HBM and DDR5, reads
   them one after the other or together, and splits the work over sockets and SNC4 domains.
   Its speeds are the thesis’s main measurements; a configuration that was not run is marked as a placeholder.

```bash
npm ci
npm run dev      # local server
npm test         # checks every state a visitor can reach
npm run build    # static site in dist/
```

`.github/workflows/site.yml` tests and builds the site, and deploys it to GitHub Pages from
`develop`.

## Where things are

| File | Role |
|---|---|
| `src/data/measurements.json` | Every measured number. Generated, never edited |
| `src/chapters/` | What each state shows and says, one file per part: one pure function for the 3D view and the text |
| `src/chapters/rank.ts` | Inside a rank: one layer as a script of beats, from waking the threads to the crossing of the UPI links |
| `src/chapters/kv.ts`, `load.ts` | The KV cache, word by word, and loading, from the reserved addresses to the checked pages: scripts of beats too |
| `src/chapters/race.ts` | The answers to the research questions, and the three engines, as a race at the measured speeds |
| `src/board.ts`, `src/ui/board.ts` | The flat drawings that take the place of the model: the cards of the KV cache, and the race |
| `src/engine/plan.ts` | What fits where: the engine's planner arithmetic, tested against the plans in the thesis |
| `src/engine/speed.ts` | Tokens per second: a measured value if there is one, else a placeholder |
| `src/data/engine-results.json` | Measured engine speeds. Generated, never edited |
| `src/state.ts` | Parts, chapters and the choices a visitor can make |
| `src/scene/` | The model: layout, sockets, NUMA domains, request paths, traffic, camera |
| `src/ui/tokens.ts` | The text above the engine, one chip per token |
| `src/ui/timeline.ts` | Above a script: its parts, which can be clicked, a caption, and whether the UPI links are in use |
| `src/ui/lanes.ts` | Above “Both memories”: when each memory is read during one token, and which one waits |
| `src/live.ts` | What the moving picture says: rates, totals and what the part under the pointer does |
| `src/links.ts` | The four repositories in the header; a menu on narrow windows |
| `src/ui/` | Panel, controls, charts and icons |
| `src/theme.ts` | Light or dark: the reader’s choice, else the system’s |

## Playing and stepping

Every scripted view (KV cache, Loading, Inside a rank, Race) has three buttons: step back, play or pause, next step.
A step plays once and then holds, so there is time to talk; play goes on from there. On the keyboard: the space bar and
the left and right arrows, unless a control has the focus.

## Data

`python3 scripts/build_data.py` rebuilds the data from the hw-bench tables at the revisions the
thesis cites (a clone next to this repository, or `$HW_BENCH`) and from the figures in
`thesis/figures/hw-characterisation`. It stops if a value differs from the one printed in the
thesis. `--check` reports whether the committed file is out of date.

## Engine speeds

`python3 scripts/build_engine_results.py` rebuilds `src/data/engine-results.json` from
`data/thesis/campaign/cells.csv`, or from the file at `$CAMPAIGN_CELLS`: the decode rate over 128
tokens, by length of the prompt. A key names model, sockets, clustering (`quad`, `snc4-domain`,
`snc4-socket`), use of memory (`hbm`, `ddr`, `layers`, `rows-auto`, or `rows-c` and the DDR5 cores of a
socket) and filled context, for example `70b-1s-quad-rows-auto-d8192`.

The `race` section of the same file has the runners of the race: the time to the first token of a prompt of 2,048 tokens
and the decode rate over 128 tokens, also in Cache mode and for vLLM and llama.cpp. They are two separate workloads, so
the race shows one at a time. It runs in real time, or a stated number of times faster.

A cell in the file is shown as measured and paces the animation. Every other configuration keeps a
placeholder: the bytes read per token over the read rates of part 1, or the measured rate of HBM alone
if the plan reads nothing from DDR5. Not measured so far: whole
layers in turn, a number of DDR5 cores set by hand, one rank per socket under SNC4, and the 70B
beyond 8,192 tokens.

The arithmetic in `src/engine/plan.ts` has the storage formats of the engine that was measured
(`MAIN`). Chapter 7 also reports earlier measurements with other formats (`EARLIER`), which only the
tests use, so its counts of layers differ from those on the page.

## Rules the site follows

- A number that is not measured is marked as a placeholder wherever it appears.
- The text stays short, and a test counts the words. Conditions of a number are chips (`facts`); one
  that changes how numbers compare is a warning chip.
- The page shows no sources. Every measured number keeps its own in `src`, in the two data files.
- The colours are those of the banner in the README. They exist twice, light and dark: in
  `src/styles.css`, also for the backdrop of the model, and in `MOODS` in `src/palette.ts`.
- Every part of the processor opens on a choice or a click (`src/chapters/processor.ts`): package, kind of
  part, single piece. The inside of a core and of an HBM stack is drawn in `src/scene/anatomy.ts`.
- The live card counts at the measured rate. In the engine part it shows layers, never GB/s.
- In the engine part, solid is weights and pale is KV cache: in the layers (`src/scene/deck.ts`), in the traffic and
  inside the memories. Dotted lines (`src/scene/homes.ts`) join the current layer to the memory that holds it.
- “Inside a rank” follows the engine’s order of work and its sizes; its pace is an illustration. Pink is a partial
  sum, green is complete, and the height of a bar (`src/scene/vectors.ts`) is the share of the ranks already in it.
- The logo and the browser icon in `public/` are copies of those in [`assets/brand`](../assets/brand).
  `favicon.ico` is `icon.svg` rendered at 16, 32 and 48 px, for browsers that do not take an SVG icon.
- Icons come from [Lucide](https://lucide.dev) (ISC); those of the machine are drawn in
  `src/ui/icons.ts`. The GitHub mark is from [Octicons](https://github.com/primer/octicons) (MIT).
  Their notices ship with the site in `public/icon-licences.txt`.
- Orange is HBM and blue is DDR5, as in the thesis figures.
- One dot per second is 5 GB/s. Timed reads run at 100 ns per second.
- Quadrant and SNC4 were measured on different nodes. The page does not say so.
- Nodes are named by role, never by host name.
- The model is schematic: ownership and paths are accurate, sizes and positions are not.
