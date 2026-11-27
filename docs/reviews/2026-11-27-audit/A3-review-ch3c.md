# A3 review: Ch.3 group C (03c measurements, 03b implications)

Reviewer: independent, read-only. Compared `git show HEAD:` against the working tree for `03c-hardware-measurements.tex` (now §3.4, §3.5) and `03b-platform-llm.tex` (now §3.6), and read HEAD `02b-memory-subsystem.tex` for the moved STREAM paragraph. Editor summaries were not read. Data: hw-bench `3865c21` (principal_memory.csv, principal_gemm.csv, bandwidth_search/ranking.csv, raw remote-repeat and loaded-latency records, docs/SCIENTIFIC_CLAIMS.md, FINAL_RESEARCH_SUMMARY.md, pgfplots files in thesis/figures/hw-characterisation).

Result: 0 blockers, 3 major, 13 minor. 4 numeric mismatches (one finding, R3C-04), 3 unsourced items. All other numbers verified. No broken or wrong cross-references.

## (a) Findings

File:line refers to the working tree. 03c = `thesis/chapters/sections/03c-hardware-measurements.tex`, 03b = `thesis/chapters/sections/03b-platform-llm.tex`.

| ID | File:line | Sev | Finding | Original text (HEAD) | Required fix |
|---|---|---|---|---|---|
| R3C-01 | 03c:49-52 | major | Moved STREAM paragraph now says published results are "comparable". They are not: 9468 and 9470C, not the 9480; 680-840 GB/s on the 9470C is 23-52% above 553. HEAD said the processors differ and the HBM figures differ by more than 15%; that caveat is gone. The cut map asked for the same-SKU McCalpin comparison (555 read / 700 Triad) and a note of the Triad gap (HPC-09/10). Neither is rendered: the McCalpin numbers exist only in a `% CITE-A4` comment, and the Triad gap is not mentioned. The kernel behind 588 and 680-840 (Triad or read) is not stated, so the 553 comparison is not like for like. | "Neither processor is the 9480, and the HBM figures differ by more than 15% between them." | Replace "are comparable" with a neutral statement. Restore "neither is the 9480". Say the published HBM figures are 6-52% above 553 (588: +6%; 680-840: +23% to +52%) and that the kernels differ. Render a McCalpin sentence (555 read, 700 Triad, same SKU, ISC23) with a visible `\todo`-free placeholder such as "[A4 citation]" or hold the sentence until A4 adds the key. State the Triad gap (700 vs 554 useful Triad here, +26%). Keep it in this paragraph. |
| R3C-02 | 03c:128-132 | major | Non-additivity wording misdescribes the experiment. "DDR readers added beside a saturated HBM load" is wrong: in 42/14 the per-socket core budget is fixed at 56 (14 HBM readers were replaced by 14 DDR readers), and with 42 HBM readers HBM is not saturated (isolated `s01_hbm_cores42` = 1,003.8 GB/s two-socket). In the 56/0 run no cores remain to add. The cleaner evidence is in ranking.csv: isolated 42 HBM cores (1,004) plus isolated 14 DDR cores (425, `s01_ddr_cores14`) = 1,429 against 1,187 observed; co-run, DDR falls to 289 and HBM to 897 GB/s. The headline numbers (1,187 vs 1,164, +2%, range 1,180-1,194 overlapping 52/4, control 1,163) are exact, and the power/uncore explanation is correctly marked as a hypothesis ("a hypothesis that the data do not test"). "Mixing tiers therefore buys capacity, not bandwidth" drops the original's observation that the split is the best aggregate median (+2%, ranges do not overlap the 56/0 range 1,141-1,169). | "Using both tiers can increase aggregate throughput or expand the working set." | Reword: "Trading 14 of 56 HBM readers per socket for DDR readers raised the aggregate by only about 2%." Optionally add the 1,004 + 425 = 1,429 vs 1,187 comparison with its source rows. Soften the last sentence to "adds capacity and at most a few per cent of bandwidth". |
| R3C-03 | 03b:210-212 | major | Synthesis overreaches: "DDR readers added to a saturated HBM load add almost no aggregate bandwidth, so DDR supplies capacity rather than bandwidth." Same defect as R3C-02, plus it contradicts the table above it, which uses 261 GB/s of DDR bandwidth as a ceiling (3.5 tokens/s for 70B Q8_0, a model that lives in DDR-class capacity). DDR alone gives 261 GB/s per socket. | none (new sentence) | Replace with: "Moving readers from HBM to DDR within the same 56 cores raised the aggregate by about 2%, so using both tiers buys capacity rather than extra bandwidth." Drop "DDR supplies capacity rather than bandwidth". |
| R3C-04 | 03c:235-236 | minor | Derived traffic differs from the archived counted rates. Text: 324 GB/s HBM (59% of 553) and 227 GB/s DDR (87% of 261). principal_gemm.csv `measured_gbs` at M=1 BF16: HBM 322.7 (58.4% of 552.99), DDR 225.6 (86.3% of 261.38). The text values come from rounded throughput / rounded intensity (0.327/1.01, 0.229/1.01). The sentence is also an addition beyond the cut map ("Do not re-derive AI/ridge") and is not needed for the section's argument. | none (new) | Use 323 and 226 GB/s (58% and 86%), cite `measured_gbs`, or delete the sentence. |
| R3C-05 | 03c:21-23 | minor | "All values come from hw-bench revision 3865c21" is untrue for this section: the published STREAM figures (588, 233.8, 680-840, 235-245) come from na2024llmcpu and ibeid2025aurora, and several numbers are derived (ridges, 128 GB/s, 58 lines, 1,792 FLOP/byte). | "The archived campaign selection, timings and acceptance checks are part of HW Bench" | "All measured values come from ..."; say published and derived values are marked. |
| R3C-06 | 03c:46-49 | minor | The D2 spread is stated but its sources are not. Cut map: "with sources". Checked: 542 = October useful read, 56 cores (figure data 541.86); 553 = counted (flat-usweep-20261020); 571 = November socket 0, 56 HBM readers (ranking.csv `s0_split_h56` 571.2, `s0_legacy_hbm` 571.5, `s0_hbm_capacity56` 571.8, so 571 or 572); 587 = socket 1 (`s1_legacy_hbm` 586.9, `s1_split_h56` 586.9). The range therefore mixes useful (542) and counted (553) bytes, and the November maximum for any single-socket row is 595.5 (`s1_striped_h42`, a 42/14 mixed split, outside an HBM-only range). Neither point is stated. | none (new) | Name the campaigns (October sweep, November search), say that 542 is useful bytes and the rest are counted or search medians, and say the range is for 56 HBM readers only. State 571 as 571.2-571.8 or round to 572 consistently. |
| R3C-07 | 03c:78-83 | minor | (a) "48-miss L2 queue" rests on `anandtech2021goldencove`, whose URL is dead; the cut map (§6) says flag 48 for A4. 03c states it as fact and concludes "core-issued reads cannot reach the nominal rate" (strong). (b) 33 lines uses 55 streamers (549 × 209 ns / 64 / 55 = 32.6); 58 uses 56 cores (58.3; 59.4 with 55). Inconsistent core count, undisclosed. (c) `\label{sec:platform-concurrency}` now sits mid-paragraph at line 83 instead of on a heading. It resolves to §3.4.1 and both referrers (02-xeon-max-processor:120, 04-performance-background:165) still work, but it is fragile. | "Thirty-eight outstanding lines per core exceeds the 16 L1 fill buffers" | Add `% FLAG(A4): L2 queue 48 unverified` next to the sentence; use "would exceed" and "at that latency". State 56 cores in both calculations (32 lines at 56). Move the label directly after `\subsection{Local Flat bandwidth and latency}` or give it a sentence-level anchor. |
| R3C-08 | 03c:117-120 | minor | UPI derivation is arithmetically correct (4 × 16 GT/s × 2 B = 128 GB/s per direction) but the "2 B per transfer" premise is neither sourced nor stated as an assumption; the table cited has only "4 links, 16 GT/s". Line 120 is a very long source line. | none (new, requested) | Say "assuming 2 bytes per transfer and link" and either cite or flag for A4. |
| R3C-09 | 03c:8-12, 135-137, 211-212, end | minor | Caveats lost relative to HEAD: (a) "exclusive Slurm allocation" for November and "respective firmware configurations" dropped; (b) shard bound: "It assumes the streaming rates persist through completion" dropped; (c) "synthetic" weight pool dropped; (d) the pointer to the companion atlas for Cache-mode references (`hwbench2026`) and the sentence "Local HBM helps most when little of the weight data is reused" dropped (the latter is an unsupported claim, so dropping it is acceptable, but record it); (e) "Even beyond the ridge..." kept in changed form (fine). | "It assumes the streaming rates persist through completion, before accounting for communication or inference work." | Restore (a), (b), (c) in a clause each. Report (d) in the change summary. |
| R3C-10 | 03b:13 | minor | "8.03 and 70.55 billion parameters~\cite{grattafiori2024llama3}": the exact counts are new in the text (HEAD said 8 and 70 billion) and are not in the Llama 3 paper, which gives 8B/70B. They are back-derived from 16.1 GB and 141 GB. Arithmetic consistent (8.03 × 2 = 16.06; 70.55 × 2 = 141.1). | "8 and 70 billion parameters~\cite{grattafiori2024llama3}" | Cite the counts to the pinned model card/config or flag "source needed (A4)"; keep the citation for the architecture only. |
| R3C-11 | 03b:192-193 | minor | Table row "Tier split per socket, 42/14 against 56/0" labels two-socket aggregates (1,187 and 1,164 are two-socket totals) as per-socket. The compared 56/0 is the 112 GiB capacity run, while the 42/14 pool is 16 GiB; the 16 GiB control (1,163) is in 03c only. | none (new) | Row label: "Two sockets, 42 HBM + 14 DDR cores vs 56 HBM cores per socket". Add a caption note that the pools differ (16 vs 112 GiB). |
| R3C-12 | 03b:207-214, 184 | minor | Synthesis paragraph generalises: (a) "Weight-streaming projections cross their ridges only at several hundred rows": true of the one oneDNN shape measured; INT8 on DDR never crosses up to M=4096 and BF16 on DDR crosses at 1,024. (b) "Remote HBM reads are an order of magnitude below local ones" (539/46.5 = 11.6) is correct for the 56-core read kernel only; the same repository has remote Triad-NT 76.6 and two-socket remote 119 GB/s (HPC-11). The table row label "Local / remote read" does not name the kernel or the 8 GiB, socket 0 to 1 setup. (c) "These values are the reference limits for the rest of the thesis" presupposes later use (it does not name engine results or RQs, so no RQ presupposition) and calls kernel-specific rates "limits". The first-row 553 has a published spread (542-587) the table omits. | none (new) | (a) "for the measured oneDNN projection shape". (b) Name the kernel in the row ("56-core read, socket 0 buffers on socket 1") or add a caption clause. (c) "These are the reference values used in this thesis for one kernel and configuration" and add the 542-587 spread to the first row or caption. |
| R3C-13 | 03b (deleted §3.6.1) | minor | Nominal-ridge table row "AVX-512 FP32, 6.8 TFLOP/s, ridges 6.8/22 FLOP/byte" and its hedge ("suggests a bandwidth constraint ... rather than proving the bottleneck of every serving configuration"; "Actual phase intensity requires measured traffic") were removed. The map orders merging into one table but does not mention dropping the FP32 row; the 6.8 TFLOP/s peak survives only in tab:xeon-max-peaks. The hedge is partly preserved by "Cache reuse ... can invalidate this" and "Crossing is not compute-bound". Note also that the new text drops the HPC-07 claim that prefill of a few hundred positions crosses the nominal ridge, as intended. | "rather than proving the bottleneck of every serving configuration" | Report the FP32 row removal. Add back one sentence: the weight-only estimate is a dense-product estimate, not the complete phase. |
| R3C-14 | both files | minor | Word budget exceeded. Rough count with captions and tables: lead 167 (target 110), §3.4.1 378 (280), §3.4.2 321 (260), §3.4.3 147 (140), §3.5 284 (240), §3.6 ≈ 680 (650); total ≈ 1,980 vs ≈ 1,750. Counting method is crude, so the overshoot is about 10-13%. | n/a | Trim after A3 fixes; the four-item definition list and the §3.4.2 shard-bound explanation are the main candidates. |
| R3C-15 | 03b:73-78, 152-156 | minor | The tokens/s bounds divide a counted read ceiling by payload bytes. The convention (useful vs counted bytes, HPC-21) is stated in Ch.3 §3.4 but not applied in the §3.6 table caption. Bound uses 553 (counted); the useful-read figure is 543, a 2% difference. | none | Caption clause: "Ceilings are counted read rates; payload bytes are treated as useful." |
| R3C-16 | 03c:208-212 | minor | The 112.95 TFLOP/s ceiling is introduced as "the register-only AMX tile ceiling" (as the map asked) but not that the source says it ran below the observed PL1 threshold and a large GEMM has different power demands (FINAL_RESEARCH_SUMMARY). Original text also lacked it. | "native AMX loops sustained 112.95 TFLOP/s" | Optional: one clause "measured below the observed power limit, so a loaded GEMM may not reach it". |
| R3C-17 | cross-refs | info | No broken references. A script over all `\secref/\tabref/\figref/\eqnref/\ref` in thesis/ found no missing labels. Dropped labels `sec:platform-nominal-roofline` and `tab:nominal-ridge` have zero references anywhere (Ch.1, Ch.2, appendices). `sec:platform-concurrency` is kept (referenced at 02-xeon-max-processor:120 and 04-performance-background:165). Ch.1 refs to `tab:flat-memory-references`, `sec:measured-projections`, `sec:platform-capacity` resolve; Ch.2 refs to `sec:platform-llm`, `sec:measured-memory/-placement/-cache`, `eq:kv-live-payload` resolve. | n/a | None. |

