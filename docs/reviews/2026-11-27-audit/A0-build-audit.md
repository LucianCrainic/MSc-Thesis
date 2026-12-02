# A0 Build Audit: thesis.tex (2026-11-27)

Scope: mechanical audit only. No thesis source file was edited, committed, branched or deleted. Build artifacts are in `build/` (gitignored).

Helper scripts: `/private/tmp/claude-501/-Users-lucian--claude-spares-spare-Gryjna/62879bd2-ea70-4d1b-b7ad-2095634a1799/scratchpad/haiku-audit/` (`audit.py`, `audit2.py`, `audit3.py`, `markers.py`, `words.py`, `tables.py`, `pdfobjs.py`, `pdfpages.py`, `pdfdests.py`).

Page-number convention used below: **PDF page** = physical page in `build/thesis.pdf`. **Printed page** = the page number shown on the page (front matter roman, body arabic restarting at 1). Printed = PDF - 5 for every section (checked against `thesis.toc`).

---

## 1. Build result

| Item | Result |
|---|---|
| Command | `tectonic --keep-logs --keep-intermediates --reruns 2 --outdir build thesis/thesis.tex` (from repo root) |
| Exit status | 0 (success) |
| Total PDF pages | 47 |
| Front matter | PDF 1-5 (roman i-v: title, abstract, ToC) |
| Main matter, Chapter 1 starts | PDF **6** (printed 1) |
| Bibliography starts | PDF **43** (printed 38) |
| Body pages (Ch.1 first page to last page before Bibliography) | PDF 6-42 = printed 1-37 = **37 pages** |
| Bibliography | PDF 43-47 (5 pages) |
| Kept in build/ | `thesis.log`, `.aux`, `.toc`, `.bbl`, `.blg`, `.out`, `.pdf`, `.xdv`, `tectonic-stdout.txt` |

Chapter starts: Ch.1 PDF 6 (printed 1); Ch.2 PDF 9 (printed 4); Ch.3 PDF 26 (printed 21).

---

## 2. Warnings

Source: final pass in `build/thesis.log`, `build/thesis.blg`, and `build/tectonic-stdout.txt`. Tectonic repeats warnings once per pass in stdout; the counts below are from the final log.

| Category | Count | Details |
|---|---|---|
| Undefined references | **2** | `app:flat-mode-setup` at `chapters/sections/02b-memory-subsystem.tex:176` (printed p.25); `app:reproducibility` at `chapters/sections/03-cresco8-cluster.tex:86` (printed p.29). Both targets are in `appendices/a-reproducibility-checklist.tex`, which is commented out in `thesis.tex:216-217`. |
| Undefined citations | 0 | none |
| Multiply-defined labels | 0 | none |
| Overfull `\hbox` | **0** | none, so none >10pt |
| Underfull `\hbox` | 7 (badness only, no pt values) | see table below |
| Font warnings | 0 | only `LaTeX Font Info` lines |
| Float warnings | 0 | none |
| Other LaTeX warnings | 0 | none beyond the undefined refs |
| Info lines (not warnings) | 7 pgfplots `lua backend=false`; hyperref `bookmark level for unknown todo` | informational |
| BibTeX `.blg` | 0 warnings, 0 errors | reads `../bibliography/references.bib` (61 entries), style `sapthesis.bst`; no duplicate keys, no missing fields reported |

Underfull boxes, final pass:

| # | Location | Badness | Context |
|---|---|---|---|
| 1 | `thesis.tex:200` (log line; the `\maketitle` block is at line 199) | 10000 (x2) | empty paragraph on title page |
| 2 | `chapters/00-introduction.tex:78` | 1430, 1418 | "...sen-tence. All num-bers..." and "...reguly2023xeonmax, ibeid2025aurora..." |
| 3 | `chapters/sections/00-llm-inference-foundations.tex:34` | 3333, 1127 | paragraph containing `REVIEW (BG-1d)` marker |
| 4 | `thesis.bbl:71` (bibliography lines 64-71) | 1264 | "Gerganov, G. and contributors. llama.cpp" entry |

---

## 3. Labels

Scope: 84 `\label` definitions across `thesis/`. 71 are in included files, 13 are in files not in the build. Included-file label "in build" = defined in a file that `thesis.tex` actually `\input`s.

Refs in build = `\ref`, `\pageref`, `\eqref`, `\autoref`, `\cref`, `\nameref`, `\figref`, `\tabref`, `\eqnref`, `\secref`, `\chapref`, `\appref`, `\hyperref[...]` in included files. "Refs elsewhere" = refs in non-included files.

