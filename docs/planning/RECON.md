# Recon for Chapters 4-9 (5 December 2026)

Phase 0 of the Chapters 4-9 work: what the repositories hold today, checked against `future-chapters-plan.md` (v1, 28 Nov).
This file is the synthesis. The evidence, with `file:line` for every statement, is in `recon/`:

| File | Content |
| --- | --- |
| `recon/A-build.md` | Builds of `develop` and of the Chapter 3 SNC4 branch; page counts; review markers; unused files |
| `recon/B-thesis.md` | Chapter-to-file map, preamble and macros, labels, conventions, figure styles, bibliography keys |
| `recon/C-engine-paths.md` | Engine path map (old path to current path), section anchors, raw-data situation, SNC4 branch |
| `recon/D-evidence.md` | Status today of every block, feature, tool and figure of v1; spot check of 24 headline numbers |
| `HASH-MAP.md` | Old engine hashes to current hashes |

## 1. Repositories

| Short form | Repository, ref today | Reachable | Change since v1 |
| --- | --- | --- | --- |
| T | `LucianCrainic/MSc-Thesis`, `develop` @ `46a05d3`; Chapter 3 SNC4 revision on `docs/ch3-quadrant-snc4` @ `68eb6d5` (not merged) | yes | v1's `T:` line numbers are stale (files were condensed on 28 Nov) |
| E | `LucianCrainic/TinyLlama.c`, `develop` @ `ffab59f`; SNC4 on `feat/snc4-domains` @ `80dd65f` (not merged) | yes | renamed from `llama3.x.c`; history rewritten 28 Nov; docs moved to `docs/{results,research,history}`; cross-engine harness, P1 stream bench and TTFT-diagnosis tools removed |
| K | `struggling-student/benchmark`, `develop` @ `89b291f` | yes | v1's branch and `111b7e0` no longer exist; the three-engine harness is merged and has run campaigns; **no result is committed** |
| B | `struggling-student/llm-backend-analysis`, `main` @ `8564696` | yes | unchanged |
| H | `struggling-student/hw-bench`, `feature/bandwidth-configuration-study` @ `3865c21` | yes | unchanged; no SNC4 data; SNC4 problems listed in `SNC4-RUN-LIST.md` §0 on the Chapter 3 branch |

Old engine branches: `feature/hybrid-campaign` and `docs/hybrid-memory-campaign` are both merged into `develop`. The campaign
ledger and `reference-numbers.md` were then deleted (`6be6533`); cite them at `5ddb243` (ledger, node labels) or `2c91b0c`.

## 2. Thesis repository

**Build and pages** (measured, `recon/A-build.md`). Both trees compile with no undefined reference or citation.

| Tree | Ch.1 | Ch.2 | Ch.3 | Body 1-3 | Appendix A | Order |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `develop` | 2 | 11 | 14 | 27 | 5 | chapters, appendix, bibliography |
| `docs/ch3-quadrant-snc4` | 2 | 11 | 16 | 29 | 5 | same |

With 29.5 pages reserved for Chapters 1-3, the 78-page cap leaves **48 pages for Chapters 4-9**.

**Structure.** Chapter N is file `thesis/chapters/0(N-1)-*.tex`, wired in `thesis/thesis.tex:211-213`. New files:
`03-engine-design`, `04-experimental-method`, `05-tiers-and-modes`, `06-hybrid-placement`, `07-prefill-context-concurrency`,
`08-conclusion`, with labels `chap:<name>`. Section-file prefixes `03`-`07` are taken by Chapter 2-3 files, so new
sections are either inline (as in Chapter 1) or use a new prefix. Unused files: `00b-inference-engines`,
`01-hpc-and-clusters`, `02c-sd650-v3-node`, `07-thesis-methodology` (the last two salvage sources of v1 §10 still match
their line ranges).

**Macros.** `todonotes` wrappers `\unsure`, `\change`, `\info`, `\improvement` exist (`thesis.tex:55-58`). The placeholder
macros `\phtodo`, `\tbd`, `\interim`, `\phfigure` exist only on the Chapter 3 branch (`thesis/placeholders.tex`, `\input`
at its `thesis.tex:55`) with exactly the agreed signatures. No `siunitx`, no `cleveref`; reference macros are
`\figref`, `\tabref`, `\eqnref`, `\secref`, `\chapref`, `\appref`. Tables use the custom `\tabsetup` / `\headrow` /
`\tabstripeRow` system, not booktabs rules.

**Figures.** pgfplots, compat 1.18, data inline in the `.tex` (no CSV anywhere in the repository). The styles
`hw bench axis`, `hw bench hbm`, `hw bench ddr` are defined inside a group in `03c-hardware-measurements.tex:25-35`,
so a plot in another chapter cannot use them. This needs a decision (Gate 1), because this task may not edit Chapter 3.

**Bibliography.** `bibliography/references.bib` has 125 entries. All 71 keys named in v1 §8 are already in it; v1's
statement that the theme keys are missing is stale. `vllm2026` is already the vLLM metrics design page. Still absent:
entries for llama2.c and MoE-Infinity. `llamacpp2026` and `llamacppproject2026` are both cited in Chapters 2-3.

**SNC4 labels from the Chapter 3 task** (present on its branch only): `sec:clustering-modes`, `fig:quadrant-vs-snc4`,
`tab:snc4-topology`, `sec:snc4-measurements`, `tab:quadrant-snc4-references`; `fig:snc4-read-scaling` is a placeholder
figure there.

