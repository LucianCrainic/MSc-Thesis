# A2 E6 summary: 03c-hardware-measurements.tex (§3.4, §3.5) and 03b-platform-llm.tex (§3.6)

Word counts are approximate (prose, tables and captions, markers excluded; my own counter, which reads about 10% above the map's baseline).

## (a) Words per section

| File / section | Before | After | Map row |
|---|---|---|---|
| 03c lead (§3.4) | ≈130 | ≈113 | 3.4 lead |
| 03c §3.4.1 (prose, fig. caption) | ≈340 | ≈310 | 3.4.1 |
| 03c §3.4.2 (prose) | ≈270 | ≈265 | 3.4.2 |
| 03c §3.4.3 | ≈150 | ≈150 | 3.4.3 |
| 03c §3.5 | ≈290 | ≈275 | 3.5 |
| 03b §3.6 (prose, 3 tables) | ≈1,060 incl. NOTE | ≈970 | 3.6 |

Targets of the map were not met in full. The new material (four-term list, spread, published comparison, non-additivity, synthesis table and paragraph) offsets cuts. The 03b figure includes about 400 words of tables. Overall by my counter 2,353 → about 2,300 (about 2,140 → about 2,070 by the map's counter); a further trim is needed if 1,750 is binding, and the first candidates are the §3.4.2 shard-bound sentence and the Na/Ibeid sentence.

## (b) Removed or moved passages of substance

- §3.4 lead: "controller bandwidth ... archived campaign selection, timings and acceptance checks" shortened to the four-term list and the data-availability sentence.
- §3.4.1: "HBM served more concurrent traffic with less growth in latency" is replaced by the unequal-load caveat (HPC-20).
- §3.4.2: "Using both tiers can increase aggregate throughput or expand the working set" and "The ranking changes if ..." are replaced by the non-additivity paragraph.
- §3.5 final paragraph ("Local HBM helps most ..." and the companion-atlas pointer) is folded into one sentence, and the atlas pointer is dropped.
- 03b §3.5.1 (Roofline text and `tab:nominal-ridge`) is merged into §3.6.2 and the merged table. The AVX-512 FP32 ridge row (6.8/22) is dropped because it has no measured counterpart.
- 03b §3.5.4 (concurrency, Ibeid 9470C latencies, 16 fill buffers, 38 lines/core) is deleted and folded into §3.4.1 using own latencies (33 / 58 lines per core). The nominal-versus-measured 38/33 line is not kept, since 38 came from the 9470C latencies.
- 03b "This is the regime in which ..." is deleted (CE-R22).
- Section-lead signpost and the nominal Roofline subsection title are deleted.

## (c) Numbers added or changed

| Number | Source / inputs |
|---|---|
| hw-bench revision 3865c21 | existing comment in 03c line 1 |
| 542–587 GB/s spread; 571 (s0), 587 (s1) | `data/processed/bandwidth_search/ranking.csv@3865c21` rows `s0_split_h56` 571.19 and `s1_split_h56` 586.92 (verified); 542 from `flat-read-scaling.tex` |
| ratio ≈2.1 (counted) | 553/261 = 2.12 |
| Na 588/233.8, Ibeid 680–840/235–245 | moved from HEAD `02b-memory-subsystem.tex`; not re-verified |
| 58 lines/core | 1e12 × 209e-9 / 64 / 56 = 58.3 (checked) |
| 33 lines/core (kept) | 549e9 × 209e-9 / 64 / 55 = 32.6 (55 streaming cores). Over 56 cores it would be 32.0 |
| UPI ≈128 GB/s per direction | 4 links × 16 GT/s × 2 B, labelled derived; links and rate are in `02-xeon-max-processor.tex` and `tab:xeon-max-peaks` |
| 16 GiB 56/0 control 1,163 GB/s | `ranking.csv@3865c21` `s01_split_h56` 1,162.83 [1,138.8–1,169.7] (NEW to the thesis; sourced) |
| +2% | 1,187/1,164 = 1.020 |
| 85% hit and 78 GB/s fills at 16 GiB | `figures/hw-characterisation/cache-working-set.tex` (84.86, 78.30) |
| 324 and 227 GB/s; 59% and 87% | 0.327e12/1.01 = 323.8 and 0.229e12/1.01 = 226.7 (BF16, derived from existing rates and the intensity 1.01; EX-58) |
| Weights: 8B 16.1 / 8.5 / 4.9 GB; 70B 141 / 75.0 / 43.1 GB | 8.03e9 and 70.55e9 parameters × (16, 8.5, 4.89)/8. The parameter counts are NOT in the old file; they back-derive from the old 16.1 and 141 GB and are the HPC-12 values |
| 128 GiB = 137 GB | 128 × 2^30 |
| 70B Q4_K_M + sixteen 8k contexts | 43.1 GB = 40.2 GiB + 40 GiB = about 80 GiB, exceeding the 64 GiB socket by about 16 GiB (the old conclusion is unchanged); 8B BF16 15.0 + 16 = 31 GiB |
| Decode bounds (tokens/s), measured [nominal] | 8B BF16 553/16.06 = 34.4 [62.3], 261/16.06 = 16.3 [19.1]; 8B Q4_K_M 4.908 GB: 112.7 [203.7], 53.2 [62.6]; 70B Q4_K_M 43.12 GB: 12.8 [23.2], 6.05 [7.12]; 70B Q8_0 74.96 GB: DDR 3.48 [4.10], HBM does not fit one socket |
| Ridges 204/432, 409/864 (measured); 109/355, 218/709 (nominal) | existing thesis values |
| Ridge crossings M=512/1024 (BF16), M=256 / none (INT8) | existing 03c text |
| 35%/31% | existing 03c text |
| Synthesis table cells | all existing: 553/261, 139/116, 209/373, 539/46.5, 1,159/254, 1,187/1,164, hit 92/85/45/12% |

## (d) NOTE boxes, REVIEW and TODO

- NOTE (INT-4) deleted. Gist: the promise that the next chapter compares llama.cpp and vLLM against these ceilings was removed. Those engines are baselines in the experimental chapters.
- No REVIEW or TODO items in these files.

## (e) Labels

- Kept: `sec:platform-llm`, `sec:platform-capacity`, `sec:platform-token-bounds` (now the "Ridges and decode bounds" subsection), `eq:token-bound`, `tab:token-bounds` (now the merged table), `tab:model-capacity`, `sec:measured-memory`, `sec:measured-local-memory`, `sec:measured-placement`, `sec:measured-cache`, `sec:measured-projections`, and all figure and table labels in 03c.
- Moved: `sec:platform-concurrency` is now inside §3.4.1, after the Little's-law paragraph. Referenced from `04-performance-background.tex:323` and `02-xeon-max-processor.tex:136`; it now resolves to §3.4.1, so those sentences ("applies the relationship to ...") should be checked by E3 and E4.
- Dropped (unreferenced): `sec:platform-nominal-roofline`, `tab:nominal-ridge`.
- New: `sec:measured-limits`, `tab:measured-limits`.
- Other files: `00-introduction.tex:42` (`tab:token-bounds`) now points at the merged table (measured values), and `04-performance-background.tex:96` (`sec:platform-capacity`) still resolves. Both text contexts may need E1/E3 to re-read. `02-experimental-platform.tex` calls §3.6 "platform-llm" in a signpost (E5).
- Build check: tectonic completes without errors or undefined references (other editors' files in flux).

## (f) Flags for the supervisor

1. CITE-A4: `mccalpin2023bandwidth` (555 read / 700 Triad, same SKU) is a comment in §3.4.1; the Triad gap discussion (HPC-09) is not written. Needs A4.
2. The published-figure comparison is from HEAD 02b. The Ibeid values are not verified (HPC-10). Both were kept.
3. 8.03e9/70.55e9 are not in the thesis text; they are asserted in §3.6.1 as the parameter counts. Verify against the Llama 3.1 sources.
4. Q8_0 = 8.5 bpw is from the cut map and HPC-12 (not re-verified); the thesis cites `llamacpp2026` for both formats. Q4_K_M = 4.89 bpw follows D7.
5. "48-miss L2 queue" rests on the unverifiable `anandtech2021goldencove` (flagged in E4's file); I cite only `\secref{sec:xeon-max-cores}`.
6. 33 vs 32 lines: kept 33 (55 streaming cores) and used 56 for the 58 estimate, as the brief states.
7. Non-additivity: the 42/14 row is a 16 GiB pool while the table's 56/0 row is a 112 GiB pool. I added the same-pool 16 GiB control (1,163). The hypothesis is flagged as such.
8. Measured ridges 204/432 use the 553/261 counted rates in the table, and nominal bound/ridge brackets use the 1 TB/s and 307.2 GB/s from `tab:xeon-max-peaks`. 70B Q8_0 has no HBM bound ("does not fit one socket"); the two-socket case is covered only by the caption's sentence about at most doubling.
9. The section title changed from "What the platform implies for LLM inference" to "Implications for LLM inference". The 3.6 closing paragraph is about 85 words.
10. The word target (1,750) was not reached; see the table in (a).

## Round 2

Words (my counter): 03c 1,400 → 1,229; 03b 973 → 915 (round 1 → round 2 net about -230). Ch.3 in the private build: pp. 12–24 (13 pages; Appendix A at p. 25).

Applied: R3C-01 (published figures stated as other SKUs, 9470C above 553; McCalpin stays `% CITE-A4`); R3C-02 (rewritten as replacing 14 of 56 HBM cores per socket: 1,164 → 1,187 GB/s, +2%, against 1,429 GB/s for the same groups measured separately; hw-bench `data/processed/bandwidth_search/ranking.csv@3865c21` rows `s01_hbm_cores42` 1,003.8 and `s01_ddr_cores14` 425.3; power/uncore stays a hypothesis; shard-bound prose cut to one sentence); R3C-03 and R3C-12c (no "DDR supplies capacity"; closing paragraph states the +2% finding and "summarised for reference"); R3C-11 (row relabelled); R3C-04 (M=1 traffic figures deleted); R3C-05 ("measured values come from hw-bench; published and derived values are marked"); R3C-06 (sources in a LaTeX comment: 542 = October 8 GiB useful read; 553 = October counted `flat-usweep-20261020`; 571/587 = November `s0_split_h56`/`s1_split_h56`); R3C-07 (55 cores for 33, 56 cores for 58, stated; `% FLAG(A4)` for the 48; label `sec:platform-concurrency` moved directly after the subsection label); R3C-08 (derived UPI figure dropped, "2 B per transfer" unsourced; the order-of-magnitude remote statement stays); R3C-10 (`% TODO(A4-cite)` comment); R3C-15 (caption clause); R3C-09a ("exclusive allocation" restored).

Reported or rejected: R3C-13 FP32 ridge row (6.8/22) was removed in round 1, kept removed (no measured counterpart); R3C-09b/c and R3C-16 not restored (word budget); R3C-09d: the "Local HBM helps most when little weight data is reused" sentence and the companion-atlas pointer are dropped (the first is unsupported); R3C-14 addressed by cuts only.
