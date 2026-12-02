# A2 E1 summary: Ch.1 (`thesis/chapters/00-introduction.tex`)

## (a) Words (prose, markers excluded)
| Section | Before | After | Map row |
|---|---|---|---|
| 1.1 Motivation | ~560 | ~345 | C→360, F |
| 1.2 Objective | ~110 | ~30 | C→60 (one sentence kept) |
| Placeholders | unchanged | unchanged | K |
Total prose ≈610 → ≈375 (below the ≈450 target; room for the author).

## (b) Removed passages
- "CPUs support larger memory sizes than most GPUs": dropped (uncited). Capacity now only via 64 GiB vs 512 GiB, pointing to `sec:xeon-max-platform`.
- Nominal 1 TB/s vs 307.2 GB/s ratio "about 3.3" and `tab:token-bounds` reference: replaced by measured ratio; nominal figures parenthetical only.
- "Parameter counts demand large capacity and bandwidth" sentence: merged into the shen2023efficientcpu sentence.
- Arithmetic-capability vs bandwidth sentences: dropped (argument kept in Ch.2 §2.7).
- Objective paragraph on weights/KV origins and scope variables (prompt length, concurrency, batching): deleted (lives in Ch.2).
- "is the question this thesis addresses (\secref{sec:intro-objective})": recast as an open gap.

## (c) Numbers (all checked against Ch.3 sources)
- 553 / 261 GB/s counted, per socket: `03c` `tab:flat-memory-references` (l.82).
- ≈2.1: 553/261 = 2.12 (also `03c` l.38-40).
- ≈55% of 1 TB/s: 553/1000 (`03c` l.40). 307.2 GB/s: `03b` table header.
- 1.43× BF16 / 1.51× INT8 at M=1: `03c` l.218-220.
- 64 GiB HBM / 512 GiB DDR5 per socket: `02b` l.13-14 (written there as GB; see flags).
- 70B 4-bit fits in one socket's HBM, not with sixteen 8k contexts: `03b` l.73-130 (42.5 GB, or 43.1 GB under D7, plus 40 GiB KV exceeds 64 GiB either way).
- No number added; "3.3" removed.

## (d) Boxes
- NOTE INT-2 deleted. Gist: motivation rewritten as a causal argument; removed two sentences; citations for reguly/ibeid/sheng/fang/shen checked against abstracts only; na2024llmcpu against local PDF abstract; "CPU nodes widely available in HPC centres" dropped. (The abstract-only check still holds: A4 should verify full texts.)
- No REVIEW/TODO boxes besides the protected placeholders.

## (e) Labels
- Kept `chap:introduction`, `sec:intro-objective` (referenced? the only reference was in the removed sentence; kept as the label is on a surviving heading).
- References used and valid: `tab:flat-memory-references`, `sec:measured-projections`, `sec:xeon-max-platform`, `sec:platform-capacity`, `sec:memory-requirements`, `sec:roofline`. I did not use `fig:measured-projection-rooflines` and no longer cite `tab:token-bounds` / `sec:platform-token-bounds`.
- `sec:measured-projections` and `sec:platform-capacity` must survive in E6's rebuilt 3.5/3.6.

## (f) Flags
- GiB vs GB: Ch.3 files (`02b` l.13-14) still say 64 GB / 512 GB; Ch.1 uses GiB per the unit decision. E4 should align; 64 GB = four 16 GB stacks, 512 = 8×64 DIMMs.
- The 70B example depends on D7 sizes (42.5 → 43.1 GB) being fixed by E6; conclusion unchanged.
- Fang "simulation study" and Na "Xeon Max 9468" taken from the A1 map / C4 audit and `02b` l.47-48 (Na 9468); not independently re-read.
- "Counted at the memory controllers" follows the counted/useful terminology of 03c; wording should match E6's four-term definition.
- No build run.

## Round 2 (A3 review R12-01 to R12-03)
- R12-01: decode bound restored with its condition ("If the weights are read from main memory once per generated token ..."), cited to `sec:reuse-traffic` (04-performance-background.tex:131) and `sec:platform-token-bounds` (03b:71); both labels exist. `sec:roofline` no longer cited in Ch.1.
- R12-02: the 1.43x/1.51x gains are now stated as HBM over DDR.
- R12-03: `shen2023efficientcpu` now attaches only to the weight-only quantisation / optimised-kernels clause; the matrix-accelerator and HBM+DDR clause is a separate uncited sentence.
- Supervisor's "55% of 1 TB/s and DDR5 about 85% of 307.2 GB/s" sentence kept unchanged.
