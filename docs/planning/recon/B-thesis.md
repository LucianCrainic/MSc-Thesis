# B-thesis recon (read-only), 5 December 2026

Repo: `<thesis repo>`, branch `docs/chapters-4-9-skeleton` = develop 46a05d3. Ch3 branch = `docs/ch3-quadrant-snc4` @68eb6d5 ("ch3" below). Paths are repo-relative; no `develop` prefix means develop. No host names are written here.

Headline findings (details in the numbered sections):
- Plan line numbers for `T:` files are stale (pre-28-Nov condensation). E.g. `03-cresco8-cluster.tex:183-185` does not exist (file has 127 lines). Use the current lines given below.
- Plan §9 item 6 is already resolved in text on develop AND ch3: "The tiers are not additive." (`03c:129`).
- Plan §8 claims that T1/T2/T4 keys and the vLLM metrics page are not in `references.bib`; that is stale: all 71 keys the plan names in §8 are in `references.bib`, and `vllm2026` already IS the vLLM metrics design page.
- Styles `hw bench axis/hbm/ddr` are defined inside a `\begingroup` in `03c`, so they are NOT visible to plots in other chapters.
- No siunitx, no cleveref, no booktabs rules in use; tables use a custom colour-row system.

---------------------------------------------------------------------
## 1. Chapter-to-file map

`thesis/thesis.tex:209-213`:
```
\mainmatter
% ================== CHAPTERS ==================
\input{chapters/00-introduction}
\input{chapters/01-theoretical-background}
\input{chapters/02-experimental-platform}
```
Files are numbered from 00, so Chapter N = file number N-1. Each chapter file holds `\chapter{..}`, `\label{chap:..}`, an intro, then `\input{chapters/sections/..}` lines, ending with `\cleardoublepage` (Ch2 `01-theoretical-background.tex:18`; Ch3 `02-experimental-platform.tex:23`; Ch1 has no `\cleardoublepage` and no section `\input`s: its sections are inline, `00-introduction.tex:4,53,75`). Chapter labels: `chap:introduction` (`00-introduction.tex:2`), `chap:theoretical-background` (`01-...:2`), `chap:experimental-platform` (`02-...:2`). Paths are relative to `thesis/` (`graphicspath{{figures/}}`, `thesis.tex:63`).

| Chapter | File | Section files `\input` (in order) |
|---|---|---|
| 1 Introduction | `thesis/chapters/00-introduction.tex` | none (inline sections) |
| 2 Background | `thesis/chapters/01-theoretical-background.tex:10-16` | `00-llm-inference-foundations`, `00a-model-weights`, `00c-autoregressive-kv`, `01-cpu-memory-systems`, `04-performance-background`, `05-inference-metrics`, `06-related-work` |
| 3 Hardware Characterisation | `thesis/chapters/02-experimental-platform.tex:13-21` | `02-xeon-max-processor`, `\FloatBarrier`, `02b-memory-subsystem`, `\FloatBarrier`, `03-cresco8-cluster`, `\FloatBarrier`, `03c-hardware-measurements`, `\FloatBarrier`, `03b-platform-llm` |

Unused `.tex` files under `thesis/chapters/sections/` (verified: no `\input` anywhere): `00b-inference-engines.tex` (100 lines, label `sec:inference-engines`, contains `\info` NOTE boxes at :82,:88), `01-hpc-and-clusters.tex` (147 lines, labels `sec:hpc-primer` :6, `fig:workstation-vs-cluster` :100), `02c-sd650-v3-node.tex` (3 lines; comment says "intentionally empty and is no longer \input"), `07-thesis-methodology.tex` (438 lines, `sec:methodology` :6). All other section files are used. Section-file numbering is historical (not chapter numbers): `03b`/`03c` are Ch3 files, `04-06` are Ch2 files.

Proposed names for new chapters (same directory, same pattern, files = chapter-1):
- Ch4 `thesis/chapters/03-engine-design.tex` (`chap:engine-design`)
- Ch5 `thesis/chapters/04-experimental-method.tex` (`chap:experimental-method`)
- Ch6 `thesis/chapters/05-tiers-and-modes.tex` (`chap:tiers-and-modes`)
- Ch7 `thesis/chapters/06-hybrid-placement.tex` (`chap:hybrid-placement`)
- Ch8 `thesis/chapters/07-prefill-context-concurrency.tex` (`chap:prefill-context-concurrency`)
- Ch9 `thesis/chapters/08-conclusion.tex` (`chap:conclusion`)

Wiring: six `\input{chapters/0N-...}` lines in `thesis/thesis.tex` immediately after line 213 (`\input{chapters/02-experimental-platform}`), before the `% ================== APPENDICES` banner at :215. Section files, if used, go in `thesis/chapters/sections/`. Collision warning: prefixes `03`-`07` are already taken in `sections/` by Ch2/Ch3 files (`03-cresco8-cluster`, `04-performance-background`, `05-inference-metrics`, `06-related-work`, `07-thesis-methodology`); so either put the new sections inline in the chapter file (as Ch1 does) or use a distinct, non-colliding prefix. This is a decision for the author.

Appendix and bibliography (`thesis.tex:215-229`):
```
\appendix
\input{appendices/a-reproducibility-checklist}
% \input{front-matter/acknowledgements}   (commented)
\backmatter ... \addcontentsline{toc}{chapter}{Bibliography}
\bibliographystyle{sapthesis}
\bibliography{../bibliography/references}
```
The `.bib` is `bibliography/references.bib` at repo root (1,639 lines, 125 entries); nothing `.bib` exists under `thesis/`. Appendix A labels: `app:reproducibility` :2, `app:configuration-probes` :14, `app:platform-record` :101, `app:flat-mode-setup` :154, `app:cresco8-site` :176, `app:placement-verification` :289, plus `tab:configuration-probes`, `tab:platform-record`, `tab:cresco8-site`, `fig:cresco8-lstopo` (all in `thesis/appendices/a-reproducibility-checklist.tex`). Front matter: `front-matter/abstract.tex` (a `\todo` stub at :2), `acknowledgements.tex`/`quotation.tex` unused. Build: `inv thesis` -> `tectonic --keep-logs --reruns 2` (`tasks.py:24-26`), output `build/thesis.pdf`.

---------------------------------------------------------------------
## 2. Preamble (`thesis/thesis.tex`)