| Label | Defined at | In build | Refs in build | Refs elsewhere |
|---|---|---|---|---|
| `app:reproducibility` | `appendices/a-reproducibility-checklist.tex:2` | no | 1 | 0 |
| `app:configuration-probes` | `appendices/a-reproducibility-checklist.tex:13` | no | 0 | 0 |
| `tab:configuration-probes` | `appendices/a-reproducibility-checklist.tex:96` | no | 0 | 1 |
| `app:platform-record` | `appendices/a-reproducibility-checklist.tex:100` | no | 0 | 0 |
| `tab:platform-record` | `appendices/a-reproducibility-checklist.tex:149` | no | 0 | 2 |
| `app:flat-mode-setup` | `appendices/a-reproducibility-checklist.tex:153` | no | 1 | 0 |
| `chap:introduction` | `chapters/00-introduction.tex:2` | yes | 0 | 0 |
| `sec:intro-objective` | `chapters/00-introduction.tex:81` | yes | 1 | 0 |
| `chap:theoretical-background` | `chapters/01-theoretical-background.tex:2` | yes | 0 | 0 |
| `chap:experimental-platform` | `chapters/02-experimental-platform.tex:2` | yes | 0 | 1 |
| `sec:llm-inference-foundations` | `chapters/sections/00-llm-inference-foundations.tex:3` | yes | 0 | 0 |
| `fig:transformer-overview` | `chapters/sections/00-llm-inference-foundations.tex:48` | yes | 2 | 0 |
| `eq:scaled-dot-product-attention` | `chapters/sections/00-llm-inference-foundations.tex:55` | yes | 1 | 0 |
| `sec:model-weights` | `chapters/sections/00a-model-weights.tex:2` | yes | 1 | 0 |
| `eq:weights-activations` | `chapters/sections/00a-model-weights.tex:17` | yes | 1 | 0 |
| `sec:inference-engines` | `chapters/sections/00b-inference-engines.tex:2` | yes | 0 | 0 |
| `sec:autoregressive-kv` | `chapters/sections/00c-autoregressive-kv.tex:2` | yes | 1 | 0 |
| `eq:autoregressive-factorization` | `chapters/sections/00c-autoregressive-kv.tex:9` | yes | 0 | 0 |
| `sec:kv-logical-physical` | `chapters/sections/00c-autoregressive-kv.tex:69` | yes | 1 | 0 |
| `fig:inference-memory-lifetimes` | `chapters/sections/00c-autoregressive-kv.tex:112` | yes | 1 | 0 |
| `sec:cpu-memory-systems` | `chapters/sections/01-cpu-memory-systems.tex:2` | yes | 2 | 0 |
| `sec:hpc-primer` | `chapters/sections/01-hpc-and-clusters.tex:6` | no | 0 | 0 |
| `fig:workstation-vs-cluster` | `chapters/sections/01-hpc-and-clusters.tex:100` | no | 0 | 1 |
| `sec:xeon-max-processor` | `chapters/sections/02-xeon-max-processor.tex:6` | yes | 0 | 0 |
| `sec:xeon-max-tiles` | `chapters/sections/02-xeon-max-processor.tex:20` | yes | 0 | 0 |
| `fig:node-locality` | `chapters/sections/02-xeon-max-processor.tex:114` | yes | 3 | 0 |
| `sec:xeon-max-cores` | `chapters/sections/02-xeon-max-processor.tex:118` | yes | 1 | 0 |
| `sec:xeon-max-isa` | `chapters/sections/02-xeon-max-processor.tex:139` | yes | 0 | 0 |
| `sec:xeon-max-peaks` | `chapters/sections/02-xeon-max-processor.tex:167` | yes | 1 | 0 |
| `tab:xeon-max-peaks` | `chapters/sections/02-xeon-max-processor.tex:236` | yes | 5 | 0 |
| `sec:xeon-max-platform` | `chapters/sections/02b-memory-subsystem.tex:6` | yes | 2 | 0 |
| `sec:memory-hierarchy` | `chapters/sections/02b-memory-subsystem.tex:21` | yes | 0 | 0 |
| `sec:hbm-modes` | `chapters/sections/02b-memory-subsystem.tex:56` | yes | 1 | 0 |
| `fig:hbm-modes` | `chapters/sections/02b-memory-subsystem.tex:160` | yes | 1 | 0 |
| `sec:cache-mode` | `chapters/sections/02b-memory-subsystem.tex:193` | yes | 2 | 0 |
| `sec:hbm-clustering` | `chapters/sections/02b-memory-subsystem.tex:247` | yes | 3 | 0 |
| `sec:sd650-node` | `chapters/sections/02c-sd650-v3-node.tex:6` | yes | 1 | 1 |
| `sec:cresco8` | `chapters/sections/03-cresco8-cluster.tex:6` | yes | 0 | 0 |
| `sec:cresco8-scheduler` | `chapters/sections/03-cresco8-cluster.tex:26` | yes | 0 | 0 |
| `sec:cresco8-storage` | `chapters/sections/03-cresco8-cluster.tex:48` | yes | 0 | 0 |
| `sec:cresco8-software` | `chapters/sections/03-cresco8-cluster.tex:69` | yes | 0 | 0 |
| `sec:cresco8-observed` | `chapters/sections/03-cresco8-cluster.tex:82` | yes | 5 | 3 |
| `tab:cresco8-manifest` | `chapters/sections/03-cresco8-cluster.tex:175` | yes | 2 | 1 |
| `fig:cresco8-lstopo` | `chapters/sections/03-cresco8-cluster.tex:202` | yes | 1 | 1 |
| `sec:platform-llm` | `chapters/sections/03b-platform-llm.tex:6` | yes | 2 | 0 |
| `sec:platform-nominal-roofline` | `chapters/sections/03b-platform-llm.tex:20` | yes | 0 | 0 |
| `tab:nominal-ridge` | `chapters/sections/03b-platform-llm.tex:57` | yes | 1 | 0 |
| `sec:platform-capacity` | `chapters/sections/03b-platform-llm.tex:73` | yes | 2 | 0 |
| `tab:model-capacity` | `chapters/sections/03b-platform-llm.tex:122` | yes | 1 | 0 |
| `sec:platform-token-bounds` | `chapters/sections/03b-platform-llm.tex:137` | yes | 1 | 0 |
| `eq:token-bound` | `chapters/sections/03b-platform-llm.tex:145` | yes | 1 | 0 |
| `tab:token-bounds` | `chapters/sections/03b-platform-llm.tex:193` | yes | 2 | 0 |
| `sec:platform-concurrency` | `chapters/sections/03b-platform-llm.tex:197` | yes | 2 | 0 |
| `sec:measured-memory` | `chapters/sections/03c-hardware-measurements.tex:6` | yes | 3 | 0 |
| `sec:measured-local-memory` | `chapters/sections/03c-hardware-measurements.tex:34` | yes | 0 | 0 |
| `fig:flat-read-scaling` | `chapters/sections/03c-hardware-measurements.tex:51` | yes | 1 | 0 |
| `tab:flat-memory-references` | `chapters/sections/03c-hardware-measurements.tex:95` | yes | 2 | 0 |
| `sec:measured-placement` | `chapters/sections/03c-hardware-measurements.tex:99` | yes | 0 | 0 |
| `tab:flat-node-placement` | `chapters/sections/03c-hardware-measurements.tex:159` | yes | 1 | 0 |
| `sec:measured-cache` | `chapters/sections/03c-hardware-measurements.tex:163` | yes | 0 | 0 |
| `fig:cache-working-set` | `chapters/sections/03c-hardware-measurements.tex:180` | yes | 1 | 0 |
| `sec:measured-projections` | `chapters/sections/03c-hardware-measurements.tex:190` | yes | 3 | 0 |
| `fig:measured-projection-rooflines` | `chapters/sections/03c-hardware-measurements.tex:213` | yes | 1 | 0 |
| `sec:memory-requirements` | `chapters/sections/04-performance-background.tex:2` | yes | 2 | 0 |
| `tab:inference-data` | `chapters/sections/04-performance-background.tex:38` | yes | 1 | 0 |
| `eq:weight-payload` | `chapters/sections/04-performance-background.tex:45` | yes | 0 | 0 |
| `eq:kv-live-payload` | `chapters/sections/04-performance-background.tex:64` | yes | 0 | 0 |
| `eq:inference-allocation-budget` | `chapters/sections/04-performance-background.tex:83` | yes | 0 | 0 |
| `sec:performance-background` | `chapters/sections/04-performance-background.tex:100` | yes | 0 | 0 |
| `sec:roofline` | `chapters/sections/04-performance-background.tex:130` | yes | 2 | 0 |
| `eq:arithmetic-intensity` | `chapters/sections/04-performance-background.tex:139` | yes | 1 | 0 |
| `eq:roofline` | `chapters/sections/04-performance-background.tex:156` | yes | 1 | 0 |
| `fig:roofline` | `chapters/sections/04-performance-background.tex:242` | yes | 1 | 0 |
| `sec:reuse-traffic` | `chapters/sections/04-performance-background.tex:268` | yes | 1 | 0 |
| `sec:littles-law` | `chapters/sections/04-performance-background.tex:303` | yes | 2 | 0 |
| `eq:little` | `chapters/sections/04-performance-background.tex:309` | yes | 2 | 0 |
| `sec:metrics` | `chapters/sections/05-inference-metrics.tex:6` | yes | 0 | 1 |
| `tab:inference-metrics` | `chapters/sections/05-inference-metrics.tex:90` | yes | 1 | 0 |
| `eq:tpot` | `chapters/sections/05-inference-metrics.tex:97` | yes | 0 | 0 |
| `sec:methodology` | `chapters/sections/07-thesis-methodology.tex:6` | no | 0 | 0 |
| `tab:research-questions` | `chapters/sections/07-thesis-methodology.tex:67` | no | 0 | 1 |
| `fig:experimental-sequence` | `chapters/sections/07-thesis-methodology.tex:153` | no | 0 | 1 |
| `tab:experimental-factors` | `chapters/sections/07-thesis-methodology.tex:247` | no | 0 | 1 |
| `tab:validity` | `chapters/sections/07-thesis-methodology.tex:420` | no | 0 | 1 |

