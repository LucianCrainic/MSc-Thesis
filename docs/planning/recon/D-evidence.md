# D: evidence audit of the planning document (re-check on 5 December 2026)

Scope: every status row of `docs/planning/future-chapters-plan.md` (28 Nov) against the repositories as they are today. Read-only; nothing was modified, checked out or submitted; no cluster access.

## 0. Conventions and state of the repositories

| Short form | Repository, ref (today) | Notes |
| --- | --- | --- |
| `E:` | `<local>/llama3.x.c` (TinyLlama.c), `develop` @ ffab59f (5 Dec) | history rewritten 28 Nov; `docs/results/*.md` (results), `docs/research/*.md`, `docs/history/{timeline,decisions,hash-map,audit-2026-11}.md`, `docs/roadmap.md`. Result docs already cite the CURRENT hashes (hash-map.md maps old to current) |
| `E:snc4` | same repo, `feat/snc4-domains` @ 80dd65f, unmerged (also worktree TinyLlama.c-snc4) | 40 files, +7096/-1129 relative to develop |
| `E:pamx` | same repo, `perf/prefill-amx` @ dea96b5, unmerged | AMX GEMM/attention prefill experiments, 12 files |
| `E:2c91b0c` | develop commit 2c91b0c (29 Nov), last tree that still contains the deleted ledger, reference-numbers and plans | `git show 2c91b0c:<path>` |
| `E:6647545` | develop commit 6647545 (29 Nov), last tree with the cross-engine harness (xengine scripts and tools) | ancestor of develop |
| `E:campaigns-2026-11` | tag `campaigns-2026-11` = 3628b10 | scripts of tracks A1-E6 and their one-campaign summarisers |
| `K:` | `<local>/benchmark` = `struggling-student/benchmark`, `develop` @ 89b291f (4 Dec) | THIS IS the "separate repository" for CPU benchmarks. Plan cited `refactor/three-engine-hbm-benchmark@111b7e0`: that branch name and the object 111b7e0 no longer exist locally; the successor `refactor/three-engine` (b534797) was merged into develop (738c763, 1 Dec) |
| `B:` | `<local>/llm-backend-analysis`, `main` @ 8564696 | unchanged since 19 Oct |
| `H:` | `<local>/hw-bench`, `feature/bandwidth-configuration-study` @ 3865c21 | unchanged; `develop` (f4bfacb) and `main` (d17f83f) are older |

Result data in the repositories are Markdown tables only (engine), CSV (hw-bench, backend), or nothing committed (benchmark: `K:results/` holds only `.gitkeep`). Raw per-run JSON/CSV of every engine job stayed on the cluster ("not in the repository"). Outside the four repos there is an uncommitted local folder `<local>/bench-analysis/` (not a git repo) with raw `summary.json` of the benchmark campaigns (147 run directories under `data/2026-12-explore-q8` etc.) and generated CSV/Markdown tables (`out-explore/`, `out-2026-12-03-q8-threads/`, `out-2026-12-04-q8-fixes/`); its README labels every table "Exploratory: R = 3, one node per cell, not for the thesis text".

Node labels: result docs use "node A/B" (Flat) and "Cache node C/D". The A/B labels are not consistent with host identity across documents (the ledger names hosts; two docs disagree on which host is "node A"), so I give the label exactly as the document states it. For P4 jobs (`hybrid-memory.md`) the doc says only "one Flat node"; the ledger (E:2c91b0c LEDGER.md) shows two different Flat nodes: I call them Flat node X (jobs 5950121, 5962577, 5963869, gate 5968583) and Flat node Y (5950120, 5962578, 5962626, 5962596, 5963862); mapping X/Y to A/B is NOT recorded anywhere I could verify. Clustering: every engine, hw-bench and backend result is Flat/Quadrant (or Cache/Quadrant); no SNC4 measurement exists in any repo (E:snc4 `docs/cluster.md`: "The HBM nodes are being reconfigured by the cluster operators from Flat/Quadrant to Flat/SNC4. No job has run on one yet."; K `docs/hardware.md:35` lists SNC4 as "may become available").

Where the plan cites documents that were renamed (all under `E:docs/` @ ffab59f): `xengine-results.md` -> `results/xengine-8b.md` (and `results/xengine-70b.md`, harness removed); `hybrid-memory-results.md` -> `results/hybrid-memory.md` (now holds C3/C4, c4g, C6b, TTFT, validation); `kernels.md` -> `results/simd-kernels.md`; `hbm-ddr-research.md` -> `results/hbm-ddr-70b.md`; `plans/hybrid-limits.md` -> `research/hybrid-limits.md`; `plans/E-followups/E6-*` -> `research/batched-decode-design.md`; `hbm-ddr-placement.md`, `numa-placement.md`, `tensor-parallel.md`, `gemv-stagger.md`, `prefill-gap.md`, `gs64-gemm.md`, `numa-tp-prefill-results.md` (-> `results/numa-tp-prefill.md`), `ttft-70b-diagnosis.md`, `concurrent-tiers.md`, `concurrent-tier-bandwidth.md` -> `results/`; `status-2026-11-22.md`, `plans/*`, `campaign/hybrid-memory/{LEDGER,reference-numbers}.md` deleted (see section 5).

## Table 1. Experiment blocks