Class: `\documentclass[binding=0.6cm]{sapthesis}` (:16); `sapthesis.cls/.bst/.layout` vendored in `thesis/`.

Packages (:19-52): microtype; babel[english]; fontenc[T1]; hyperref; listings; `xcolor[dvipsnames]` (:24); geometry; caption; `forest[edges]`; subcaption; float; lipsum; `xargs` (:31, provides `\newcommandx`); `booktabs` (:32, loaded but no `\toprule/\midrule` used anywhere in active text); graphicx; makecell; tabularx; xltabular; longtable; `threeparttable` (loaded, unused); amsmath; amssymb; array; enumitem; `colortbl`; `flafter`; `placeins`; `tikz` with `\usetikzlibrary{arrows.meta, positioning, fit, calc}` (:46-47); `pgfplots` with `\pgfplotsset{compat=1.18}` (:48-49; no `\usepgfplotslibrary`, no explicit `pgfplotstable`, yet `\pgfplotstableread` works in `cache-working-set.tex:3`); xurl; `natbib[numbers,sort&compress]` (:51); `todonotes[colorinlistoftodos,prependcaption,textsize=tiny]` (:52). NOT loaded: `siunitx`, `cleveref`, `amsthm`. No `\listoftodos` anywhere.

Custom macros (`thesis.tex`):
- :55 `\newcommandx{\unsure}[2][1=]{\todo[linecolor=red,backgroundcolor=red!25,bordercolor=red,#1]{#2}}`
- :56 `\change` (blue), :57 `\info` (OliveGreen), :58 `\improvement` (Plum), same pattern; :59 `\thiswillnotshow` = `\todo[disable,#1]{#2}`
- :60-62 column types `L{w}`, `Y` (= raggedright X), `P{w}` (raggedright p)
- Colours :65-78: `accent`, `hbmcol`=RGB(213,125,28), `ddrcol`=RGB(55,105,165), `neutralcol`, `citecol`, `figcol`=RGB(130,36,51), `tabcol`, `eqcol`, `seccol`, `tabhead`(=figcol), `tabstripe` F2F4F6, `tabline` D8DEE5
- Reference macros :99-104: `\figref \tabref \eqnref \secref \chapref \appref` (coloured hyperref "Figure~N" etc.; the word is included, so write `\figref{..}` not "Figure~\ref")
- :105 `\eqcaption`
- Table system :113-127: `\headrow`, `\headcell{}`, `\tabstripeRow`, `\tabplainRow`, `\tabrowsep`, `\tabheadrule`, `\tabbottomrule`, `\tabsetup`
- :128-129 `\lcpp`, `\ggml`; :130-145 `boxlabel` env; :146-174 listings styles (`\lstset{style=mystyle}` at :160 vs style defined as `myStyle`: case mismatch, pre-existing); `shell` style.
- Float tuning :82-97 (captions small, labelfont bold, figure labels in `figcol`, table captions at bottom).