Summary:

| Check | Result |
|---|---|
| Labels defined in included files | 71 (none commented out) |
| Included labels never referenced in build | **24** (listed below) |
| `\ref`-type commands to labels that do not exist | **2** (both `\appref` to appendix labels; see section 2) |
| Refs in non-included files | 16 (all targets are defined in included files, except the appendix refs above) |

Included labels never referenced in build (24):

`chap:introduction`, `chap:theoretical-background`, `chap:experimental-platform` (referenced only from `01-hpc-and-clusters`, not in build), `sec:llm-inference-foundations`, `sec:inference-engines`, `eq:autoregressive-factorization`, `sec:xeon-max-processor`, `sec:xeon-max-tiles`, `sec:xeon-max-isa`, `sec:memory-hierarchy`, `sec:cresco8`, `sec:cresco8-scheduler`, `sec:cresco8-storage`, `sec:cresco8-software`, `sec:platform-nominal-roofline`, `sec:measured-local-memory`, `sec:measured-placement`, `sec:measured-cache`, `eq:weight-payload`, `eq:kv-live-payload`, `eq:inference-allocation-budget`, `sec:performance-background`, `sec:metrics` (referenced only from `07-thesis-methodology`, not in build), `eq:tpot`.

---

## 4. Figures

Files in `thesis/figures/` and `thesis/figures/hw-characterisation/` (29 entries). Usage is by `\includegraphics` or `\input` in an included file.

