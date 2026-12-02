# A2 E3 change summary (Ch.2 group B)

Build check (tectonic): no errors, undefined references or multiply-defined labels reported by grep.

## (a) Words (raw `wc -w` of the .tex, includes markup; before -> after)
| File | Before | After | Map row |
|---|---|---|---|
| 01-cpu-memory-systems.tex (2.5.1/2.5.2/2.5.3) | 746 | 457 | 2.5.1 C->140, 2.5.2 C->80 (ran ~100), 2.5.3 C->190 |
| 04-performance-background.tex (2.6, 2.7) | 1870 | 961 | 2.6 C->320, 2.7 C->520 (TikZ figure removed) |
| 05-inference-metrics.tex (2.8) | 709 | 323 | 2.8 C->250 |
| Total | 3325 | 1741 | target ~1,750 |

## (b) Removed passages of substance
- Cache/hit prose in 2.5.1 and "Placement/migration/traffic" distinctions: shortened, content kept.
- Table `tab:inference-data`: rows Origin, Modification, Sharing dropped (EX-21). Not relocated.
- Allocation-budget equation (`eq:inference-allocation-budget`) reduced to one sentence.
- Conceptual Roofline TikZ (`fig:roofline`) and the 100 GB/s / 1,000 GFLOP/s worked example (EX-24). Not relocated.
- 2.7.2 design-guidance sentences cut (EX-25): "neither weights nor KV universally dominant", single bandwidth ceiling vs summed tier capacities, simultaneous transfers sharing resources, migration cost/benefit.
- 2.7 opener paragraph on peak vs practical ceilings merged into the new ceiling-convention paragraph.
- 2.8: Model loading time row, Output throughput row (still mentioned in text), the "Results depend on model, precision..." paragraph, the vLLM streaming remark, TPOT reciprocal remark, the "client and engine timestamps comparable only when boundaries match" sentence.

## (c) Numbers added or changed
None. (GB = 10^9, GiB = 2^30, KiB = 2^10 retained.)

## (d) NOTE / REVIEW boxes deleted
- BG-2 (2.5.3): locality claim must rest on observed page placement and loading mechanism; appendix checklist covers it.
- BG-3 (2.7): record of the old 2.6 split into 2.6/2.7/2.8 and subsection renumbering.
- BG-2 (2.8): list of reporting rules recast as description (timing boundaries, workload parameters, observation unit, loading vs steady state, whether phase timers include scheduling/sampling/synchronisation, numerical quality), with partial appendix coverage.
- REVIEW BG-1e (2.8): resolved: TTFT/TPOT/TBT cite Agrawal; TBT primary, ITL alias; other rows marked "defined here"; vLLM remark and `vllm2026` cite dropped.
- No `\todo` converted.

## (e) Labels
All referenced labels kept: sec:cpu-memory-systems, sec:memory-requirements, sec:performance-background, sec:roofline, sec:reuse-traffic, sec:littles-law, sec:metrics, tab:inference-data, tab:inference-metrics, eq:weight-payload, eq:kv-live-payload, eq:arithmetic-intensity, eq:roofline, eq:little, eq:tpot.
Removed (unreferenced anywhere): `fig:roofline`, `eq:inference-allocation-budget` (equation became a sentence, no counter to hang a label on).
Subsection heading "Reading a Roofline plot" retitled "The Roofline model" (no plot remains; label unchanged).
Cross-references I keep that point into Ch.3 (E6 owns): `sec:platform-capacity`, `sec:platform-concurrency` (both currently exist in 03b; will break if E6 drops them). `sec:hbm-modes` exists in 02b. `fig:node-locality` is defined in 02-xeon-max-processor (E4) and referenced from 2.5.3. New cross-ref: `\chapref{chap:experimental-platform}` in 2.7.1.
Inbound refs from other files that I preserved: `sec:roofline`, `sec:reuse-traffic` (03b), `sec:littles-law` (00-foundations, 02-xeon), `sec:metrics` (07), `eq:little` (03b, 03c), `eq:roofline` (03c).

## (f) Flags
- `\citet{agrawal2025evaluating}` is used in the 2.8 intro (natbib is loaded); the key and `ibeid2025aurora` must exist in references.bib (not checked directly: the build showed no undefined citations).
- `intelmaxoverview` kept for the Cache-mode claim in 2.5.2 only; removed from the HBM-vs-DDR latency claim (now `ibeid2025aurora` only).
- 2.5.2 is ~100 words (target 80); 2.7.1 is slightly over because of the equations.
- The 2m/s_W derivation is labelled the thesis's own; `na2024llmcpu` now only supports the qualitative prefill/decode reuse split.
- 03b (E6) cites `sec:reuse-traffic` for "2m/s_W gives roughly m FLOP/byte" and per the cut map must drop `na2024llmcpu` there.
- Medians/p95 sentence in 2.8 is reduced to one clause; "output throughput" appears in text but not as a table row, per the 5-row spec.

## Round 2 (A3 R12 items in E3 files)
- R12-05 fixed: table row renamed "Prefill and output (decode) throughput"; decode throughput now defined as emitted tokens per second of decode evaluation; text uses "output throughput" consistently. Ch.2 still does not define model loading time or p95 (note for A4/methodology).
- R12-06 fixed: phase timers "may also include" non-kernel overhead, depending on boundary placement.
- R12-07 fixed: final-token off-by-one removed from §2.6; replaced by a pointer to `\secref{sec:kv-logical-physical}`.
- `\citet` replaced by "Agrawal et al.~\cite{agrawal2025evaluating}" (no author field in the bib entry).
- R12-14 accepted: one clause added in §2.7.2 (each tier's traffic compared with its own ceiling).
- R12-15 accepted: `\cite{nerscroofline2026}` re-added to the same-boundary sentence.
- R12-16 not applied: ceiling convention left at ≈85 words; every sentence carries HPC-21 content (author/supervisor may trim).
- R12-09, R12-08, R12-17 and the Ch.1/other-file items are not in my files.