## (b) Numbers ledger

Status: V verified, M mismatch, U unsourced, C carried unchanged from HEAD and not re-derived.

### 03c measured numbers

| Number | Location | Source or inputs | Status |
|---|---|---|---|
| DDR 268 GB/s at 28 cores, near that at 56 | 03c:40-41 | flat-read-scaling.tex: 267.83 (28), 261.92 (56) | V |
| HBM 387 to 542 GB/s | 03c:42 | same: 387.12 (28), 541.86 (56) | V |
| 553 GB/s HBM counted | 03c:43, table | principal_memory.csv Flat HBM counted 552.99 (flat-usweep-20261020) | V |
| 261 GB/s DDR counted | 03c:44, table | principal_memory.csv 261.38 | V |
| 55% of 1 TB/s | 03c:44 | 553/1000 = 55.3% | V |
| Ratio 2.1 | 03c:45 | 552.99/261.38 = 2.116 (useful 542/262 = 2.07) | V |
| Spread 542-587 | 03c:47 | 542 Oct useful; 587.0 `s0_striped_h42`, 586.9 `s1_legacy_hbm`; see R3C-06 | V (range), source unnamed |
| 571 socket 0 (Nov) | 03c:47 | ranking.csv `s0_split_h56` 571.2, `s0_legacy_hbm` 571.5, `s0_hbm_capacity56` 571.8 | V (rounding 571/572) |
| 587 socket 1 (Nov) | 03c:47 | `s1_legacy_hbm` 586.9, `s1_split_h56` 586.9 | V |
| 588 / 233.8 GB/s, 9468 | 03c:50 | na2024llmcpu; same as HEAD 02b | C (cited, not re-read) |
| 680-840 / 235-245, 9470C | 03c:51 | ibeid2025aurora; same as HEAD 02b | C |
| McCalpin 555/700 | 03c:52 comment | configs/literature.toml (hw-bench) 555 read, 700 Triad per A0 HPC-10; not rendered | V (in comment only; R3C-01) |
| Uncore 2.50 to 1.54 GHz, 14 to 56 cores | 03c:63-65 | hw-bench FINAL_RESEARCH_SUMMARY.md:16, SCIENTIFIC_CLAIMS.md:9 | V |
| About 350 W, power clipping throughout, no thermal | 03c:65-66 | same | V |
| Idle 139 / 116 ns; loaded 209 / 373 ns | 03c:71-72, table | principal_memory.csv: 139.08, 116.17, 209.05, 373.39 | V |
| Loaded streaming 549 / 262 GB/s | 03c:75, caption | flat-loadedlat-20261016 `loaded_stream_n55_*` medians: HBM 548.9, DDR 262.1 | V |
| About 33 lines per streaming core | 03c:77 | 549e9 × 209e-9 / 64 / 55 = 32.6 (32.0 at 56) | V (R3C-07) |
| 58 lines per core for 1 TB/s at 209 ns | 03c:78-79 | 1e12 × 209e-9 / 64 / 56 = 58.3 | V |
| L2 queue 48 | 03c:79-80 | anandtech2021goldencove, dead URL, flagged in 02-xeon:117 | U (flagged elsewhere) |
| DDR saturates about 28 cores | 03c:73 | 267.83 at 28 vs 261.92 at 56 | V |
| Remote HBM 46.5, local about 539 GB/s | 03c:116 | raw records remote_repeat s0 read hbm m1 t56: samples [44.2, 45.3, 49.0, 46.5, 50.6], median 46.5; local repeat [555.5, 534.9, 538.9, 539.3, 545.8], median 539.3 | V |
| UPI 4 × 16 GT/s × 2 B = 128 GB/s per direction | 03c:117-119 | arithmetic 4 × 16 × 2 = 128; links/rate from tab:xeon-max-peaks; 2 B per transfer assumed | V arithmetic, U premise (R3C-08) |
| 99.1-101.7% of isolated sum, six configs | 03c:120 | not rechecked | C |
| 1,159 GB/s local first touch; 254 interleaved | 03c:122-123, table | ranking.csv span_hbm_membind 1,159.25 [1,145-1,175]; span_hbm_interleave 254.28 [251-256] | V |
| 1,187 [1,180-1,194] (42/14), shard 1,147 | 03c:125, table | s01_striped_h42 1,186.6 [1,180.4-1,193.5]; shard 1,147.3 | V |
| 1,164 [1,141-1,169] (56/0), shard 1,154 | 03c:126, table | s01_hbm_capacity56 1,164.03 [1,140.8-1,169.4]; shard 1,154.4 (pool 112 GiB) | V |
| About 2% more | 03c:127 | 1,186.6/1,164.0 = +1.9% | V |
| Overlaps 52/4 range | 03c:128 | 52/4 = 1,169.1 [1,161.9-1,182.1]; overlap 1,180-1,182 | V |
| 16 GiB 56/0 control 1,163 | 03c:128 | s01_split_h56 1,162.8 (16 GiB, 56 HBM, 0 DDR) | V |
| 52/4: 1,169 [1,162-1,182], shard 1,160 | table | s01_striped_h52 | V |
| 28/28, 256 GiB: 1,015 [1,008-1,024], shard 817 | 03c:136-137, table | s01_capacity256_h28 1,015.18 [1,008.2-1,024.4]; shard 817.36 | V |
| DDR alone about 261 GB/s per socket | 03c:129 | s0_legacy_ddr 261.4, s1 261.6 | V |
| 112 GiB HBM / 144 GiB DDR split in 256 GiB run | 03c:135 | unchanged from HEAD | C |
| Cache: 546 at 8 GiB, 134 at 64, 82 at 128 | 03c:183-184 | cache-working-set.tex: 546.08, 134.13, 81.66 | V |
| Hit 92 / 45 / 12% | 03c:185 | 91.88, 44.76, 12.11 | V |
| 16 GiB: hit about 85%, fills 78 GB/s, quarter of HBM | 03c:185-187 | hit 84.86, fill 78.30; 16/64 = 1/4 | V |
| 56 GiB: 531 vs 149-153 GB/s | 03c:199-200 | unchanged from HEAD | C |
| 112.95 TFLOP/s BF16, 225.92 integer T op/s, 1.99 GHz, about 99% | 03c:208-210 | SCIENTIFIC_CLAIMS.md:16, FINAL_RESEARCH_SUMMARY.md:31 (94-99% across paths; AMX near 1.99 GHz) | V |
| Shape N=14336, K=4096, M=1-4096 | 03c:211-213 | principal_gemm.csv M set {1,...,4096} | V |
| Ridges 204 / 432 BF16, 409 / 864 INT8 | 03c:218-219 | gemm.csv 204.2, 432.1, 408.5, 864.3 (408.5 rounds to 409) | V |
| Intensity 1.01 BF16, 2.04 INT8 at M=1 | 03c:232 | gemm.csv 1.01; INT8 2.04 (DDR) / 2.05 (HBM) | V |
| BF16 0.229 to 0.327 TFLOP/s, 1.43x | 03c:233-234 | 0.2287 to 0.3272; ratio 1.431 | V |
| INT8 0.471 to 0.713, 1.51x | 03c:234-235 | 0.4713 to 0.7134; ratio 1.514 | V |
| About 324 GB/s HBM, 59% of 553 | 03c:235 | gemm.csv measured_gbs 322.7; 58.4% | M |
| 227 GB/s DDR, 87% of 261 | 03c:236 | gemm.csv measured_gbs 225.6; 86.3% | M |
| HBM gains at M=4096: 7% and 0.4% | 03c:236 | 39.258/36.745 = +6.8%; 70.477/70.206 = +0.4% | V |
| oneDNN 35% / 31% of tile ceiling at M=4096 | 03c:237-238 | tile_fraction 0.348 (BF16 HBM), 0.312 (INT8 HBM) | V |
| BF16 crosses HBM/DDR ridge at M=512 / 1,024 | 03c:240 | first intensity >= ridge: 512 (349 vs 204), 1,024 (506 vs 432) | V |
| INT8 crosses HBM ridge at M=256, never DDR | 03c:241 | 256 (486.6 vs 408.5); DDR max 786.8 < 864.3 | V |
| 486 FLOP/byte at M=4096 vs 1,792 | 03c:243 | gemm.csv 486.26; one-pass bytes (2 × 4096 × 14336 × 4096) / (2 × (4096 × 14336 + 14336 × 4096 + 4096 × 4096)) = 1,792 | V |