| File | Status | Used at |
|---|---|---|
| `figures/aurora-bfs-performance.png` | UNUSED | - |
| `figures/aurora-blade-block-diagram.png` | UNUSED | - |
| `figures/aurora-hacc-performance.png` | UNUSED | - |
| `figures/aurora-loaded-latency.png` | UNUSED | - |
| `figures/aurora-modes-matrix.png` | UNUSED | - |
| `figures/aurora-qmcpack-performance.png` | UNUSED | - |
| `figures/cresco8-cpu-node-diagram.png` | UNUSED | - |
| `figures/cresco8-hbm-node-lstopo.png` | used | `chapters/sections/03-cresco8-cluster.tex:196` (includegraphics) |
| `figures/dw612s-enclosure-nodes.png` | UNUSED | - |
| `figures/dw612s-water-manifold.png` | UNUSED | - |
| `figures/hw-characterisation/cache-working-set.tex` | used | `chapters/sections/03c-hardware-measurements.tex:175` (input) |
| `figures/hw-characterisation/flat-read-scaling.tex` | used | `chapters/sections/03c-hardware-measurements.tex:47` (input) |
| `figures/hw-characterisation/projection-rooflines.tex` | used | `chapters/sections/03c-hardware-measurements.tex:208` (input) |
| `figures/inference-memory-lifetimes.tex` | used | `chapters/sections/00c-autoregressive-kv.tex:100` (input) |
| `figures/lenovo-lp1738-flat-quad.png` | UNUSED | - |
| `figures/lenovo-lp1738-flat-snc4.png` | UNUSED | - |
| `figures/lenovo-lp1738-stream-bandwidth.png` | UNUSED | - |
| `figures/llmcpu-amx-architecture.png` | UNUSED | - |
| `figures/llmcpu-core-count-metrics.png` | UNUSED | - |
| `figures/llmcpu-cpu-vs-gpu-bs1.png` | UNUSED | - |
| `figures/llmcpu-gemm-throughput.png` | UNUSED | - |
| `figures/llmcpu-memory-clustering-modes.png` | UNUSED | - |
| `figures/llmcpu-numa-config-metrics.png` | UNUSED | - |
| `figures/llmcpu-pcie-breakdown.png` | UNUSED | - |
| `figures/rm100-cdu.jpg` | UNUSED | - |
| `figures/sd650v3-block-diagram.png` | UNUSED | - |
| `figures/sd650v3-front-view.png` | UNUSED | - |
| `figures/sd650v3-internals-angled.jpg` | UNUSED | - |
| `figures/transformer-overview.tex` | used | `chapters/sections/00-llm-inference-foundations.tex:38` (input) |

Summary: 29 entries, 6 used (1 PNG, 2 top-level TikZ, 3 hw-characterisation pgfplots), **23 unused** (all PNG/JPG). No figure file is referenced from a non-included file. The only `\includegraphics` in the whole repo (outside the class file) is line 196 of `03-cresco8-cluster.tex`. Other figures are inline TikZ/pgfplots drawings in `\begin{tikzpicture}` blocks.

---

## 5. Citations