Ch3 branch placeholders: `git show docs/ch3-quadrant-snc4:thesis/placeholders.tex` (8 lines, full text):
```
\newif\ifphdraft \phdrafttrue
\newcommand{\phtodo}[2][]{\ifphdraft{\color{red!70!black}\textbf{[TODO #1]} #2}%
  \else\PackageError{placeholders}{Unresolved TODO: #2}{}\fi}
\newcommand{\tbd}[1][]{\ifphdraft{\color{gray}TBD}\else\PackageError{placeholders}{Unfilled cell #1}{}\fi}
\newcommand{\interim}[1]{#1$^{\dagger}$}
\newcommand{\phfigure}[4]{\begin{figure}[tbp]\centering
  \fbox{\parbox[c][#2][c]{0.9\linewidth}{\centering\small\color{gray}PLACEHOLDER: #4}}
  \caption{#3}\label{#1}\end{figure}}
```
Wired in ch3 `thesis/thesis.tex:53-55` (after todonotes, before "Commands and Settings"):
```
% Placeholder macros for measurements still to be run (\phtodo, \tbd,
% \interim, \phfigure); set \phdraftfalse to make any leftover an error.
\input{placeholders}
```
Match with the names/signatures you listed: `\ifphdraft` yes (`\newif`, default true); `\phtodo[tag]{text}` yes ([2][], optional tag); `\tbd[block]` yes ([1][], optional arg only, so `\tbd{}` or `\tbd` both parse; `\tbd[S0]` used); `\interim{v}` yes; `\phfigure{label}{height}{caption}{missing}` yes (#1 label, #2 height, #3 caption, #4 missing-text). Exact match on all five. Notes: `\phfigure` is a floating `[tbp]` figure with its own `\caption`/`\label`; `\phtodo` is NOT a margin note, it is inline coloured text; in draft mode nothing is an error. Not yet on develop, so the skeleton branch has no `placeholders.tex`; if the skeleton uses these macros it depends on merging ch3 (or the file) first. `docs/planning/SNC4-RUN-LIST.md` (ch3 only) documents them.

---------------------------------------------------------------------
## 3. Labels in Chapters 2-3 (develop; `s`=section file; all in `thesis/chapters/sections/` unless noted)

Chapter 2 (Background)
- `00-llm-inference-foundations.tex`: :3 `sec:llm-inference-foundations` (transformer computation); :31 `fig:transformer-overview` (decoder-only transformer figure); :38 `eq:scaled-dot-product-attention`; :51 `eq:weights-activations`
- `00a-model-weights.tex`: :2 `sec:model-weights` (representation, loading, use)
- `00c-autoregressive-kv.tex`: :2 `sec:autoregressive-kv` (autoregressive inference, KV state); :42 `sec:kv-logical-physical` (logical history, physical storage)
- `01-cpu-memory-systems.tex`: :2 `sec:cpu-memory-systems`
- `04-performance-background.tex`: :2 `sec:memory-requirements`; :29 `tab:inference-data` (lifetime, size drivers, access); :36 `eq:weight-payload`; :53 `eq:kv-live-payload`; :72 `sec:performance-background` (performance models); :82 `sec:roofline`; :89 `eq:arithmetic-intensity`; :101 `eq:roofline`; :130 `sec:reuse-traffic`; :148 `sec:littles-law` (bandwidth requires concurrency); :153 `eq:little`
- `05-inference-metrics.tex`: :6 `sec:metrics` (performance metrics); :54 `tab:inference-metrics`; :60 `eq:tpot`
- `06-related-work.tex`: :2 `sec:related-work`; :11 `sec:related-hbm`; :49 `sec:related-tiering`; :78 `sec:related-llm-memory`; :110 `sec:related-cpu`; :136 `sec:related-position`

Chapter 3 (Hardware Characterisation)
- `02-xeon-max-processor.tex`: :6 `sec:xeon-max-processor`; :19 `sec:xeon-max-tiles`; :102 `fig:node-locality` (tile-level locality map); :106 `sec:xeon-max-cores`; :121 `sec:xeon-max-isa`; :145 `sec:xeon-max-peaks`; :212 `tab:xeon-max-peaks` (nominal per-socket peaks)
- `02b-memory-subsystem.tex`: :6 `sec:xeon-max-platform` (memory subsystem); :16 `sec:memory-hierarchy`; :26 `sec:hbm-modes`; :128 `fig:hbm-modes` (three memory modes); :138 `sec:cache-mode`; :165 `sec:hbm-clustering` (clustering and NUMA); :197 `tab:flat-numa-nodes`; :236 `tab:placement-policies`
- `03-cresco8-cluster.tex`: :7 `sec:cresco8`; :10 `sec:sd650-node`; :31 `sec:cresco8-properties`; :53 `sec:cresco8-observed` (observed HBM-node configuration); :122 `tab:cresco8-manifest`
- `03c-hardware-measurements.tex`: :6 `sec:measured-memory`; :38 `sec:measured-local-memory` and :39 `sec:platform-concurrency` (two labels, one subsection); :69 `fig:flat-read-scaling`; :116 `tab:flat-memory-references` (553/261, latencies); :120 `sec:measured-placement` (NUMA locality, capacity); :178 `tab:flat-node-placement` (two-socket placements); :182 `sec:measured-cache`; :199 `fig:cache-working-set`; :208 `sec:measured-projections`; :230 `fig:measured-projection-rooflines`
- `03b-platform-llm.tex`: :6 `sec:platform-llm`; :9 `sec:platform-capacity` (what fits where); :58 `tab:model-capacity`; :72 `sec:platform-token-bounds`; :98 `eq:token-bound`; :157 `tab:token-bounds`; :161 `sec:measured-limits`; :196 `tab:measured-limits`
- Chapter-level: `chap:introduction`, `chap:theoretical-background`, `chap:experimental-platform`; Ch1 `sec:intro-objective` (`00-introduction.tex:54`).
- Labels in unused files (do NOT exist in the build): `sec:inference-engines`, `sec:hpc-primer`, `fig:workstation-vs-cluster`, `sec:methodology`, `tab:research-questions`, `fig:experimental-sequence`, `tab:experimental-factors`, `tab:validity`. Note `sec:inference-engines` is not available although the plan says Ch4 uses "engines (00b)".
- Appendix labels are in section 1.

Labels only on ch3 (added by the diff `git diff develop docs/ch3-quadrant-snc4`):
- `sec:clustering-modes`: ch3 `02b-memory-subsystem.tex:166` (exists on ch3 only)
- `fig:quadrant-vs-snc4`: ch3 `02-xeon-max-processor.tex:44` (ch3 only)
- `tab:snc4-topology`: ch3 `02b-memory-subsystem.tex:239` (ch3 only)
- `sec:snc4-measurements`: ch3 `03c-hardware-measurements.tex:208` (ch3 only; subsection "Quadrant and SNC4")
- `tab:quadrant-snc4-references`: ch3 `03c-hardware-measurements.tex:308` (ch3 only)
- `fig:snc4-read-scaling`: NOT a `\label` line anywhere; on ch3 it is created by the macro call `\phfigure{fig:snc4-read-scaling}{5.6cm}{...}` at ch3 `03c-hardware-measurements.tex:229` (a placeholder figure, not a real plot). Not on develop; not referenced as defined on this branch (`grep` for it on develop = 0 hits).
- Ch3 also changes the Ch3 intro (`02-experimental-platform.tex`) to cite `sec:snc4-measurements`. All six names exist on ch3 and none on develop. `sec:clustering-modes` coexists with develop's `sec:hbm-clustering` (kept on ch3; develop label still present).

---------------------------------------------------------------------
## 4. Conventions in the written chapters

- Chapter file opening: `\chapter{..}\label{chap:..}` then ONE short paragraph stating what the chapter does, with `\secref` pointers (Ch2 `01-theoretical-background.tex:4-8`: "This chapter follows one thread: the payload a model and its runtime must hold, the memory traffic ...". Ch3 `02-experimental-platform.tex:4-11`: "This chapter characterises the hardware under study: ... It describes the processor (\secref{sec:xeon-max-processor}) ... It then measures memory performance (\secref{sec:measured-memory})..."). Ch1 opens straight into `\section{Motivation}` prose. The audit's style sheet says to avoid pure signposts (`docs/reviews/2026-11-27-audit/A0-copyedit-findings.md:295-329`).
- Section file opening: banner comment + `\section` + `\label` (e.g. `02-xeon-max-processor.tex:1-6`: `%====` / `%  The processor: ...` / `%====` / `\section{..}` / `\label{sec:..}`), then prose; subsections use `\subsection{..}` + `\label`.
- Style sheet (author-approved): `A0-copyedit-findings.md:295-329`: British -ise ("characterisation", "quantisation"); KV state vs KV cache; "Flat mode"/"Cache mode"/"HBM-only mode"; "Quadrant"/"SNC4"; decimal GB/GB/s/TB/s for specifications and bandwidth, GiB for system-read values and working sets; thin space `\,` between number and unit; thousands separator `{,}` (e.g. `1{,}159\,GB/s`); dates "11 October 2026"; FLOP/s, TFLOP/s, "operations/byte"; third person present for platform, past tense for measurements; no "k" tokens.
- Units in the source are typed literally, never `\SI`: `553\,GB/s`, `64\,GiB`, `1.99\,GHz`, `1{,}024\,GiB`, ranges with en-dash `542--587\,GB/s` (`03c:48`), brackets for ranges `1{,}159 [1{,}145--1{,}175]` (`03c:155`).
- Tables (`03c:94-117`, `03c:145-179`): `\begin{table}[htbp]\centering\small\tabsetup \begin{tabularx}{\linewidth}{Yrr} \headrow \headcell{..} & .. \\[3pt] \tabheadrule \tabstripeRow ... \\[3pt] \tabrowsep \tabplainRow ... \tabbottomrule \end{tabularx} \caption[short]{long}\label{tab:..}\end{table}`. Rows alternate `\tabstripeRow`/`\tabplainRow`, each row ends `\\[3pt]`, separated by `\tabrowsep`. Caption BELOW the table (`\captionsetup[table]{position=bottom}`, `thesis.tex:84`). No booktabs rules, no `S` columns, no siunitx, no table-notes environment: notes go into the caption (e.g. `03c:173-177` "Cores are per socket, pools (GiB) are whole-node totals and rates are GB/s: launch medians with the range of retained windows in brackets."). Column types `Y`, `P{w}`, `L{w}`, r/l.
- Captions: `\caption[Short title for LoF]{Sentence-case description ending with a full stop. Further explanatory sentences.}` (`03c:66-68`, `:112-115`); figure captions list what markers/bars/lines mean.
- Source-of-numbers comments: file head `03c:1-3`:
  ```
  % Evidence from hw-bench revision 3865c2101dc538908cbb4856eea30674a3958994.
  % The October references follow configs/analysis.json. The November search
  % follows configs/bandwidth_search.json. Both retain individual window records.
  ```
  and inline `%` blocks after the paragraph they support naming CSV, run id, column and row: `03c:57-61` ("542 = October 8 GiB useful read, 56 cores (flat-read-scaling); 553 = October counted (flat-usweep-20261020, principal_memory.csv); 571/587 = November search s0_split_h56 / s1_split_h56 (ranking.csv@3865c21)"), `:92-93`, `:136-137`, `:142-144`. Figure files start with a 2-line comment naming notebook, report, run id and column meaning (e.g. `flat-read-scaling.tex:1-2`). In prose: `\cite{hwbench2026}` and "hw-bench revision \texttt{3865c21}" (`03c:21-23`).
- "Counted" vs "useful" (`03c:12-20`, verbatim):
  "Four byte counts are kept apart: \textbf{useful bytes} are those read by the benchmark; \textbf{counted} (controller) \textbf{bytes} are memory transactions estimated from counters inside the timed window; \textbf{Cache lookup bytes} are requests to the HBM cache in Cache mode; and \textbf{DDR fill bytes} are data the cache fetches from DDR."
- GB vs GiB: `04-performance-background.tex:46-47`: "In this thesis GB denotes \(10^9\) bytes, GiB \(2^{30}\) bytes and KiB \(2^{10}\) bytes." Also `03c:11-12`: "Bandwidth is in decimal GB/s and working sets in GiB." and `03b:54` caption "Weight footprints (GB, \(10^9\) bytes) against HBM capacity (GiB)".
- Measured vs nominal: `02-xeon-max-processor.tex:153-165` (nominal peaks: "This thesis uses Intel's quoted figure of about 1\,TB/s as its nominal HBM reference, and all HBM fractions are stated against it ... Sustainable ceilings are measured in \secref{sec:measured-memory}."); `03c:44-47` ("The ridges below use the counted rates of one October run, 553\,GB/s for HBM (55\% of the nominal 1\,TB/s) and 261\,GB/s for DDR"); `03c:8-23` ("Measured values come from hw-bench revision 3865c21; published and derived values are marked."); `03b:76` ("with nominal values in brackets. Measured ridges use the counted rates ..."); `03b:107-108` ("by the measured ratio, about 2.1 rather than the nominal 3.3").
- Cross references: `\secref/\tabref/\figref/\eqnref/\chapref/\appref` only; chapters cite figures/tables of other chapters this way (e.g. `00-introduction.tex:29` `\tabref{tab:flat-memory-references}`).

---------------------------------------------------------------------
## 5. Figure style

Files read fully: `thesis/figures/hw-characterisation/{flat-read-scaling,cache-working-set,projection-rooflines}.tex`; head of `thesis/figures/{inference-memory-lifetimes,transformer-overview}.tex` (pure TikZ schematics, `\resizebox{\textwidth}{!}`, colours `figcol`, `ddrcol`, `tabline`, `neutralcol`).
- pgfplots compat 1.18 (`thesis.tex:49`). No pgfplots libraries loaded.
- Shared styles: `hw bench axis`, `hw bench hbm`, `hw bench ddr` are defined in `03c-hardware-measurements.tex:25-35` inside `\begingroup` (:25) ... `\endgroup` (:249), so they exist ONLY for figures `\input` inside that group. Definitions: `hw bench axis`: `font=\small, tick label style={font=\scriptsize}, axis line style={black!55}, tick style={black!55}, axis lines=left, grid=major, grid style={black!13}, legend style={draw=none, fill=white, font=\scriptsize}`; `hw bench hbm`: `hbmcol!85!black, thick, mark=*, mark size=1.7pt`; `hw bench ddr`: `ddrcol, thick, dashed, mark=square*, mark size=1.5pt`. Colours `hbmcol` (orange 213,125,28) and `ddrcol` (blue 55,105,165) are global (`thesis.tex:66-67`). Derived styles defined at the head of each figure file: `hw bench cache axis` (`cache-working-set.tex:16-20`), `hw bench roofline axis` (`projection-rooflines.tex:4-11`). Cache series colour: `teal!80!black, thick, mark=*, mark size=1.5pt`; reference lines `black!50, densely dotted, forget plot`; ceiling line `black!55`.
- Sizes: single plot `width=.88\linewidth, height=5.0cm` (`flat-read-scaling.tex:5`); side-by-side pair `width=.47\linewidth, height=4.8cm` (cache) / `5.35cm` (rooflines) joined with `\hfill` between two `tikzpicture`s.
- Data: inline, no CSV anywhere in the repo (`git ls-files | grep csv` = none). Pattern A (inline table with row separator): `\addplot[...] table[row sep=\\, x=cores, y=rate, y error=sd] { cores rate sd\\ 1 16.53 0.002\\ ... };` (`flat-read-scaling.tex:12-22`). Pattern B (shared data table): `\pgfplotstableread[row sep=\\]{ gib lookup fill hit\\ ... }\cacheworkingdata` then `table[x=gib,y=lookup]{\cacheworkingdata}` (`cache-working-set.tex:3-15,28-29`). Pattern C: inline `coordinates {(x,y) ...}` (`projection-rooflines.tex:17-34`). Values are copied from hw-bench processed CSVs with provenance in the 2-3 line head comment.
- Error bars: `error bars/.cd, y dir=both, y explicit` in the `\addplot` options plus `y error=sd` column (`flat-read-scaling.tex:12,24`); caption states "bars show within-launch standard deviations". Rooflines/cache have none.
- Axes: `semilogxaxis` with `log basis x=2` and explicit `xtick`/`xticklabels` (core counts, GiB); `loglogaxis` for Rooflines; axis labels sentence case with units in parentheses `Useful read rate (GB/s)`; legends via `\addlegendentry`, `legend pos=north west`.
- Inclusion: `\begin{figure}[htbp]\centering\input{figures/hw-characterisation/NAME}\caption[short]{..}\label{fig:NAME}\end{figure}` (`03c:63-70`, `:192-200` uses `[!htbp]`, `:223-231`). Files carry no `\begin{figure}`/caption themselves.
- What a new plot file must do to match: (1) lives in `thesis/figures/<chapter-topic>/NAME.tex`, contains only `tikzpicture` (+ optional `pgfplotstableread`), 2-3 line `%` head naming data source, run id and units; (2) use `hw bench axis/hbm/ddr` (so those style definitions must first be moved to the preamble, or re-declared in the new chapter, because they are group-local in `03c`; do not edit `03c` without author sign-off since ch3 branch also edits it); (3) HBM = `hbmcol` solid circle markers, DDR = `ddrcol` dashed square markers, Cache = teal; (4) width `.88\linewidth` single or `.47\linewidth` pairs, heights 4.8-5.4 cm; (5) inline data; error bars via `y error=` column; (6) British spelling, GB/s and GiB per style sheet; (7) caption/label in the including chapter, `fig:` prefix. Alt: ch3's `thesis/figures/quadrant-vs-snc4.tex` (120 lines, ch3 only) is the other real example; not read in detail.

---------------------------------------------------------------------
## 6. Plan §9 items 6 and 11, host names

Item 6 (mixing readers; 42/14). develop `03c-hardware-measurements.tex:129-135` (verbatim):
"The tiers are not additive.  With 56 cores per socket, replacing 14 HBM readers by 14 DDR readers changed the node aggregate from 1{,}164 to 1{,}187\,GB/s (about 2\%; the 1{,}180--1{,}194 range overlaps that of the 52/4 split), whereas the same core groups measured separately gave 1{,}004 and 425\,GB/s, 1{,}429\,GB/s together.  A shared package power or uncore limit would explain this, but it is a hypothesis that the data do not test."
with source comment `:136-137` ("The 42/14 row is a 16 GiB pool; the 16 GiB 56/0 control s01_split_h56 gave 1,162.8.") and table row `:161` (42/14: pool 16, 1{,}187 [1{,}180--1{,}194], shard 1{,}147), `:167` (56/0: pool 112, 1{,}164 [1{,}141--1{,}169], 1{,}154).
ch3 `03c-hardware-measurements.tex:129-135`: identical text (diff of 03c adds only lines after :205, the new subsection). So both branches state non-additivity. Residual: the sentence still contrasts the 42/14 row (16 GiB pool) with the 56/0 value 1{,}164 (112 GiB pool) in the same sentence, though the comment at :137 records the 16 GiB control 1{,}162.8; the plan's quoted "Using both tiers can increase aggregate throughput" no longer exists. ch3 adds `03c:218` "The comparison also tests whether the tiers remain non-additive (\secref{sec:measured-placement}) within one tile" and a table row "42 HBM + 14 DDR readers against 56 HBM readers" (ch3 `03c:294`).

Item 11 (number of Flat nodes). develop `03-cresco8-cluster.tex:58-61` (verbatim): "The Flat column is the platform record of the Flat node, taken from a login shell on the same date~\cite{hwbench2026}.  One node ran Flat mode at that date; NUMA node identifiers are assigned at boot and differ between modes." Also `:22` "The documentation lists 15 CPU--HBM nodes (14 in its partition table)", `02b-memory-subsystem.tex:132` "The Flat node needs a per-boot ..." (singular, still), table header `03-cresco8-cluster.tex:70` "Cache node | Flat node". The plan's cited `03-cresco8-cluster.tex:183-185` and `02b:269-270` do not exist (stale). ch3 `03-cresco8-cluster.tex:59-60`: same sentence, plus new ch3 `:61` "Both nodes then used Quadrant clustering; the SNC4 column is filled when a reconfigured node is probed (\secref{sec:clustering-modes})" (i.e. one Cache node and one Flat node), and ch3 `:81` "\tbd; 16 (Flat) or 8 (Cache) nodes expected" (these are NUMA node counts in the SNC4 cell, not host counts). Chapter 3 therefore still says one Flat node on both branches; plan §5.2/§9.11 (two Flat nodes) remains unreconciled.

Host names: pattern `hbm[0-9]+` occurs in NO file under `thesis/` (develop and ch3: 0 hits). It occurs only in `docs/planning/future-chapters-plan.md` (lines 144, 365, 597, 612, 780, 781) and `docs/reviews/2026-11-27-audit/` (A0-copyedit-findings 1, A1-cut-map 1, A2-E5-summary 10, A3-review-ch3a 4). The `lstopo` figure uses `thesis/figures/cresco8-node-lstopo-cropped.png` (`appendices/a-reproducibility-checklist.tex:278`).

---------------------------------------------------------------------
## 7. Salvage sources: line ranges (plan §10) vs current files

`07-thesis-methodology.tex` (438 lines): every plan range start verified: 8 `\subsection{Objective and research questions}`; 70 "The current vLLM CPU-tiered-KV branch is an experimental implementation"; 80 "Four evidence levels should remain distinct:" (subsection head at :78); 92 "The first controlled contrast holds the processor, socket, cores,"; 117 `\subsection{Experimental sequence}`; 189 `\subsection{Selecting factors without a Cartesian explosion}`; 275 `\subsection{Runtime and correctness controls}`; 293 `\subsection{Metrics and explanatory measurements}`; 313 `\subsection{Run protocol and statistical analysis}`; 351 `\subsection{Energy, if the boundary can be defended}`; 365 `\subsection{Threats to validity}`; 424 `\subsection{When an implementation contribution is justified}`; :438 last line. Plan ranges still match. (Labels: `sec:methodology` :6, `tab:research-questions` :67, `fig:experimental-sequence` :153, `tab:experimental-factors` :247, `tab:validity` :420.)

`01-hpc-and-clusters.tex` (147 lines): 5 `\section{Supercomputers, clusters and nodes}`; 23 ends the scope paragraph ("software costs that are absent from the same-socket comparison."); 25 `\begin{figure}[htbp]` (label `fig:workstation-vs-cluster` :100); 103 `\subsection{How a cluster is used}` (to :125); 127 `\subsection{Why HPC hardware differs from a desktop}` (to :147). Ranges match.

Labels used by `07`: defines `sec:methodology` (:6), `tab:research-questions` (:67), `fig:experimental-sequence` (:153), `tab:experimental-factors` (:247), `tab:validity` (:420). References it makes: `\tabref{tab:research-questions}` :15, `\secref{sec:cresco8-observed}` :18, `\figref{fig:experimental-sequence}` :121, `\tabref{tab:platform-record}` :158 (exists in the appendix, `a-reproducibility-checklist.tex:150`), `\tabref{tab:experimental-factors}` :193, `\secref{sec:metrics}` :296, `\secref{sec:sd650-node}` :356, `\tabref{tab:validity}` :367. `\cite` keys (only two): `hwbench2026` (:166), `salaria2025metametrics` (:273). `01-hpc` has no cites; `00b` cites `llamacppproject2026,vllm2026` (:14), `yu2022orca` (:43), `kwon2023pagedattention` (:44).

---------------------------------------------------------------------
## 8. Bibliography (`bibliography/references.bib`, 125 entries)

All 71 citation keys named in the plan's §8 tables are IN `references.bib` (checked by script over every backticked key in §8; zero missing, zero only-in-parts). The plan's statement (§8 preamble) that T1/T2/T4 keys "are not in references.bib yet" is stale: `thesis/editorial-review.md:28-30` records that 59 verified candidates and 16 corrected entries were merged. Not keys (no entry anywhere): llama2.c (karpathy) and MoE-Infinity arXiv 2401.14361 (plan §8 Ch4/Ch9 rows); both would need new entries.

Keys in `docs/literature` bib files NOT in `references.bib`: only `anandtech2021goldencove` (`docs/literature/parts/a4-fixes.bib:222`, marked "RECOMMEND REMOVAL" at :218). Every other key in `parts/theme1..theme4*.bib`, `parts/a4-fixes.bib` and `references-candidates.bib` (59 entries) is already in `references.bib` (the candidate files are fully merged duplicates).

Duplicates / near-duplicates:
- `llamacpp2026` (`references.bib:61`, commit-pinned `ff067f76...`, inspected 26 July 2026) vs `llamacppproject2026` (:73, repo URL, accessed 10 October 2026). Cited: `llamacpp2026` at `00a-model-weights.tex:39`, `03b-platform-llm.tex:16` (format bits per weight); `llamacppproject2026` at `00c-autoregressive-kv.tex:69`, `06-related-work.tex:112`, unused `00b:14`. The plan (§8 corrections) says Ch4-6 should cite the commit-pinned one; note the plan's own engine pin is llama.cpp `b1b770d90` (§1 Ch5.2), different from `ff067f7`. `thesis/editorial-review.md:19-21` documents the split role (formats vs project).
- vLLM metrics design page: `vllm2026` (`references.bib:83-90`) is `title={Metrics}`, `howpublished={vLLM documentation, design section}`, `url={https://docs.vllm.ai/en/latest/design/metrics/}`. So the entry exists; the plan's "needs a bib entry" and "TPOT definition not supported by vllm2026" (§8 corrections) is already fixed in the bib (REPLACE note in `a4-fixes.bib:189`). The plan's `05-inference-metrics.tex:103` no longer exists (file has 74 lines); re-check the TPOT/ITL wording near `eq:tpot` (:60) and `tab:inference-metrics` (:54) against the page before citing. Also `vllmprefix2026` (:725, prefix_caching design page).
- Other overlap candidates, not duplicates: `meta2024llama31eightb`/`seventyb` and `metallamamodel2026`; `intelmax`/`intelmaxoverview`/`intelmaxtuning`/`intel9480`.
Ch3 branch `.bib` diff: `git diff develop docs/ch3-quadrant-snc4 -- bibliography` = empty; `references.bib` blob 20d22ee is identical on both. The ch3 prose cites only existing keys.

Entries (key | type | year | first author):
```
na2024llmcpu | inproceedings | 2024 | Na, Seonjin
ibeid2025aurora | inproceedings | 2025 | Ibeid, Huda
dongarra2026gpus | unpublished | 2026 | Dongarra, Jack
goto2026aurorahpl | misc | 2026 | Goto, Kazushige
llamacpp2026 | misc | 2026 | Gerganov, Georgi
llamacppproject2026 | misc | 2026 | {ggml-org contributors}
vllm2026 | manual | 2026 | {vLLM Contributors}
nerscroofline2026 | manual | 2026 | {NERSC}
williams2009roofline | article | 2009 | Williams, Samuel
lp1603 | manual | 2026 | Watts, David
lp1738 | manual | 2023 | Kuo, Sam
intelmaxtuning | manual | 2023 | {Intel Corporation}
intelmax | manual | 2023 | {Intel Corporation}
intel9480 | manual | 2023 | {Intel Corporation}
cresco8doc | misc | 2025 | {ENEAGRID}
eneapress | misc | 2025 | {ENEA}
eneacresco8slides | misc | 2025 | Iannone, F.
fang2025kvplacement | article | 2025 | Fang, Yunhua
zhang2026cacheresident | misc | 2026 | Zhang, Wanning
jang2026itme | misc | 2026 | Jang, Hakbeom
vaswani2017attention | inproceedings | 2017 | Vaswani, Ashish
pope2023efficient | inproceedings | 2023 | Pope, Reiner
sheng2023flexgen | inproceedings | 2023 | Sheng, Ying
kwon2023pagedattention | inproceedings | 2023 | Kwon, Woosuk
shen2023efficientcpu | inproceedings | 2023 | Shen, Haihao
zhang2024nomad | inproceedings | 2024 | Zhang, Tianyi
wei2025tmac | inproceedings | 2025 | Wei, Jianyu
zuo2026fairyfuse | misc | 2026 | Zuo, Fei
kurt2026quantization | misc | 2026 | Kurt, Uygar
malakhov2025medlocalgpt | inproceedings | 2025 | Malakhov, Kyrylo S.
chen2025ktransformers | inproceedings | 2025 | Chen, Hongtao
he2024distributedcpu | inproceedings | 2024 | He, Pujiang
lu2026thinfer | misc | 2026 | Lu, Yao
reguly2023xeonmax | inproceedings | 2023 | Reguly, Istv{\'a}n Z.
peng2017hybridmemory | inproceedings | 2017 | Peng, Ivy Bo
yuan2024roofline | misc | 2024 | Yuan, Zhihang
chen2026memorybound | misc | 2026 | Chen, Josef
bi2026rooflinebench | misc | 2026 | Bi, Zhen
arif2026inferencescaling | inproceedings | 2026 | Arif, Moiz
agrawal2025evaluating | misc | 2025 | Agrawal, Amey
salaria2025metametrics | misc | 2025 | Salaria, Shweta
stuhlmann2025bench360 | misc | 2025 | Stuhlmann, Linus
li2024hardwareperspective | misc | 2024 | Li, Jinhao
jang2026hymcache | misc | 2026 | Jang, Hakbeom
intelmaxoverview | manual | 2022 | Mulnix, David
nassif2022sapphire | inproceedings | 2022 | Nassif, Nevine
intelarchday2021 | misc | 2021 | {Intel Corporation}
linuxxstate | manual | ? | {The Linux Kernel Documentatio
linuxnumaperf | manual | 2026 | {The Linux Kernel Documentatio
intel8592 | manual | 2023 | {Intel Corporation}
hwbench2026 | misc | 2026 | Crainic, Lucian Dorin
grattafiori2024llama3 | misc | 2024 | Grattafiori, Aaron
pytorchloading2026 | manual | 2026 | {PyTorch Contributors}
ainslie2023gqa | inproceedings | 2023 | Ainslie, Joshua
vllmprefix2026 | manual | 2026 | {vLLM Contributors}
linuxnumapolicy2026 | manual | 2026 | {The Linux Kernel Documentatio
metallamamodel2026 | manual | 2026 | {Meta Llama Contributors}
yu2022orca | inproceedings | 2022 | Yu, Gyeong-In
shazeer2019mqa | misc | 2019 | Shazeer, Noam
little1961proof | article | 1961 | Little, John D. C.
abouelhamayed2025sparamx | misc | 2025 | AbouElhamayed, Ahmed F.
agarwal2015bwaware | inproceedings | 2015 | Agarwal, Neha
agrawal2024sarathi | inproceedings | 2024 | Agrawal, Amey
alizadeh2024flash | inproceedings | 2024 | Alizadeh, Keivan
allen2017knl | inproceedings | 2017 | Allen, Tyler
aminabadi2022deepspeed | inproceedings | 2022 | Aminabadi, Reza Yazdani
asiminakis2026shambles | misc | 2026 | Asiminakis, Marios
cao2025moelightning | inproceedings | 2025 | Cao, Shiyi
chou2017batman | inproceedings | 2017 | Chou, Chiachen
dao2022flashattention | inproceedings | 2022 | Dao, Tri
dao2024flashattention2 | inproceedings | 2024 | Dao, Tri
dettmers2022llmint8 | inproceedings | 2022 | Dettmers, Tim
doerfler2016roofline | inproceedings | 2016 | Doerfler, Douglas
dulloor2016xmem | inproceedings | 2016 | Dulloor, Subramanya R.
frantar2023gptq | inproceedings | 2023 | Frantar, Elias
gao2024cachedattention | inproceedings | 2024 | Gao, Bin
gerogiannis2025deca | inproceedings | 2025 | Gerogiannis, Gerasimos
gholami2024memorywall | article | 2024 | Gholami, Amir
he2024inferenceopt | misc | 2024 | He, Pujiang
hooper2024kvquant | inproceedings | 2024 | Hooper, Coleman
jevdjic2014unison | inproceedings | 2014 | Jevdjic, Djordje
jiang2025neo | inproceedings | 2025 | Jiang, Xuanlin
kamahori2025fiddler | inproceedings | 2025 | Kamahori, Keisuke
kim2021autotiering | inproceedings | 2021 | Kim, Jonghyeon
kim2024amx | article | 2024 | Kim, Hyungyo
lee2023memtis | inproceedings | 2023 | Lee, Taehyung
lee2024infinigen | inproceedings | 2024 | Lee, Wonbeom
lin2024awq | inproceedings | 2024 | Lin, Ji
liu2024kivi | inproceedings | 2024 | Liu, Zirui
liu2025soaralto | inproceedings | 2025 | Liu, Jinshu
liu2026camp | inproceedings | 2026 | Liu, Jinshu
maruf2023tpp | inproceedings | 2023 | Maruf, Hasan Al
mccalpin1995balance | article | 1995 | McCalpin, John D.
mccalpin2007stream | misc | 2007 | McCalpin, John D.
mccalpin2023bandwidth | incollection | 2023 | McCalpin, John D.
mccalpin2023slides | misc | 2023 | McCalpin, John D.
meta2024llama31eightb | misc | 2024 | {Meta Llama}
meta2024llama31seventyb | misc | 2024 | {Meta Llama}
onednn2026dispatcher | manual | ? | {oneDNN Contributors}
patel2024splitwise | inproceedings | 2024 | Patel, Pratyush
qureshi2012alloy | inproceedings | 2012 | Qureshi, Moinuddin K.
rajbhandari2021zeroinfinity | inproceedings | 2021 | Rajbhandari, Samyam
ramos2017capability | inproceedings | 2017 | Ramos, Sabela
raybuck2021hemem | inproceedings | 2021 | Raybuck, Amanda
recasens2025memorygap | misc | 2025 | Recasens, Pol G.
sanca2023postmoore | inproceedings | 2023 | Sanca, Viktor
sehgal2024micronweighted | misc | 2024 | Sehgal, Rohit
siegmann2024sapphire | article | 2024 | Siegmann, Eva
sodani2016knights | article | 2016 | Sodani, Avinash
song2024powerinfer | inproceedings | 2024 | Song, Yixin
sun2023cxl | inproceedings | 2023 | Sun, Yan
tang2024cxlkv | inproceedings | 2024 | Tang, Yupeng
touvron2023llama | misc | 2023 | Touvron, Hugo
vuppalapati2024colloid | inproceedings | 2024 | Vuppalapati, Midhul
wang2023memorybandwidth | incollection | 2023 | Wang, Yinzhi
xfastertransformer2026 | misc | 2026 | {Intel Corporation}
xiao2023smoothquant | inproceedings | 2023 | Xiao, Guangxuan
xiao2024streamingllm | inproceedings | 2024 | Xiao, Guangxuan
yan2019nimble | inproceedings | 2019 | Yan, Zi
yu2017banshee | inproceedings | 2017 | Yu, Xiangyao
zhang2019rmsnorm | inproceedings | 2019 | Zhang, Biao
zhang2023h2o | inproceedings | 2023 | Zhang, Zhenyu
zhao2023intelllama2 | misc | 2023 | Zhao, Fan
zheng2024sglang | inproceedings | 2024 | Zheng, Lianmin
zhong2024distserve | inproceedings | 2024 | Zhong, Yinmin
```
(`linuxxstate`, `onednn2026dispatcher`: year `?` in the parse, i.e. no `year` field; check `urldate` if cited.)

---------------------------------------------------------------------
## 9. Review-marker practice

Active chapters (Ch1-3, abstract, appendix) contain 0 `\unsure`, 0 `\info`, 0 `\change`, 0 `\improvement`; only 5 plain `\todo[inline,size=\normalsize]{...}`: `00-introduction.tex:62,67,72,77` (research questions, contributions, scope, thesis organisation) and `front-matter/abstract.tex:2`. The only `\info` boxes ("NOTE (BG-1b)", "NOTE (BG-2)", `\textbf{NOTE (id):}` format) are in unused `00b-inference-engines.tex:82,88`. A comment-style marker remains: `00c-autoregressive-kv.tex:72` `% TODO(BG-2): add a forward reference here to the chapter that des...` (a Ch4-era forward reference to resolve when engine chapter exists). Comment markers also carry author decisions (`02-xeon-max-processor.tex:164` "% Author decision 2026-11-28: ...").
Logging convention (`thesis/editorial-review.md`): one dated section per round, newest first (top entry "28 November 2026 - Chapters 1-3 condensed, review boxes resolved, related work added", :3-45); lists body page counts, which NOTE/REVIEW boxes were resolved with a one-line rationale each and their IDs (INT-n, BG-n); records "Author decision, <date>:" items (:35-43) and "Still open for the author" (:45). The review-plan files `docs/reviews/00-introduction-review-plan.md`, `01-theoretical-background-review-plan.md` have `## 0a. Author-review markers` (:37) and `## 5. Implementation log (filled in by implementing agents)` (:380): this is the "plan log". `docs/reviews/cleanup-log.md` records approved cuts with option labels. Rule evident from these: markers are visible `\todo`/`\info`/`\unsure` boxes with an ID and are removed only when resolved, with a log entry; user memory adds: flag anything needing author attention, never decide silently.

---------------------------------------------------------------------
## 10. Constraints on locations; proposals

Constraints found:
- `.gitignore` (:`build/`, `*.pdf` with `!bibliography/papers/*.pdf`, LaTeX aux types); `*.csv`, `*.py`, `*.md` are NOT ignored; generated PDFs are not tracked. `README.md` states "nothing is ever written back into the source tree" for builds and lists `inv thesis|slides|all|list|clean`; `tasks.py:12-15` `DOCUMENTS` has only `thesis` and `slides` (the earlier `analysis`/`research/` task and folder were deleted in 7013cc9 "chore: remove research folder and its build task", so do not recreate a `research/` tree).
- Existing layout: `docs/planning/` (plan; ch3 adds `SNC4-RUN-LIST.md`), `docs/reviews/` (review plans, `cleanup-log.md`, `2026-11-27-audit/A*-*.md` dated folder), `docs/literature/` (+`parts/`), `bibliography/`, `thesis/editorial-review.md`. No `scripts/`, `data/` or CSV directory exists; no plotting scripts in repo. Figures read inline data (no CSV at TeX time).
- CI (`ci/thesis-pdf:.github/workflows/thesis.yml`, also present on ch3): runs on every push/PR, `inv thesis` with tectonic 0.15.0 (`wtfjoke/setup-tectonic@v4`), cache key `hashFiles('thesis/**/*.tex','thesis/*.cls','thesis/*.bst')`, uploads `build/thesis.pdf`, log on failure. Consequences: a new chapter must compile under Tectonic with `--reruns 2` without manual passes; anything under `thesis/` that is `.tex` only matters if `\input`; Markdown under `thesis/` is harmless (`thesis/editorial-review.md` precedent).
- `bibliography/README.md` says candidates are "a shortlist to read and triage, not a bibliography": entries graduate into `references.bib` once cited.

Proposed locations (consistent with layout):
- Planning Markdown (`RECON.md`, `DECISIONS.md`, evidence ledgers): `docs/planning/` (precedents: `future-chapters-plan.md`, ch3's `SNC4-RUN-LIST.md`); recon notes dated under `docs/reviews/<date>-<topic>/` if a one-off audit (precedent `2026-11-27-audit/`). Change log entries: append a dated section at the top of `thesis/editorial-review.md`; approved cuts in `docs/reviews/cleanup-log.md` style.
- Plotting scripts: new top-level `scripts/plots/` or `docs/planning/`-adjacent is not established; nearest precedent is `tasks.py` at root plus Python deps in `requirements.txt` (invoke only). Propose `scripts/figures/` (new directory; document in README; add an `inv` task only if the author agrees) and keep generated `.tex` in `thesis/figures/<topic>/` (matching `hw-characterisation/`).
- CSV exports: new `data/thesis/` (small, tracked, mirroring hw-bench `data/processed/thesis/` naming such as `principal_memory.csv`), because figures currently embed numbers copy-pasted from those CSVs; if inline-only is retained, keep CSVs out of the repo and keep the provenance comment convention (`% source file, run id, column`). Either way decide before the first plot; flag as author decision per the review-marker practice.
- Chapter `.tex`: `thesis/chapters/NN-*.tex`; section files `thesis/chapters/sections/`; figures `thesis/figures/<topic>/`.