### 03b numbers (inputs: 8.03e9 and 70.55e9 parameters, 4.89 bpw per cut map D7)

| Number | Location | Source or inputs | Status |
|---|---|---|---|
| 8.03, 70.55 billion parameters | 03b:13 | not in grattafiori2024llama3; back-derived from 16.1 / 141 GB | U (R3C-10) |
| Q8_0 8.5 bpw; Q4_K_M 4.89 bpw | 03b:14-15 | cut map D7 (llamacpp2026 quantize README, pinned commit); README not re-opened | V per cut map |
| 8B BF16 16.1 GB | table | 8.03e9 × 16/8 = 16.06 | V |
| 8B Q8_0 8.5 GB | table | 8.03 × 8.5/8 = 8.53 | V |
| 8B Q4_K_M 4.9 GB | table | 8.03 × 4.89/8 = 4.908 | V |
| 70B BF16 141 GB | table | 70.55 × 2 = 141.1 | V |
| 70B Q8_0 75.0 GB | table | 70.55 × 8.5/8 = 74.96 | V |
| 70B Q4_K_M 43.1 GB | table | 70.55 × 4.89/8 = 43.12 | V |
| 15.0 of 16 GiB | table | 16.06e9 / 2^30 = 14.96 | V |
| 128 GiB = 137 GB | table | 128 × 1.0737 = 137.4 | V |
| 40.2 GiB (70B Q4_K_M) | 03b:67 | 43.12e9 / 2^30 = 40.16 | V |
| KV 128 KiB per token (8B), 320 KiB (70B) | 03b:62-63 | 2 × 32 × 8 × 128 × 2 = 131,072 B; 2 × 80 × 8 × 128 × 2 = 327,680 B; matches eq:kv-live-payload form 2 L n_KV d_h s | V |
| 32k context: 4 GiB / 10 GiB | 03b:63-64 | 32,768 × 128 KiB = 4 GiB; × 320 KiB = 10 GiB | V |
| 16 × 8k contexts: 16 / 40 GiB | 03b:64-65 | 131,072 tokens × 128 KiB = 16 GiB; × 320 KiB = 40 GiB | V |
| 8B BF16 + contexts about 31 GiB, about half of 64 GiB | 03b:65-66 | 15.0 + 16 = 31; 31/64 = 48% | V |
| 70B Q4_K_M + contexts about 80 GiB, exceeds socket by about 16 GiB | 03b:66-68 | 40.2 + 40 = 80.2; 80.2 - 64 = 16.2 | V |
| Nominal ridges 109 / 355 BF16, 218 / 709 INT8 | table | 108.9/1000 = 108.9 (109); 108.9/0.3072 = 354.5; 217.9/1000; 217.9/0.3072 = 709.3 | V |
| Measured ridges 204 / 432, 409 / 864 | table | 112.95/553 = 204.2; /261.4 = 432.1; 225.92/553 = 408.5; /261.4 = 864.3 | V |
| Ceilings 553 [1,000], 261 [307.2] | table | as above; nominal from tab:xeon-max-peaks | V |
| 8B BF16 bound 34 [62] / 16 [19] tokens/s | table | 553/16.06 = 34.4; 1000/16.06 = 62.3; 261.4/16.06 = 16.3; 307.2/16.06 = 19.1 | V |
| 8B Q4_K_M 113 [204] / 53 [63] | table | 553/4.908 = 112.7; 1000/4.908 = 203.8; 261.4/4.908 = 53.3; 307.2/4.908 = 62.6 | V |
| 70B Q4_K_M 13 [23] / 6.1 [7.1] | table | 553/43.12 = 12.8; 1000/43.12 = 23.2; 261.4/43.12 = 6.06; 307.2/43.12 = 7.12 | V |
| 70B Q8_0 DDR 3.5 [4.1]; HBM does not fit | table | 261.4/74.96 = 3.49; 307.2/74.96 = 4.10; 69.8 GiB > 64 GiB | V |
| Ratio about 2.1, nominal 3.3 | 03b:107-108 | 553/261.4 = 2.12; 1000/307.2 = 3.26 | V |
| BF16 crosses at 512 / 1,024; INT8 at 256, not DDR | 03b:84-86 | gemm.csv (see above) | V |
| 35% / 31% | 03b:87 | tile_fraction | V |
| 1.43x / 1.51x | 03b:109 | see above | V |
| Single sequence two orders left of ridges; 32 sequences still left | 03b:82-83 | m = 1 gives 1 (BF16) or 2 (INT8) FLOP/byte against 204-864 (factor 100-430); m = 32 gives 32 or 64 against 204 or 409 | V |
| Synthesis table: 553/261; 139/209, 116/373; 204/409, 432/864; 539/46.5; 1,159/254; 1,187/1,164; 92/85/45/12% | table | all as in 03c rows above | V |
| "Order of magnitude" remote vs local | 03b:209 | 539.3/46.5 = 11.6 (read kernel only; R3C-12) | V, qualified |
| Ratio 2.1 vs nominal 3.3 in synthesis | 03b:208 | as above | V |