Source: `\cite`, `\citep`, `\citet`, `\citeauthor`, `\citeyear`, `\nocite` and variants, in all `.tex` files. Keys: 41 distinct cited keys, 88 occurrences (84 in build files, 4 in non-included files). BibTeX file: 61 entries.

| Key | Occurrences | In build | Files (in build) |
|---|---|---|---|
| `agrawal2025evaluating` | 2 | 2 | 05-inference-metrics |
| `ainslie2023gqa` | 1 | 1 | 00c-autoregressive-kv |
| `anandtech2021goldencove` | 1 | 1 | 02-xeon-max-processor |
| `cresco8doc` | 3 | 3 | 03-cresco8-cluster |
| `eneapress` | 1 | 1 | 03-cresco8-cluster |
| `fang2025kvplacement` | 1 | 1 | 00-introduction |
| `goto2026aurorahpl` | 1 | 1 | 02-experimental-platform |
| `grattafiori2024llama3` | 1 | 1 | 03b-platform-llm |
| `hwbench2026` | 6 | 4 | 03-cresco8-cluster, 03c-hardware-measurements, 07-thesis-methodology (not in build), a-reproducibility-checklist (not in build) |
| `ibeid2025aurora` | 6 | 6 | 00-introduction, 01-cpu-memory-systems, 02-experimental-platform, 02b-memory-subsystem, 03b-platform-llm |
| `intel8592` | 1 | 1 | 03-cresco8-cluster |
| `intel9480` | 2 | 2 | 02-xeon-max-processor |
| `intelarchday2021` | 3 | 3 | 02-xeon-max-processor |
| `intelmaxoverview` | 10 | 10 | 00-introduction, 01-cpu-memory-systems, 02-xeon-max-processor, 02b-memory-subsystem |
| `intelmaxtuning` | 3 | 3 | 02b-memory-subsystem |
| `kwon2023pagedattention` | 2 | 2 | 00b-inference-engines, 00c-autoregressive-kv |
| `linuxnumaperf` | 2 | 2 | 01-cpu-memory-systems, 02b-memory-subsystem |
| `linuxnumapolicy2026` | 1 | 1 | 01-cpu-memory-systems |
| `linuxxstate` | 1 | 1 | 02-xeon-max-processor |
| `little1961proof` | 1 | 1 | 04-performance-background |
| `llamacpp2026` | 1 | 1 | 03b-platform-llm |
| `llamacppproject2026` | 1 | 1 | 00b-inference-engines |
| `lp1603` | 3 | 3 | 02b-memory-subsystem, 02c-sd650-v3-node |
| `lp1738` | 10 | 8 | 02-xeon-max-processor, 02b-memory-subsystem, a-reproducibility-checklist (not in build) |
| `metallamamodel2026` | 1 | 1 | 00-llm-inference-foundations |
| `na2024llmcpu` | 5 | 5 | 00-introduction, 02b-memory-subsystem, 03b-platform-llm, 04-performance-background |
| `nassif2022sapphire` | 2 | 2 | 02-xeon-max-processor |
| `nerscroofline2026` | 2 | 2 | 04-performance-background |
| `peng2017hybridmemory` | 1 | 1 | 02b-memory-subsystem |
| `pope2023efficient` | 1 | 1 | 00c-autoregressive-kv |
| `pytorchloading2026` | 1 | 1 | 00a-model-weights |
| `reguly2023xeonmax` | 1 | 1 | 00-introduction |
| `salaria2025metametrics` | 1 | 0 | 07-thesis-methodology (not in build) |
| `shazeer2019mqa` | 1 | 1 | 00c-autoregressive-kv |
| `shen2023efficientcpu` | 1 | 1 | 00-introduction |
| `sheng2023flexgen` | 1 | 1 | 00-introduction |
| `vaswani2017attention` | 1 | 1 | 00-llm-inference-foundations |
| `vllm2026` | 2 | 2 | 00b-inference-engines, 05-inference-metrics |
| `vllmprefix2026` | 1 | 1 | 00c-autoregressive-kv |
| `williams2009roofline` | 1 | 1 | 04-performance-background |
| `yu2022orca` | 1 | 1 | 00b-inference-engines |

Summary:

| Check | Result |
|---|---|
| Cited keys undefined in `references.bib` | **0** |
| Keys cited in build | 40 |
| Keys cited only from non-built files | 1: `salaria2025metametrics` (only in `07-thesis-methodology.tex`) |
| Keys in bib never cited anywhere | 20: `dongarra2026gpus`, `intelmax`, `eneacresco8slides`, `zhang2026cacheresident`, `jang2026itme`, `zhang2024nomad`, `wei2025tmac`, `zuo2026fairyfuse`, `kurt2026quantization`, `malakhov2025medlocalgpt`, `chen2025ktransformers`, `he2024distributedcpu`, `lu2026thinfer`, `yuan2024roofline`, `chen2026memorybound`, `bi2026rooflinebench`, `arif2026inferencescaling`, `stuhlmann2025bench360`, `li2024hardwareperspective`, `jang2026hymcache` |
| Keys in bib not cited in build | 21 (the 20 above plus `salaria2025metametrics`) |