**Host names.** None under `thesis/`. They occur in v1 of the plan and in `docs/reviews/2026-11-27-audit/`.

## 3. Evidence: what changed since v1

| # | Finding | Source | Effect |
| --- | --- | --- | --- |
| 1 | c4g grid (job 5963869) finished: all 8 split cells are -0.6% to -2.0% against the serial anchor | E `docs/results/hybrid-memory.md@ffab59f:313-348` | Block F complete; no row split wins when only K/V spills |
| 2 | rows-kvmatch at one socket done (job 5962626): +10.4% at 4096 (c14), +2.4% and -0.2% at 32768 | same, `:350-401` | Block E: headline is now +10.4%; +11.1% is kept as "a different baseline" (`:398`) |
| 3 | Clean prewarmed 70B TTFT set done (job 5963862); the 5.2 s vs 6.4-7.1 s gap is cold-process start | same, `:197-215` | Blocks B and H complete; v1 §9 item 21 closed |
| 4 | Cross-engine harness removed from E (`205524f`); its result documents kept. K holds a newer three-engine campaign (engine pin `b227bf5`), exploratory and uncommitted | `recon/D-evidence.md` §6 items 1-2 | Two competing cross-engine data sets; Chapter 6 cannot be drafted until one is chosen |
| 5 | The 8B cross-engine decode headline (51.9 / 99.1 tok/s) was measured on tree `4432ede`, before the stagger became the default (+5.0% at one socket) | E `docs/results/xengine-8b.md@ffab59f:13,133-134`; `gemv-stagger.md:80` | v1's "decode current" does not hold |
| 6 | Block K: `LLAMA_GEMV_STAGGER=0` and three other knobs are retired | E `docs/configuration.md@ffab59f` "Retired" | The one-tree ablation cannot toggle the stagger; F4.1 needs a new design |
| 7 | Engine results exist only as Markdown tables; no CSV or JSON of any job is committed | `recon/C-engine-paths.md` (c) | Plots need tables transcribed into CSV, or an export from cluster scratch |
| 8 | SNC4 engine support is implemented on an unmerged branch, verified off the node only | E `docs/research/snc4-design.md@97571e8` (branch) | v1's "rejected by design" is out of date; no SNC4 measurement exists anywhere |
| 9 | Full-socket decode runs at the package power limit (349 W) in an independent sweep | K `docs/explore/Q8_THREADS.md@89b291f` §8.1 | Supports the power-cap mechanism of v1 §5; exploratory |
| 10 | Prewarm gate 5962597: no pass or fail recorded in any document | `recon/D-evidence.md` Table 1, block B | Still open |
| 11 | P4 campaign used 14.3 node-h, not 8.31 | E `docs/results/hybrid-memory.md` validation record | v1 §3.5 budget line is stale |

**Spot check.** 22 of 24 headline number groups of v1 match their current source. Two differ: the 70B one-socket cells at
32768 are 2.767 and 2.973 in the current table (v1: 2.769 and 2.975, from an earlier job no longer tabulated), and the
+11.1% gain is now reported next to +10.4% on a different baseline. Locations are in `recon/D-evidence.md` Table 4.

**Still missing** (unchanged from v1): block G (Cache comparator at spill), the one-socket cores-by-fraction grid, block J
(concurrency), block K (one-tree ablation), FP32 two-socket DDR, Cache-mode TTFT, Flat-mode concurrency, the latest stock
vLLM rerun. Every existing measurement is Quadrant.

**Figures that could be plotted now** under the rule "measured, final tree and node or no rerun planned": F6.3, F7.1, F7.2
(8B points), F7.3 (P4 set), T7.1. Diagrams and text tables that need no measurement: F4.3, F4.4, T4.1, T5.1, T5.2. All
others stay placeholders; reasons per figure are in `recon/D-evidence.md` Table 3.

## 4. Plan v1 against the sources

| v1 statement | Source today | Handling |
| --- | --- | --- |
| §9 item 6: Chapter 3 says mixing tiers can raise throughput | "The tiers are not additive." (`03c-hardware-measurements.tex:129-135`, both branches) | closed |
| §9 item 11: one or two Flat nodes | Chapter 3 still says one (`03-cresco8-cluster.tex:59-60`); the ledger shows two | open |
| §8: theme keys not in `references.bib` | all present | v1 stale |
| §0: engine README gives 51.9 / 99.1 tok/s | the README has no numbers; they are in `docs/results/xengine-8b.md` | re-attribute |
| §1 F4.1: data on different trees and nodes | four trees, one node (node A) | corrected |
| §3.4, §4.1: SNC4 pruned, rejected by design | implemented on an unmerged branch; nodes being reconfigured | superseded (plan v2) |
| Node labels A/B in result documents | do not map consistently to hosts across documents | new consistency item |

## 5. Blockers that need the author (Gate 1)

1. Which cross-engine data set is final for Chapter 6: the old `xengine` tables or a committed campaign of the benchmark repository.
2. Whether Markdown tables may be transcribed into CSV files in this repository so that figures can be plotted now.
3. Where the shared plot styles live, since they are scoped to a Chapter 3 file.
4. Whether a Flat + Quadrant node will exist after maintenance: it decides whether the missing Quadrant cells can ever be filled.
5. The seven standing questions (concurrency route, engine name, SNC4 for the engine, patched vLLM row, page cap, section states).