## (c) Cut-map conformance checklist

Cut-map rows are from A1-cut-map.md, "Ch.3 group C", §2 rules, D2, D7 and the §6 citation fixes.

| Item | Status | Note |
|---|---|---|
| 3.4 lead: four-term definition list (useful / counted / lookup / fill) | Met | Present at 03c:12-20. Over budget (167 vs 110 words; R3C-14). |
| 3.4 lead: data-availability sentence with hw-bench revision | Met | 03c:21-23, but "All values" overstated (R3C-05). |
| 3.4.1 D2: 553 counted (Oct, s0, 8 GiB) as reference; 542-587 spread with sources | Partly met | Convention and spread stated; sources of the spread are not named (R3C-06). |
| 3.4.1 ratio 2.1 stated as counted | Met | 03c:45. |
| 3.4.1 same-SKU comparison (McCalpin 555/700, Na 588) and Triad gap note | Not met | Na and Ibeid stated; McCalpin only in a comment; Triad gap absent; "comparable" overstated (R3C-01). |
| 3.4.1 uncore/power paragraph linked to saturation, as hypothesis | Met | 03c:63-69, explicitly "an interpretation, not a proof". |
| 3.4.1 Little's law folded in: own latencies, 33 lines, 58 for 1 TB/s at 209 ns > 48 | Met | Numbers V; see R3C-07 for the unverified 48 and core-count inconsistency. |
| 3.4.1 DDR saturates at about 28 cores | Met | 03c:73. |
| 3.4.2 non-additivity: 42/14 = 1,187 vs 56/0 = 1,164 (+2%), power/uncore flagged as hypothesis | Met on numbers, defective wording | Numbers and ranges exact; hypothesis correctly flagged; description of the experiment inaccurate (R3C-02). |
| 3.4.2 name the read kernel for remote HBM 46.5 | Met | "56-core Flat read repeat" at 03c:115. |
| 3.4.2 UPI capacity derived, no new remote figures | Met | 128 GB/s derived; no new remote figure added. Premise 2 B unstated (R3C-08). |
| 3.4.3 keep; quote about 85% hit at 16 GiB | Met | 03c:185-187. |
| 3.5 "register-only AMX tile ceiling" in text and caption | Met | 03c:211, 227. |
| 3.5 oneDNN reaches 35% / 31% at M=4096 | Met | 03c:237-238. |
| 3.5 do not re-derive AI/ridge | Met, with an addition | Ridges are stated, not derived. The 324/227 GB/s traffic figures are an unrequested addition (R3C-04). |
| 3.6 single ridge/ceiling set, measured with nominal in brackets; merge tab:nominal-ridge and tab:token-bounds | Met | One table `tab:token-bounds`; FP32 row dropped without note (R3C-13). |
| 3.6 fits-where cites eq:kv-live-payload and fixes 4-bit sizes (D7) | Met | Q8_0 8.5 and Q4_K_M 4.89 bpw; 4.9 / 43.1 GB; 8.03/70.55 counts unsourced (R3C-10). |
| 3.6 closing synthesis table of measured limits (HBM/DDR GB/s, idle/loaded ns, ridges, local/remote, two-socket, Cache hit vs working set) | Met | `tab:measured-limits` has all six rows; labelling and generalisation issues (R3C-11, R3C-12). |
| 3.6 synthesis presupposes no engine results or RQs | Met | No engine or RQ reference; "for the rest of the thesis" is mild (R3C-12). |
| Delete NOTE INT-4 | Met | No `\info` left in either file. |
| `utilization` to `utilisation` | Met | 03b:113. |
| No `\info`, `\unsure`, `\todo` rendered | Met | Only `% CITE-A4` comment in 03c:52. |
| Labels kept if referenced | Met | Removed `sec:platform-nominal-roofline` and `tab:nominal-ridge` have no references; `sec:platform-concurrency` kept (label placement, R3C-07). No label renamed. |
| §6 fix `03b:29`: drop na2024llmcpu from the m FLOP/byte sentence | Met | The cite is gone from 03b. |
| §6 Little's law uses the thesis's own latencies, not Ibeid's 9470C | Met | 139/116/209 ns used. |
| "next chapter" forward references removed | Met | None in either file. |
| Style: Flat/Cache, SNC4, Quadrant, GiB for hardware, GB for payloads, British -ise | Met | "GiB" for capacities, "GB (10^9)" in the weights table caption. |
| Nothing carrying an argument or a measured number removed without a destination | Partly met | Dropped items listed in R3C-09 and R3C-13; the Ibeid-based Little's law numbers (38 and 10 lines per core, 2,100 and 540 lines) are replaced by own-latency numbers as the map directs. |
| Additions beyond the cut map | Minor | 324/227 GB/s (R3C-04), the 1,163 control, the 128 GB/s UPI figure (requested), a "Crossing is not compute-bound" restatement in 03b (duplicates 03c). |