Job-id search: every id of the plan was searched with `git grep -w` on all local refs of the four repos. Hits: engine develop/branches (docs/results, docs/research, docs/history, tools/hybrid_limits.py, tests/tools); K only 5950121 and 5929406 in `K:docs/refactor/phase0/{tinyllama-prior-art,workloads-capacity-cost}.md` (citations of the engine's own measurements); B and H: none (apparent matches were digits inside raw JSON numbers). Not present anywhere in docs today (only in E:2c91b0c ledger or hash-map): 5962596, 5962597 (hash-map.md:77 merge subject only; ledger at E:2c91b0c LEDGER.md:269,275), 5949471 (timeline.md:359, hash-map).

| Block | Plan status | Status today | Job ids found (where) | Engine tree | Node role | Mode | Data form | Changed since plan? | Rerun planned/needed per docs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A tier effect 8B decode | I (5892201/02/196) | I, unchanged. TTFT: Flat DDR 8B at P=2048 cold now exists (C0 5950120: ddr 1.242 s 1S / 0.797 s 2S vs hbm-only 1.183 / 0.822; `E:docs/results/hybrid-memory.md:104-137`); Cache TTFT and P/L(8192) DDR on current tree still M | 5892201, 5892202, 5892196 (`E:docs/results/xengine-8b.md:5,580`); gs64 TTFT 5910223 (`E:docs/results/gs64-gemm.md:15,86`); 5950120 | 4432ede for the three xengine jobs (xengine-8b.md:11; harness 2425382/c7e4c16); gs64 TTFT e0964a5 | HBM: node A; DDR: node B; Cache: Cache node C; gs64 TTFT: node B; C0: Flat node Y | Flat/Quadrant; Cache/Quadrant | Markdown only (xengine tables generated from `runs.csv`, which is NOT in any repo, also absent at 6647545) | NEW: C0 DDR TTFT at 2048; the decode headline predates the stagger default (16a2c4c, 25 Nov, +5.0% 8B 1S, `gemv-stagger.md:80`), so "decode current" in the plan is not true for the final tree. K:explore-q8 (2-3 Dec) is a second, newer 8B Q8 cross-engine data set (TinyLlama.c b227bf5, gs32 checkpoints) | xengine-8b.md/roadmap list only follow-ups (Cache anchor with counters, llama.cpp one process per socket); no rerun of the table is planned in E; K has a new three-engine campaign instead |
| A' FP32 control | hbm measured (B7); ddr 1S A6; 2S ddr M | unchanged: 2S FP32 DDR still M (`tensor-parallel.md` has no DDR rows) | 5839003 (1B), 5839004 (8B) (`E:docs/results/tensor-parallel.md:250`); 5713411 (A6) (`numa-placement.md:104`) | b09ecc9 (B7); 9753611 (A6) | node A both | Flat/Quadrant | Markdown only | no; `K:explore-fp32` (74 cells, 13.2 node-h) planned but "Hold FP32" (not submitted; `K:docs/refactor/STATUS.md`, LOG 2026-12-02) | K FP32 awaits author decision |
| B 70B fits 2S | decode I; clean TTFT P (gate 5962597) | decode I; **TTFT clean prewarmed set now DONE** (5963862: c1 t2048 5.149 s [5.139-5.686], t8192 24.115; c2 ddr t2048 5.412; c7 amx 5.160 / avx512 37.501; `hybrid-memory.md:197-215`); harness discrepancy closed (h1: 6.44 s cold median = 5950121's 6.56; ~20% gap was cold-process start; decisions.md record 33) | 5950121, 5962577, 5962596, 5962597, 5963862, 5963861 plan gate (`hybrid-memory.md` validation record `:448-470`) | 5bdaa80 (5950121), 9496baf (5962577), afc6c5f (5963862) | Flat node X (5950121, 5962577), Flat node Y (5963862, 5962596) | Quadrant | Markdown only | **gate 5962597: no result recorded in any doc** (only the merge subject `hash-map.md:77`; ledger says "queued/next"); 5962596 results only in ledger at E:2c91b0c LEDGER.md:270-275; 5950121 synthetic and TTFT cells declared VOID | none planned; the doc fixes the reported figure as prewarmed TTFT with cold separately |
| C serial ladder | I (5950120) | I, unchanged | 5950120 (`hybrid-memory.md:34-171`) | 5bdaa80 | Flat node Y | Quadrant | Markdown only | no | none |
| D concurrent, fits | I | I; plus c3 fits 32768 (5962577: serial 7.199, rows -1.2% / -0.8%) and C0 rows grid 0.1/0.2/0.3 x c14 at 4096/32768 | 5935827, 5936152, 5936167 (`concurrent-tiers.md:100-109`), 5962577, 5950120 | 6b45f5c (engine code of d623f27) for P3; 9496baf; 5bdaa80 | P3: "one Flat node, same for every job" (label not given); P4: X/Y | Quadrant | Markdown only | no | none |
| E weight spill 70B 1S | 4096 I; 32768 I except kvmatch (queued); grid M | **rows-kvmatch 1S DONE** (C6b 5962626, 5 reps): d4096 kvmatch c14 5.483 (+10.4%), c20 5.092 (+2.5%); d32768s c14 3.544 (+2.4%), c20 3.452 (-0.2%); `hybrid-memory.md:350-401`. Cores x fraction grid at 1S still M (only c14, c20 at auto fraction); the "-20% vs planner default" applies to rows-auto only, kvmatch c14 is +2.4% | 5935860 (`concurrent-tiers.md:180-199`), 5962578, 5962626, 5962625 plan gate, 5962575 plan gate | 6b45f5c; 9496baf; c26a7b9 | P3 node (unlabelled); Flat node Y | Quadrant | Markdown only | NEW: kvmatch result; the headline gain is now stated as +10.4% (kvmatch c14 vs serial 4.969) with +11.1% (5.370 vs 4.834) kept as a "different baseline" (`hybrid-memory.md:398`) | no replication on the second node (all C6/C6b on one node) |
| F K/V spill 2S | C3/C4 I; c4g P | **c4g DONE** (5963869, 1:46:34, 52 runs, tree 71cef31): all 8 split cells -0.6% to -2.0% vs serial-w80, 0 of 5 reps above anchor; model had predicted +1.7%...-0.5%; unmodelled split cost ~1.5% (`hybrid-memory.md:313-348,403-425`). Planner-capacity 56/37/28 K/V layers unchanged | 5962577 (`:227-300`), 5963868 (K/V-layer search), 5963869 | 9496baf; 71cef31 | Flat node X | Quadrant | Markdown only | NEW result; also profile of split-cell grid NOT done (`:439`) | open item in doc: profiled 16- and 8-core split cells (~4 min) |
| G Cache comparator at spill | M (C8 skipped) | M. `hybrid-memory.md:437`: "C8 (Cache mode) because no Cache-mode node is on this partition"; ledger still names Cache nodes (a debug-partition node, `5950126` diagnostic) so plan §9 item 12 inconsistency is unresolved | 5950126 only (8B stall diagnostic on a Cache node, `hbm-ddr-70b.md:172`) | - | Cache node | Cache/Quadrant | none | no | roadmap: "C8 (Cache mode, no Cache-mode node on the partition)" |
| H prefill kernels | I; clean set P | **clean set DONE** (5963862, see B); AMX vs AVX-512 = 7.3x at 2048, 6.8x at 8192; M=256 vs 1024 only in 5935864 (7.915 -> 5.603 s at 2113) | 5935864, 5950121, 5962596, 5963862 | cf26544 + native profile tool (5935864); afc6c5f | node B (5935864: "second Flat node"); Flat node Y | Quadrant | Markdown only | 5935864 TTFT figures are cold-process medians without the pause scan introduced later | roadmap: 70B TTFT kernel micro-benchmark and re-run of cross-engine 70B rows at M=1024 (harness at 6647545, now removed) |
| I context ladder | I (8B older tree; 70B as B/F) | I, 70B now complete to 131072 (synthetic, checked at 32768: +0.8/+0.4%); 8B contexts only 4096/32768 on current tree (C0) and 512/8192/32768 on b09ecc9 (B7) | 5839003/4, 5950120, 5962577, 5963869 | b09ecc9; 5bdaa80; 9496baf; 71cef31 | node A (B7); X/Y | Quadrant | Markdown only | no | none |
| J concurrency | M | M. Batched decode: design only, gate FAILED on latency (5875687, 254c5b0, `research/batched-decode-design.md:1-26,355-359`); D-E3 open (roadmap). K harness is "one request in flight, batch 1" (`K:docs/overview.md:124`) | 5875687 | 254c5b0 | the node other than B7's (node B by the doc's wording) | Quadrant | Markdown only | no | none planned |
| K one-tree ablation | M | M and harder: knobs retired since the plan: `LLAMA_GEMV_STAGGER=0`, `LLAMA_Q8_GEMM=pipelined`, `LLAMA_Q8_KB_ORDER=chunks`, `LLAMA_TP_BATCH_REDUCE=wo` (`docs/configuration.md` "Retired"); `LLAMA_BACKEND` only `teams`. Still available: `LLAMA_KERNELS=scalar|avx512|amx`, `LLAMA_PLACEMENT`, `LLAMA_SOCKETS`, `LLAMA_THP=off|on|never`, `LLAMA_KV_LAYOUT=head|rows`, `LLAMA_PREFILL_BATCH` (configuration.md:57,71,77,98-103). No wrapper | - | - | - | - | - | **the plan's ablation list can no longer toggle stagger** | needed for F4.1/F4.2 (plan §2) |
| L1 llama.cpp 8B Q8_0 | measured (xengine) | measured on b1b770d90, tree of xengine; harness removed (205524f, last at 6647545); K now pins llama.cpp b12864 (`K:configs/engines/llamacpp.yaml`) | 5892201/02/196 | - | A/B/C | Quadrant | Markdown only | newer, different-pin data in K explore-q8 (prose in `K:docs/refactor/STATUS.md`, CSV only in bench-analysis) | none stated |
| L2 llama.cpp 70B | I | I: 5910211, 5913407, 5912354 (`xengine-70b.md:65,127-130`) | as listed | llama.cpp older pin; engine rows re-measured 70eb8b8 | node A | Quadrant | Markdown only | no | none |
| V1 vLLM 8B | I (0.34.0+cpu); latest rerun M | unchanged; K pins vLLM v0.34.0 (`K:configs/engines/vllm.yaml`, commit 62d4bc3c), i.e. no newer release adopted; "latest stock vLLM" re-pin still M | 5892201/02/196 | - | A/B/C | Quadrant | Markdown only | no | still needed |
| V2 vLLM 70B FP32 DDR | I | I (5910177, `xengine-70b.md:127`) | 5910177 | - | node A | Quadrant | Markdown only | no | none |
| V3 concurrency Cache | I (vLLM 0.30.0); Flat M | unchanged: peak 631-1,175 / 117-176 tok/s (`B:results/tables/backend_selection/key_numbers.csv@8564696:16-17`); Flat M | none (no job ids in B) | - | Cache node | Cache/Quadrant | CSV (`B:results/tables/backend_selection/*.csv`, e.g. `curve_summary.csv`) | no | Flat and latest vLLM both needed |

New / other job ids found that the plan does not list (older than 5963869): 5962575 (plan gate C3/C4/C6), 5962625 (plan gate C6b), 5962626 (C6b, 84 runs, 1:53:11, Flat node Y), 5963861 (plan gate TTFT), 5963862 (TTFT + h1, 70 runs, 2:19:14, Y), 5963868 (c4g plan/K-V search), 5949331 (70B 2S long, 65536, `concurrent-tiers.md:116`), 5935734/5935771 (P3 checks), 5929402/5929376 (gates).

Job ids NEWER than 5963869 anywhere in the four repos or their local refs:
- 5968583: merge gate of the P4 campaign (`E:docs/history/timeline.md:370`, merge subject of c5ecae1/fcc4c2b; ledger at E:2c91b0c LEDGER.md:362: "submitted"; no pass/fail text recorded).
- 5993160: 8B two-socket measurement of the gather in `LLAMA_TP_RESIDUAL=split` (copy cost 18-25 ms per 2048-token prefill: 128 gathers of ~2 MiB at ~14 GB/s) quoted in the commit message of bc9794a (develop, 30 Nov). No result document, no table.
- 6024808: prototype job for the gs32 AMX-INT8 GEMM unrolled over group pairs (bitwise; shapes, 1 and 56 threads, warm and cold weights) cited in `E:pamx src/kernels/gemm.c:772` (dea96b5, 4 Dec). No result document.
- (Outside the four repos, local directory names in bench-analysis/data) 6023882 q8-threads microbenchmark tools job, 6024364 q8-fixes tune job, 6024810 q8-fixes tools job; the q8-threads sweep is one job (1 h 09 min, 17 valid runs, `K:docs/explore/Q8_THREADS.md` section 7.1); explore-q8 = 144 completed Slurm jobs without ids recorded in K.

## Table 2a. Engine features (plan §4.1)

All paths at `E:` develop ffab59f unless noted.

| Item | Plan | Today | Evidence |
| --- | --- | --- | --- |
| AVX-512 GEMV, attention, norms | I | I | `src/kernels/gemv.c`, `attention.c`, `kernels.c` |
| VNNI W8A8 gs64 and gs32 GEMV | I | I | `src/kernels/gemv.c`; hash-map 63446d8 (perf/gs32-gemv) |
| Worker teams, fan-out, flag joins | I | I (only backend; OpenMP gone) | `src/system/workers.c`; `docs/configuration.md:95,130` |
| Bound regions + page verification | I | I | `src/system/numa.c` |
| Two-socket TP | I | I | `src/model/tp.c`, `shards.c` |
| Batched prefill AVX-512/AMX-BF16/AMX-INT8 (gs64, gs32) | I | I, plus opt-in `LLAMA_TP_RESIDUAL=split` (6e90354, 1 Dec), `LLAMA_Q8_PIECE=fit`, `LLAMA_Q8_ACC=fresh` (b227bf5, 1 Dec); no committed timing result for them | `src/kernels/gemm.c`, `src/model/prefill.c`; `docs/configuration.md:63-68`; `docs/architecture.md:287` |
| Tiled and AMX-BF16 prefill attention | I | I (default for W8A8, edad5a4) | `src/kernels/attention.c`; `E:pamx` has further unmerged attention changes |
| Head-major KV | I | I (default `head`) | `docs/configuration.md:71`; 7d6e230 |
| Planner hbm-only/ddr/hybrid | I | I | `docs/configuration.md:100,157`; merge 748f989 |
| Concurrent row split | I (opt-in) | I (opt-in) | `docs/configuration.md:157`; merge 9f9538d |
| GEMV stagger | I (default) | I (always on; `=0` retired 29 Nov) | `docs/configuration.md:66,136` |
| Synthetic KV + min-seconds guard | I (build option) | I; now CMake `-DTINYLLAMA_SYNTHETIC_KV=ON` | `CMakeLists.txt:58`; `docs/configuration.md:115` |
| Bench prewarm | I (opt-in); gate result not recorded | I (opt-in, d6e5779); gate result STILL not recorded | `docs/configuration.md:114`; `docs/history/hash-map.md:77` |
| Group decode attention | I (opt-in) | I (opt-in) | `docs/configuration.md:70` |
| Multi-request batched decode | M | M (design only, gate failed on latency; D-E3 open) | `docs/research/batched-decode-design.md:1-26`; `docs/roadmap.md` |
| BF16-only or INT8 K/V | M | M (roadmap "BF16 K/V cache", owner question D-E2) | `docs/roadmap.md` Decode and attention |
| INT4 weights | M | M | no occurrence in `docs/architecture.md`, `roadmap.md` |
| SNC topology support | M (rejected by design) | **P: implemented on an unmerged branch**: SNC4 memory-domain discovery, N-rank exchange up to 16 teams, per-rank HBM budgets, two-level batched reduction, socket unit on SNC4, SNC4 bring-up job; "No job has run on one yet" | `E:snc4` @80dd65f: `docs/research/snc4-design.md`, `docs/cluster.md:73-77`, `docs/roadmap.md`; develop still rejects SNC |
| K/V tiering by position within a layer | M | M (deferred with trigger) | `docs/roadmap.md` "Deferred, with their triggers" |
| Per-channel W8A8 passing HF gate | M | M (options untried) | `docs/roadmap.md` "Per-channel accuracy" |

## Table 2b. Scripts and tools (plan §4.2)

| Item | Plan | Today | Evidence / where it went |
| --- | --- | --- | --- |
| Generic bench/check job | I | I (CMake presets, ctest tiers added) | `scripts/cresco8.sbatch`, `scripts/lib/cresco8-common.sh` |
| Cross-engine 8B harness | I | **REMOVED from develop** (205524f/c5c73e3, 29-30 Nov) | last present at `E:6647545` (and d1c55e6): `scripts/xengine.sbatch`, `tools/xengine_{summary,tables,cell,vllm_client}.py`; vLLM patch `scripts/vllm/numa-hbm.patch` removed too. Replacement is the K harness (new campaigns) |
| Cross-engine 70B harness | I | **REMOVED** (same commit) | `E:6647545`: `scripts/xengine70.sbatch`, `tools/xengine70/` |
| Concurrent raw bandwidth | I | **REMOVED**: `scripts/concurrent-tier.sbatch`, `tools/concurrent_tier.py` (043643c), `bench/stream_bench.c` (e6359cb, 29 Nov) | last present at `E:e4cd6f7` / `0549cc5`; the doc `results/concurrent-tier-bandwidth.md:5-6` still names them. Figure `docs/figures/concurrent-tier-bandwidth.png` remains but its generator is gone |
| Row-split campaign | I | I | `scripts/concurrent-tiers.sbatch`, `tools/concurrent_tiers_summary.py` |
| P4 hybrid campaign + summary | P (unmerged fhc) | **I on develop** (merge c5ecae1, 28 Nov; 54 unit tests) | `scripts/hybrid-campaign.sbatch`, `tools/hybrid_campaign_summary.py` (`--json`, `--predict`), `tests/tools/test_hybrid_campaign.py` |
| Limits model | I / P (capacity model on fhc) | **I incl. planner capacity model** (`plan_layers` line 203, `t_serial` 260, `t_concurrent` 278; 2a683d1) | `tools/hybrid_limits.py`, `tests/tools/test_hybrid_limits.py` |
| TTFT diagnosis | I | **REMOVED**: `scripts/ttft-diagnosis.sbatch`, `tools/ttft_diagnosis_summary.py` (134084b) | last at `E:043643c` |
| Placement checker | I | I (+ SNC4 rank-set support on `E:snc4`) | `tools/check_placement.py` |
| One-tree ablation wrapper | M | M | none |
| Engine N-process concurrency driver | M | M | none (K is single request) |
| Cache-node 70B cells in hybrid-campaign (C8) | M | M | `hybrid-memory.md:437` |
| Latest stock vLLM build/pin | M | M (K pins v0.34.0) | `K:configs/engines/vllm.yaml` |
| Thesis plotting scripts for F4-F8 | M | M. Existing: `tools/plot_hbm_ddr.py` (3 SVGs), `bench-analysis/tables.py` (outside git, CSV/Markdown tables of K campaigns) | `tools/plot_hbm_ddr.py` |
| Three-engine harness (`K:`) | P (code, no results, dirty tree) | **I, merged and cluster-validated**: smoke 118/118 valid, explore-q8 144 valid, q8-threads 17 valid; results NOT committed (`K:results/` empty) | `K:docs/refactor/STATUS.md`; `K:docs/explore/Q8_THREADS.md` |
| hw-bench notebooks 00-07 | I | I | `H:notebooks/00..07_*.ipynb` @3865c21 |
| Old campaign scripts and summarisers (A1-E6) | (not in plan) | tag only | `E:campaigns-2026-11` (3628b10), incl. `tools/e6_model.py` |

## Table 3. Figures and tables

Rule applied: PLOT-NOW only if (a) measured, (b) tree/node final or no rerun planned, (c) copyable from a committed source. "Tree" = engine tree stated in the doc (current hash).

| ID | Data source today | Machine-readable? | Measured / modelled / derived | One tree, one node? | Plan says rerun/ablation? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| F4.1 decode ladder | `E:docs/results/simd-kernels.md` (5621182, 8924502 older tree; node A), `numa-placement.md:34` (5713411, 9753611, node A), `tensor-parallel.md:42-43,63` (5839004, b09ecc9, node A), `gemv-stagger.md:80-84` (5934862-64, a7ce5a3, node A) | Markdown only | measured | NO: 4 trees (one node A; the plan said "different nodes", all four are node A) | plan: "one-tree ablation rerun recommended"; OpenMP, packed4 and stagger-off cannot be re-run on the current tree | PLACEHOLDER (mixed trees; ablation planned and its knob list shrank) |
| F4.2 prefill ladder | `numa-tp-prefill.md:312-320` (5845031/2, 51fe649, node A), `prefill-gap.md:5,123,144` (5892439, 1c77c18, node B), `gs64-gemm.md:12,15` (5910223, e0964a5, node B) | Markdown only | measured | NO: 3 trees, 2 nodes | plan: ablation rerun; `campaign_tables.py` exists, plot script missing | PLACEHOLDER |
| F4.3 arena map | `docs/results/hbm-ddr-placement.md` s1, `architecture.md` | n/a | diagram | n/a | no | DRAW-NOW (no measurement) |
| F4.4 decode timeline | `architecture.md` s4.3, s8 | n/a | diagram | n/a | no | DRAW-NOW |
| T4.1 feature status | `architecture.md` s2; this audit Table 2a | text | n/a | n/a | no | WRITE-NOW |
| T4.2 design steps | plan s2 + docs above | Markdown | measured, older trees | no | ablation | PLACEHOLDER for the "effect" column; commits/steps writable |
| T5.1 factor table | plan s3 | - | - | - | no | WRITE-NOW |
| T5.2 counter set | `E:docs/results/xengine-8b.md` s3 (harness removed but doc stays), `H:docs/06_COUNTERS.md@3865c21` | text | n/a | n/a | no | WRITE-NOW |
| F5.1 dependency order | thesis salvage (not in these repos) | - | - | - | - | out of scope of this audit |
| T5.3 threats | thesis salvage | - | - | - | - | out of scope |
| F6.1 decode by tier x engine x sockets | `xengine-8b.md:133-134,178-193` (4432ede; A/B/C nodes) | Markdown only; `runs.csv` NOT in repo -> "must be re-exported from cluster artefacts" | measured | NO: three nodes (anchor 1.004) and a tree that predates the stagger default (+5%); TTFT stale | plan: "rerun needed for latest stock vLLM"; K explore-q8 is a newer three-engine set (exploratory, not committed) | PLACEHOLDER |
| F6.2 achieved GB/s vs ceiling | `xengine-8b.md:214-215,228` (400/73%, 232/89%) | Markdown only | measured (counters) | A/B only; Cache node has no counters | none stated, but depends on F6.1 tree and on the unresolved 553 vs 569.1 reference (plan s9 item 1) | PLACEHOLDER |
| F6.3 70B 2S decode vs context | `hybrid-memory.md:172-195` (5950121, 5bdaa80), `:244-257` (5962577, 9496baf), `:313-348` (5963869, 71cef31); ddr at 130816 synthetic `:178-195` | Markdown only (copy from tables) | measured (32768 real, >=65536 synthetic checked +0.8/+0.4%) | one family, "engine code is develop's in every job" (`:475`); nodes X (all three jobs) | none | PLOT-NOW (use the real 4096/32768 cells + planner-layout serial cells; mark synthetic; c1 not admitted at 65536) |
| F6.4 J/token by tier | `xengine-8b.md:400-401` (10.96 / 21.03, 5892201/02, 4432ede) | Markdown only | measured, Flat only | no (stagger) | none; Cache has no counters | PLACEHOLDER (stale tree; Cache missing) |
| T6.1 cross-engine 8B | `xengine-8b.md:133-134` | Markdown only | measured | no | vLLM rerun needed | PLACEHOLDER |
| T6.2 70B engine vs llama.cpp Q8_0 | `xengine-70b.md:44-59` (5929406/7, 5935580 on 70eb8b8; llama.cpp 5910211/5913407, older pin; node A) | Markdown only | measured | engine 70eb8b8 vs older llama.cpp pin; K has a newer 70B three-engine set (hybrid-2s 10.2 tok/s, llama.cpp 2.5-3.0) | none stated | PLACEHOLDER (two competing cross-engine sources; decide which is final) |
| F7.1 raw concurrent bandwidth | `concurrent-tier-bandwidth.md:15-27,128-135`, `docs/figures/concurrent-tier-bandwidth.png` (committed) | Markdown tables; figure exists but generator `tools/concurrent_tier.py` removed | measured (stream bench; 7 reps; nodes A and B) | engine tree irrelevant (stream bench trees 5968de4..5cb0b8f); E5 uses engine GEMV | no | PLOT-NOW (re-plot from tables; reference 569.1 vs Ch.3's 553 must be stated) |
| F7.2 serial ladder vs model | `hybrid-memory.md:34-171` (C0, 5950120, 5bdaa80, node Y) + `hybrid-limits.md:149-150` calibration | Markdown only; model reproducible by `tools/hybrid_limits.py` | measured (points) + modelled (lines) | yes for C0 (one job); the 70B 40/40 point is older tree/other node | none | PLOT-NOW for 8B C0 points (1S/2S), model lines labelled modelled; leave out the 70B 40/40 older-tree point |
| F7.3 rows vs serial vs HBM-only | P4 set: `hybrid-memory.md:72-102` (8B), `:232-243` (70B 2S 32768), `:244-257`, `:313-348`, `:350-401`; P3 set `concurrent-tiers.md` | Markdown only | measured | P4 set: one engine family (develop code unchanged), nodes X (2S) and Y (1S); P3 jobs on a different tree 6b45f5c and "+11.1%" baseline differs | none (c4g done; 1S grid still missing) | PLOT-NOW for the P4 set (8B 4096/32768; 70B 2S 32768, 65536/98304/131072; 70B 1S 4096/32768 incl. kvmatch); use P3 only if labelled |
| F7.4 DDR cores x fraction heatmap | `hybrid-memory.md:313-348` (2S, 2 fractions x 2 core counts x 2 contexts) | Markdown only | measured, incomplete | n/a | 1S grid missing; 2S only a 2x2 | PLACEHOLDER (grid not a heatmap: 2S 2x2, 1S absent) |
| F7.5 capacity map | `tools/hybrid_limits.py plan_layers`; `hybrid-memory.md:303-311` (56/37/28; 54/46; 40/34 verified against 4 plan jobs); old `docs/figures/hbm-ddr-capacity.svg` | model (script) | modelled/derived | - | no | PLACEHOLDER under the "measured" rule (model reproduces every planner count; could be promoted by author decision) |
| T7.1 measured vs modelled | `hybrid-memory.md` ratio columns; stop-rule ranges `:427-433` | Markdown only | measured/modelled | P4 family | no | PLOT-NOW (table) |
| F8.1 TTFT phase breakdown | `ttft-70b-diagnosis.md:15,96-98` (5935864, cf26544 + native profile tool, node B) | Markdown only; profile tool `tools/xengine70/native_profile.c` removed | measured, cold-process, no pause scan | no | plan "clean prewarmed set" now exists but only totals (5963862) | PLACEHOLDER (cold, unscreened; prewarmed totals exist, phases not) |
| F8.2 decode vs context | 70B: as F6.3; 8B: `tensor-parallel.md` (b09ecc9, node A, pre-stagger) and C0 4096/32768 | Markdown only | measured | 8B part NO (older tree) | none | PLACEHOLDER for 8B panel; 70B panel = F6.3 |
| F8.3 throughput vs concurrency | `B:results/tables/backend_selection/curve_summary.csv`, `key_numbers.csv:16-17` @8564696 | CSV | measured, Cache mode, vLLM 0.30.0 | Cache node only | Flat missing; latest vLLM pending | PLACEHOLDER (Flat missing; old vLLM) |
| T8.1 E6 model table | `batched-decode-design.md` s3-5 | Markdown; model script only at tag `campaigns-2026-11` | modelled | n/a | J undecided (D-E3) | PLACEHOLDER (modelled; concurrency route undecided) |

## Table 4. Spot check of headline numbers

Locations are `repo:path@hash:line`; engine = develop ffab59f.

| Number (plan) | Found | Location | Job / tree stated | Result |
| --- | --- | --- | --- | --- |
| 8B W8A8 decode 51.9/29.8/46.3 (1S) and 99.1/55.9/79.2 (2S) | 51.9 / 29.8 / 46.3 and 99.1 / 55.9 / 79.2 | `E:docs/results/xengine-8b.md@ffab59f:133-134` | 5892201 / 5892202 / 5892196; tree 4432ede (:11) | MATCH |
| 400 GB/s (73%), 232 GB/s (89%) | 400 (73%), 232 (89%) | `xengine-8b.md:214-215,228` | 5892201 / 5892202; 4432ede | MATCH |
| J/token 10.96 vs 21.03 | 10.96 (HBM) vs 21.03 (DDR), 1S | `xengine-8b.md:400-401,416` | 5892201/02; 4432ede | MATCH |
| Cache keeps 75% / 54% | 75% (1S), 54% (2S) | `xengine-8b.md:478` | 5892196; 4432ede | MATCH |
| HBM-only ref 569.1 [554.2-571.2], best split 562.4, staggered 578.3 | 569.1 [554.2-571.2]; 562.4 [553.9-568.0] (54+2); 578.3 [562.1-595.6] | `E:docs/results/concurrent-tier-bandwidth.md@ffab59f:15-18,46-47` | node A (E1); stream-bench trees 5968de4.. | MATCH |
| E1 36+20 = 521.2 | 521.2 [513.6-529.1] | `concurrent-tier-bandwidth.md:133` | node A | MATCH |
| 70B 1S rows-auto 5.370 vs serial 4.834 (+11.1%), DDR 3.173 | 5.370 vs 4.834, +11.1% (tables show 5.37/4.83); DDR 3.17 / 3.173 | `E:docs/results/concurrent-tiers.md@ffab59f:188,198`; `hybrid-memory.md:370` | 5935860; tree 6b45f5c (P3); DDR 3.173 from 5962626 (c26a7b9) | MATCH, but P4 now headlines +10.4% (kvmatch c14 5.483 vs serial 4.969, 5962626, `hybrid-memory.md:364-370`) and calls +11.1% "a different baseline" (:398): quote both |
| 70B 2S hyb80 11.583 vs DDR 6.216 | 11.583 [11.571-11.600] (gs64 HBM) and 6.216 (gs64 DDR); the table at :50 is gs32 = 10.966 | `xengine-70b.md@ffab59f:57-59,141`; `hybrid-limits.md:15,149` | 5935580 / 5929407; 70eb8b8, node A | MATCH (gs64 only; gs32 differs, 10.966) |
| c1 d4096 10.51 / d32768 7.20 | 10.515 / 7.202 | `hybrid-memory.md:179-180` | 5950121; 5bdaa80; Flat node X | MATCH (rounding: doc 10.515) |
| 70B 1S 32768 3.433 / 2.769 / 2.975 | 3.433 (real, 5962578); **2.767** (rows-auto-c20) and **2.973** (serial-kv80) (synthetic, from 5962626) | `hybrid-memory.md:388,379,378` | 5962578 (9496baf) and 5962626 (c26a7b9); Flat node Y | DIFFERS in the 3rd decimal: 2.769 / 2.975 (plan, ledger) vs 2.767 / 2.973 (doc table now from the C6b job); the 5962578 values of those two cells are not tabulated in the doc |
| K/V spill 65536 5.295 / 5.284 / 4.981 | 5.295 / 5.284 (rows-auto-c20) / 4.981 | `hybrid-memory.md:248-251` | 5962577; 9496baf; Flat node X | MATCH |
| TP 91.25 vs 49.52 (1.84x) | 91.25 vs 49.52, 1.84 | `E:docs/results/tensor-parallel.md@ffab59f:20,42-43,63` | 5839004; b09ecc9; node A | MATCH |
| A6 50.76 vs 50.91, DDR 29.69, remote 12.84 | 50.76 vs 50.91, 29.69, 12.84 | `E:docs/results/numa-placement.md@ffab59f:34` | 5713411; 9753611; node A | MATCH |
| stagger +5.0% / +1.9% / +6.0% | +5.0% / +1.9% / +6.0% | `E:docs/results/gemv-stagger.md@ffab59f:80,82,84` | 5934862/3/4; a7ce5a3; node A | MATCH |
| TTFT 2113 tokens 7.915 -> 5.603 s | 7.915 [7.915-7.921] -> 5.603 [5.602-5.623] (-29.2%) | `E:docs/results/ttft-70b-diagnosis.md@ffab59f:15` | 5935864; cf26544 + native profile; node B | MATCH |
| engine vs llama.cpp 70B 10.97 vs 2.70 | 10.966 vs 2.704 (547 tokens, HBM) | `xengine-70b.md:50-51` | 5935580 vs 5910211/5913407; 70eb8b8 | MATCH |
| calibrated efficiency 0.758 and 0.721 | 0.758 (70B 2S), 0.721 (8B 1S) | `E:docs/research/hybrid-limits.md@ffab59f:149-150` | anchors 5935580, 5892201 | MATCH |
| loaded latency 206 / 366 ns | HBM 206 ns, DDR 366 ns | `concurrent-tier-bandwidth.md:279` | node A | MATCH |
| package power 348-355 W | 348-355 W | `concurrent-tier-bandwidth.md:27,260` | node A | MATCH |
| vLLM Cache 631-1,175 and llama.cpp 117-176 tok/s | "631-1,175" (631.335-1175.46) and "117-176" (116.962-176.302) | `B:results/tables/backend_selection/key_numbers.csv@8564696:16-17` | vLLM 0.30.0 (`B:docs/methodology.md:35`) | MATCH |
| hw-bench 42/14 = 1,186.6 [1,180-1,194] | 1186.646 [1180.352-1193.521] | `H:data/processed/bandwidth_search/ranking.csv@3865c21:2` (`s01_striped_h42`) | campaign flat-bandwidth-search-20261101 | MATCH |
| `s01_split_h56` 1,162.8 | 1162.826 [1138.806-1169.673] | `ranking.csv@3865c21:7` | same | MATCH |
| 28+28 = 483.4 vs 554.2 | 483.400607 vs 554.212793 (socket 0) | `H:data/processed/thesis/concurrent_tiers.csv@3865c21:6-7` | flat-thesis-20261011 | MATCH |

## 5. "reference-numbers" and LEDGER

- `docs/campaign/hybrid-memory/LEDGER.md` (362 lines) and `docs/campaign/hybrid-memory/reference-numbers.md` (471 lines): last present in tree `E:2c91b0c` (= commit before 5ddb243 on the restructuring branch; blobs 1d0ca3c7 / 53846766); deleted in 6be6533 (29 Nov "add the timeline, decision records, roadmap and cluster guide"; moved/folded 6568c4f, 6166ff7). Read with `git show 2c91b0c:docs/campaign/hybrid-memory/LEDGER.md` (note: the ledger names cluster hosts; do not copy those).
- The 2c91b0c ledger already contains the c4g/C6b/TTFT/h1 results (28 Nov) and "gate 5968583 submitted"; the plan's cb02da3 (dhm) ledger is superseded by it.
- What survives on develop: only "Section 4 and the Notes" of reference-numbers, "copied verbatim with the headings demoted": `E:docs/research/hybrid-limits.md@ffab59f:620-668` (appendix "values reported twice", row ids 4.01-4.19 kept). Rows 1.xx, 2.xx (e.g. 2.01-2.06 "decode current; TTFT stale", 2.91 counter bandwidth, 1.21, 1.84-1.99), 3.xx are NOT in develop; they exist only at 2c91b0c. Other pointers: `hbm-ddr-70b.md:275` (footnote to ref. s1.5b), `hybrid-limits.md:64`.
- The ledger's content was folded into `docs/results/hybrid-memory.md` (validation record), `docs/history/decisions.md` (records 29-33), `docs/cluster.md`, `docs/history/timeline.md`.

## 6. New evidence since 28 Nov (not in the plan)

Engine docs: `docs/history/timeline.md` and `decisions.md` END on 29 Nov; December work is documented only in `docs/configuration.md`, `docs/architecture.md` and commit messages, and `docs/roadmap.md` is stale (still lists the sequence-parallel residual as open). K holds the rest.

1. Cross-engine comparison removed from the engine repo (205524f, 29-30 Nov); data docs kept (`xengine-8b.md`, `xengine-70b.md`), harness at 6647545. Chapters 6/8 baselines now have two candidate sources (old xengine tree 4432ede vs new K campaign). Affects 4.x?, Ch.6.1, 6.3, 6.4, T6.1, T6.2.
2. K `docs/refactor/STATUS.md` (89b291f): smoke campaign 118/118 valid (placement shares, AMX attestation); `explore-q8` 144 valid, 11.3 node-h, TinyLlama.c pin b227bf5, gs32 Q8 checkpoints, R=3, two Flat nodes, prewarm 30 s. Leads: engine fastest in every decode cell (8B 1.39-2.15x best baseline; 70B hybrid-2s 10.2 tok/s), prefill behind vLLM from 1024 tokens (TTFT ratio 0.52-0.73 8B, 0.35-0.48 70B), llama.cpp 2S slower than 1S, HBM roofline fraction 0.58-0.76 vs DDR 0.80-0.91, hybrid rows 8B costs 1-3%. Affects Ch.6.1-6.4, 8.1; data are exploratory and uncommitted.
3. K `docs/explore/Q8_THREADS.md` s7-8 (abfd5fa, 89b291f): thread sweep 14-56, 8B Q8: HBM frac_n flat (~0.75), gap 5.0 ms/token at 56 threads = kernel 3.0 + serial 1.0 + attention 0.86 + per-op 0.67; sync cost <1 ms (H1 refuted); two-socket penalty grows 0.33 -> 1.74 ms; 55 cores/socket decode 4.3% faster than 56. Affects Ch.4.2 (sync), 4.4, 6.5.
4. K `Q8_THREADS.md` s8.1 (89b291f): "Full-socket decode runs at the package power limit": 349 W in every full-socket run (HBM and DDR, 1S and 2S), prefetch fix +15.2% at 14 threads but -0.1% at 56; fixes 1 and 2 dropped. Independent confirmation of the plan's power-cap mechanism (concurrent-tier-bandwidth s6). Affects Ch.6.5, 7.1.
5. E `perf/seq-residual` (6e90354) and `perf/gemm-pieces` (b227bf5): opt-in `LLAMA_TP_RESIDUAL=split`, `LLAMA_Q8_PIECE=fit`, `LLAMA_Q8_ACC=fresh`, bitwise; only measurement is the gather cost 18-25 ms per 2048-token 8B prefill (job 5993160, in a commit message); no TTFT result. Affects Ch.4.6, 8.1; roadmap item "modelled -24 ms" now implemented but unmeasured.
6. E `perf/prefill-amx` (unmerged, dea96b5) and K `explore/prefill-amx` (campaign config only, f712c18; no result committed). Affects Ch.8.1 only if merged.
7. E `feat/snc4-domains` (unmerged, 80dd65f): SNC4 support complete in code and tests; operators are reconfiguring nodes; SNC4 stays "pruned" in the plan but is now a realistic future-work/extra block. Affects plan s3.1/3.4, Ch.4.3 sentence "rejects SNC", Ch.5 clustering row, Ch.9.
8. E docs: per-socket engine retirements (29 Nov) and CMake/ctest (`docs/building-and-testing.md`): affects Ch.5 reproducibility wording and block K.
9. E P4 finals (28 Nov): c4g null result, C6b kvmatch, prewarmed TTFT, cold-start explanation of the TTFT discrepancy (decisions.md records 33). Affects Ch.7.4-7.6, 8.1, plan s5.1/5.2: the "map" changes: 1S 32768 kvmatch c14 +2.4% (not -20%); 2S K/V spill: no split wins (c4g best -0.6%).
10. K `docs/explore/METRICS_AUDIT.md` (e516d89): 31 metrics, 19 present, 8 derivable, 1 needs capture (peak AMX/FMA TOPS for MFU); `configs/calibration/xeon-max-9480.yaml` fills roofline_gbps from hw-bench counted ceilings (ADR-043). Affects Ch.5.4.
11. K 26 planner plan JSONs `K:docs/explore/hybrid-plans/*.json` (--plan-only at b227bf5). Affects Ch.4.7 capacity arithmetic for 8B/70B FP32 and Q8.
12. E exchange-abort race fixes (3f6e938, 5 Dec; also on snc4): correctness only.