---

## 6. Markers

Scope: every marker call in `thesis/chapters/`, `thesis/chapters/sections/`, `thesis/front-matter/`, `thesis/appendices/`, plus `thesis/thesis.tex`.

Real calls: **20** (all `\todo`, `\info`, `\unsure` with `[inline,size=\normalsize]`). **Rendered: 20 of 20.** No marker is commented out. Not rendered: 0.

The following are not calls and are excluded from the 20:
- `thesis/thesis.tex:55-59`: the macro definitions `\unsure`, `\change`, `\info`, `\improvement`, `\thiswillnotshow` (each contains `\todo`). `\change`, `\improvement`, `\thiswillnotshow` are never called anywhere in the repo.

Literal markers outside marker calls:
- `thesis/thesis.tex:4`: `% Thesis Title: TODO` (comment; not rendered).
- `thesis/thesis.tex:178`: `\title{TODO}` (rendered as literal text on the title page).

| # | File:line | Cmd | Rendered | First ~15 words |
|---|---|---|---|---|
| 1 | `chapters/00-introduction.tex:64` | `\info` | yes | NOTE (INT-2): The motivation was rewritten as a causal argument. Removed: "Providing useful inference performance |
| 2 | `chapters/00-introduction.tex:99` | `\todo` | yes | Formulate the research questions once the thesis direction and experimental results are clearer. |
| 3 | `chapters/00-introduction.tex:104` | `\todo` | yes | Describe the thesis contributions once the research questions and results are clearer. |
| 4 | `chapters/00-introduction.tex:109` | `\todo` | yes | Define the thesis scope once the research questions and experimental plan are clearer. |
| 5 | `chapters/00-introduction.tex:114` | `\todo` | yes | TODO: Write the thesis organisation once the thesis is complete, describing the final chapters and |
| 6 | `chapters/02-experimental-platform.tex:16` | `\info` | yes | NOTE (INT-4): Removed the closing clause promising a later chapter on the behaviour of real |
| 7 | `chapters/sections/00-llm-inference-foundations.tex:28` | `\unsure` | yes | REVIEW (BG-1d): The pre-normalised layer in Fig. fig:transformer-overview is still cited to metallamamodel2026 (a source-code |
| 8 | `chapters/sections/00-llm-inference-foundations.tex:75` | `\info` | yes | NOTE (BG-6): The attention mask in eq:scaled-dot-product-attention was renamed from (C ) to ( M |
| 9 | `chapters/sections/00a-model-weights.tex:87` | `\info` | yes | NOTE (BG-1f): Removed the citation llamacppproject2026 from the sentence above, since it is a logical |
| 10 | `chapters/sections/00b-inference-engines.tex:22` | `\todo` | yes | TODO (BG-2): Add a forward reference here to the chapter that describes the C engine |
| 11 | `chapters/sections/00b-inference-engines.tex:82` | `\info` | yes | NOTE (BG-1b): Removed the citation na2024llmcpu from the fixed-overhead sentence above and rephrased it as |
| 12 | `chapters/sections/00b-inference-engines.tex:88` | `\info` | yes | NOTE (BG-2): Deleted or recast as description in this section: (i) the rule that the |
| 13 | `chapters/sections/00c-autoregressive-kv.tex:125` | `\info` | yes | NOTE (BG-2): The rule that capacity models state their attention and sharing assumptions was recast |
| 14 | `chapters/sections/01-cpu-memory-systems.tex:93` | `\info` | yes | NOTE (BG-2): The rule that observed page placement and the loading mechanism must support a |
| 15 | `chapters/sections/03-cresco8-cluster.tex:94` | `\todo` | yes | TODO (INT-4): The paragraph "The Flat-mode node" below already describes the Flat-mode node and its |
| 16 | `chapters/sections/03b-platform-llm.tex:14` | `\info` | yes | NOTE (INT-4): Removed the promise that the following chapter compares what and vLLM achieve against |
| 17 | `chapters/sections/04-performance-background.tex:102` | `\info` | yes | NOTE (BG-3): The former Section 2.6 ("Memory requirements and performance models") was split in two. |
| 18 | `chapters/sections/05-inference-metrics.tex:13` | `\unsure` | yes | REVIEW (BG-1e): The definitions of TTFT and TPOT are supported by Sec. 2.2 of agrawal2025evaluating |
| 19 | `chapters/sections/05-inference-metrics.tex:118` | `\info` | yes | NOTE (BG-2): Reporting rules removed or recast as description in this section, with appendix coverage: |
| 20 | `front-matter/abstract.tex:2` | `\todo` | yes | TODO: Write the abstract once the whole thesis is complete and polished, including the experimental |

Summary: 20 calls, 20 rendered. Marker box words (excluded from prose counts): Ch.1 188, Ch.2 802, Ch.3 118, abstract 18 (total 1126). Non-included files (`01-hpc-and-clusters`, `07-thesis-methodology`, appendix, acknowledgements, quotation) contain **0** marker calls.

---

## 7. Per-section table, Chapters 1-3

Source file = the `\input`ed file that holds the section. Start and next-start pages come from named PDF destinations (`section.N.M`), printed = PDF - 5, and match `thesis.toc`. "Pages (start diff)" = next start minus start, in whole pages.

Word counts: prose = active text with comments, marker boxes, math, code environments (TikZ, pgfplots, listings, equation), refs, cites, labels, `\includegraphics`, `\input`, `\url` and headings removed. Table words = cell text in table/tabular environments, excluding captions. Caption words = `\caption` text in figure and table environments. Marker words are excluded from prose (see section 6).

| Sec | Title (from TOC) | Source file | Start (printed / PDF) | Next start (printed / PDF) | Pages (start diff) | Prose words | Table words | Caption words | Figure env | Table env | Inline TikZ/pgfplots | Marker calls (words) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1.1 | Motivation | `chapters/00-introduction.tex` | 1 / 6 | 2 / 7 | 1 | 475 | 0 | 0 | 0 | 0 | 0 | 1 (130) |
| 1.2 | Objective and scope | `chapters/00-introduction.tex` | 2 / 7 | 3 / 8 | 1 | 107 | 0 | 0 | 0 | 0 | 0 | 3 (38) |
| 1.3 | Thesis organisation | `chapters/00-introduction.tex` | 3 / 8 | 4 / 9 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 (20) |
| 2.1 | Transformer computation | `chapters/sections/00-llm-inference-foundations.tex` | 4 / 9 | 6 / 11 | 2 | 344 | 0 | 72 | 1 | 0 | 1 | 2 (146) |
| 2.2 | Model weights: representation, loading and use | `chapters/sections/00a-model-weights.tex` | 6 / 11 | 7 / 12 | 1 | 632 | 0 | 0 | 0 | 0 | 0 | 1 (38) |
| 2.3 | Autoregressive inference and KV state | `chapters/sections/00c-autoregressive-kv.tex` | 7 / 12 | 9 / 14 | 2 | 794 | 0 | 107 | 1 | 0 | 1 | 1 (60) |
| 2.4 | Inference engines and CPU execution | `chapters/sections/00b-inference-engines.tex` | 9 / 14 | 12 / 17 | 3 | 550 | 0 | 0 | 0 | 0 | 0 | 3 (200) |
| 2.5 | CPU memory systems | `chapters/sections/01-cpu-memory-systems.tex` | 12 / 17 | 13 / 18 | 1 | 678 | 0 | 0 | 0 | 0 | 0 | 1 (45) |
| 2.6 | Memory requirements | `chapters/sections/04-performance-background.tex` | 13 / 18 | 15 / 20 | 2 | 376 | 164 | 20 | 0 | 1 | 0 | 0 (0) |
| 2.7 | Performance models | `chapters/sections/04-performance-background.tex` | 15 / 20 | 18 / 23 | 3 | 828 | 0 | 74 | 1 | 0 | 1 | 1 (101) |
| 2.8 | Performance metrics | `chapters/sections/05-inference-metrics.tex` | 18 / 23 | 21 / 26 | 3 | 260 | 204 | 16 | 0 | 1 | 0 | 2 (212) |
| 3.1 | The Xeon CPU Max 9480 processor | `chapters/sections/02-xeon-max-processor.tex` | 21 / 26 | 24 / 29 | 3 | 847 | 118 | 85 | 1 | 1 | 1 | 0 (0) |
| 3.2 | The memory subsystem | `chapters/sections/02b-memory-subsystem.tex` | 24 / 29 | 28 / 33 | 4 | 1582 | 0 | 51 | 1 | 0 | 1 | 0 (0) |
| 3.3 | The SD650 V3 node | `chapters/sections/02c-sd650-v3-node.tex` | 28 / 33 | 28 / 33 | 0 (shares page with 3.4) | 178 | 0 | 0 | 0 | 0 | 0 | 0 (0) |
| 3.4 | CRESCO8 | `chapters/sections/03-cresco8-cluster.tex` | 28 / 33 | 31 / 36 | 3 | 792 | 213 | 55 | 1 | 1 | 0 | 1 (50) |
| 3.5 | What the platform implies for LLM inference | `chapters/sections/03b-platform-llm.tex` | 31 / 36 | 34 / 39 | 3 | 689 | 331 | 130 | 0 | 3 | 0 | 1 (32) |
| 3.6 | Measured memory performance | `chapters/sections/03c-hardware-measurements.tex` | 34 / 39 | 37 / 42 | 3 | 635 | 151 | 127 | 2 | 2 | 2 | 0 (0) |
| 3.7 | Measured projection Rooflines | `chapters/sections/03c-hardware-measurements.tex` | 37 / 42 | 38 / 43 (Bibliography) | 1 | 264 | 0 | 26 | 1 | 0 | 1 | 0 (0) |

Per-chapter totals (chapter-level pre-section text included):

| Chapter | Source files | Prose | Table | Captions | Figure env | Table env | Inline TikZ/pgfplots | Marker calls (words) | Body pages |
|---|---|---|---|---|---|---|---|---|---|
| Ch.1 Introduction | `chapters/00-introduction.tex` | 582 | 0 | 0 | 0 | 0 | 0 | 5 (188) | 3 (PDF 6-8) |
| Ch.2 Background | `chapters/01-theoretical-background.tex` + 8 section files | 4522 | 368 | 289 | 3 | 2 | 3 | 11 (802) | 17 (PDF 9-25) |
| Ch.3 Hardware Characterisation | `chapters/02-experimental-platform.tex` + 6 section files | 5078 | 813 | 474 | 6 | 7 | 5 | 3 (118) | 17 (PDF 26-42) |

Figures and tables overall in Ch.2-3: 9 figure environments, 9 table environments (table and tabular), 8 inline TikZ/pgfplots drawings or input figures. Tables per section are the `table`-environment count; standalone `tabular`-family environments are included in that count.

Note on section 3.3: its heading and first text share PDF page 33 with 3.4, so its page range is 0.

---

## 8. Non-included files

Word counts use the same method as section 7. These files are not `\input`ed by `thesis.tex` and do not appear in the build. Their text is therefore not in the PDF.

| File | Chunk | Prose | Table | Captions | Figure env | Table env | Inline TikZ | Markers |
|---|---|---|---|---|---|---|---|---|
| `chapters/sections/01-hpc-and-clusters.tex` | 1 section: "Supercomputers, clusters and nodes" | 514 | 0 | 54 | 1 | 0 | 1 | 0 |
| `chapters/sections/07-thesis-methodology.tex` | 1 section: "Focused experimental design" | 1646 | 563 | 34 | 1 | 3 | 1 | 0 |
| `appendices/a-reproducibility-checklist.tex` | pre-section text | 61 | 0 | 0 | 0 | 0 | 0 | 0 |
| (same file) | "Configuration probes" | 75 | 202 | 25 | 0 | 1 | 0 | 0 |
| (same file) | "Minimum platform record" | 11 | 117 | 7 | 0 | 1 | 0 | 0 |
| (same file) | "Exposing HBM in Flat mode" | 85 | 0 | 0 | 0 | 0 | 0 | 0 |
| (appendix total) | | 232 | 319 | 32 | 0 | 2 | 0 | 0 |
| `front-matter/acknowledgements.tex` (not in build) | | 185 | 0 | 0 | 0 | 0 | 0 | 0 |
| `front-matter/quotation.tex` (not in build) | | 19 | 0 | 0 | 0 | 0 | 0 | 0 |

Note: the appendix is commented out in `thesis.tex:216-217`, and the acknowledgements and quotation are commented out at `thesis.tex:202` and `:220`. Both `01-hpc-and-clusters.tex` and `07-thesis-methodology.tex` are unused by the build.

Note on the abstract (in build, `front-matter/abstract.tex`): prose words = **0**. The file holds only the `\todo` marker (18 words inside it).

---

## 9. Other findings

| # | Location | Finding |
|---|---|---|
| 1 | `thesis/thesis.tex:146` vs `:160` | `\lstdefinestyle{myStyle}` is defined, but `\lstset{style=mystyle}` uses a different case. No build error, so the custom style is silently not applied. Check intent. |
| 2 | `thesis/thesis.tex:178` | `\title{TODO}` renders the literal word "TODO" on the title page. |
| 3 | `thesis/front-matter/abstract.tex:2` | Abstract contains only a `\todo`. Prose = 0 words. |
| 4 | `thesis/thesis.tex:216-217` | `\appendix` and `\input{appendices/a-reproducibility-checklist}` are commented out. This causes the 2 undefined refs (`app:flat-mode-setup`, `app:reproducibility`). |
| 5 | Log warnings (`build/thesis.log`) | The log reports the undefined refs "on page 25" and "on page 29" (printed numbering), which is PDF 30 and PDF 34. Both fall in Ch.3 (section 3.2 and 3.4). |
| 6 | `thesis/thesis.tex:55-59` | `\change`, `\improvement`, `\thiswillnotshow` are defined but never called. |
| 7 | Page-count cross-check | `pypdf` is not installed. Page numbers were taken from the PDF's own named destinations (198 dests). Every section's printed page matches the `.toc` entry. |
