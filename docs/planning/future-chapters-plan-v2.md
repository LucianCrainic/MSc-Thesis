# Plan v2 for Chapters 4–9 (5 December 2026)

**Gate 1 (5 December 2026): the author accepted every recommendation of §13.** The resulting section states are in `DECISIONS.md` D19–D20.

Planning document, not thesis text. Supersedes `future-chapters-plan.md` (v1, 28 Nov 2026) where §0 says so; other v1 sections stay valid by reference ("v1 §n"); v1 Appendix A is not carried over.
Sources: `docs/planning/recon/{A-build,B-thesis,C-engine-paths,D-evidence}.md`, `HASH-MAP.md`, `DECISIONS.md`, branch `docs/ch3-quadrant-snc4`, and the repositories of §1. Nodes are named by role.

## 0. Change log against v1

| # | What changed | Why (source) | Supersedes |
| --- | --- | --- | --- |
| 1 | Engine is `LucianCrainic/TinyLlama.c`; history rewritten 28 Nov 2026; only new hashes are cited | `E:docs/history/timeline.md:8`; `HASH-MAP.md` | v1 "How to read the sources" |
| 2 | Engine docs moved to `docs/results/`, `docs/research/`, `docs/history/`; ledger, plans, status and reference-numbers deleted | recon C (a) | every v1 `E:` path |
| 3 | `hybrid-memory.md` renumbered: v1 §5 → §4, §5.2 → §4.2, §5.3 → §4.3; c4g is §4.4; C6/C6b is §5; `architecture.md` §10 is now "Kernels" | recon C (b) items 1–2 | v1 7.5, 4.7 anchors |
| 4 | 8B decode 51.9/29.8/46.3 (1S) and 99.1/55.9/79.2 (2S) come from `xengine-8b.md`, not the README; the README has no numbers now | recon C (d); recon D Table 4 | v1 §0 |
| 5 | Model range: README lists 1B, 8B, 70B (`E:README.md:69-71`); `architecture.md` §1 says 1B, 3B, 8B, 70B | recon C (d) | v1 §3.1 Model row, §9 item 18 |
| 6 | c4g grid finished (job 5963869): all 8 split cells −0.6% to −2.0% vs serial-w80, 0 of 5 repetitions above the anchor (measured); the model had predicted +1.7%, +0.6%, +1.3%, +0.4% and −0.5%, −0.4% (modelled) | `E:docs/results/hybrid-memory.md` §4.4 | v1 7.5, §3.3 F, §5.1 c4g row, F7.4, R10 order |
| 7 | rows-kvmatch at 1S done (job 5962626): d4096 c14 +10.4%, c20 +2.5%; d32768 c14 +2.4%, c20 −0.2% (measured) | same doc §5 | v1 §3.3 E "queued", §4.3 |
| 8 | Headline weight-spill gain is +10.4% (5.483 vs 4.969 tok/s, kvmatch c14, job 5962626); +11.1% (5.370 vs 4.834, job 5935860) is kept as "a different baseline" | same doc §5 and Validation record §3 (+10.35% raw) | v1 §0, 5.1, 5.2, 7.4 |
| 9 | 70B 1S d32768: rows-auto-c20 2.767 and serial-kv80 2.973 tok/s in the doc (job 5962626, synthetic); v1 gave 2.769 / 2.975 (ledger, job 5962578). Source wins | same doc §5; recon D Table 4 | v1 7.4 |
| 10 | "−20% vs planner default at 1S d32768" holds for rows-auto-c20 only; kvmatch c14 is +2.4% | same doc §5 | v1 §5.1, §5.2 "loss" example |
| 11 | Clean prewarmed 70B TTFT set done (job 5963862): c1 t2048 5.149 s, t8192 24.115 s; c2 5.412 s; c7 AMX 5.160 s vs AVX-512 37.501 s (measured); 6.4 vs 5.2 s gap is the cold start (h1) | same doc §3 | v1 §3.3 B/H, 8.1, §9 item 21 |
| 12 | Cross-engine harness removed from the engine (`205524f`; last at `6647545`/`d1c55e6`); result docs kept. Replacement: `K:` three-engine harness, merged, cluster-validated; its results are exploratory and uncommitted | recon C (a); recon D Table 2b; `K:docs/refactor/STATUS.md` | v1 §4.2, F6.1 source, L1/V1 |
| 13 | Block K cannot toggle the GEMV stagger (`LLAMA_GEMV_STAGGER=0` retired) | `E:docs/configuration.md:66,136` | v1 §2 ablation list |
| 14 | Raw concurrent-bandwidth tool, stream bench and TTFT-diagnosis tools removed (`043643c`, `e6359cb`, `134084b`); F7.1's generator is gone | recon C (a) | v1 F7.1 source, §4.2 |
| 15 | P4 campaign script and summary are on develop (merge `c5ecae1`); the capacity model is in `tools/hybrid_limits.py` | recon D Table 2b | v1 §4.2 "P" rows |
| 16 | P4 node time 14.3 node-h for 11 jobs (v1: 8.31 for four) | `hybrid-memory.md` Validation record §1 | v1 §3.5, R10 |
| 17 | C0 (job 5950120) ran 240 runs in 1:37:00 (v1: 180) → about 24 s per 8B run (derived) | same §1 | v1 §2, §3.5 rate |
| 18 | Fits case: best split −0.7% to −3.5%, worst −9.7% (8B); v1 said −0.8% to −3.5% | `hybrid-memory.md` §0, §1.4 | v1 §0, §5.1 |
| 19 | Calibrated-ceiling ratios: 8B 0.91–1.15, 70B 2S 0.86–1.02, 70B 1S 0.97–1.15 (v1: 0.87–1.02) | same §7 | v1 7.6 |
| 20 | xengine decode tree `4432ede` predates the stagger default (`16a2c4c`, +5.0% 8B 1S); v1 called it "decode current" | recon D Table 1 row A; `gemv-stagger.md:80` | v1 F6.1 status |
| 21 | 8B Flat DDR TTFT at 2048 exists on develop code (C0, cold): ddr 1.242 / 0.797 s vs hbm-only 1.183 / 0.822 s (1S/2S, measured) | `hybrid-memory.md` §1.3 | v1 block A "TTFT missing" (DDR part) |
| 22 | All 71 v1 §8 keys are in `references.bib`; `vllm2026` is the vLLM metrics design page | recon B §8 | v1 §8 preamble and corrections 4 |
| 23 | v1 §9 item 6 closed in Chapter 3 ("The tiers are not additive.", `T:03c-hardware-measurements.tex:129-135`, both branches); all v1 `T:` line numbers are stale | recon B §6, headline | v1 §9 item 6, every `T:` |
| 24 | SNC4 un-pruned: HBM nodes reconfigured to Flat/SNC4 since 4 Dec 2026; no SNC4 data exist; engine support on unmerged `feat/snc4-domains` | `T3:02b-memory-subsystem.tex` (§"Clustering and NUMA"); `S:docs/cluster.md` "Flat/SNC4 nodes" | v1 §3.1 Clustering, §3.4 SNC4, §4.1 SNC row, §5.3 Clustering control, 4.3 "rejects SNC" |
| 25 | Budget 45 → 46.5 pages with SNC4; Chapter 4 cut 10 → 8.5; reserve 1.5 | §2 | v1 §0 table, per-chapter budgets |
| 26 | New IDs F6.5, T6.3 (Ch.6 SNC4), F7.6, T7.2 (Ch.7 SNC4), T5.4 (rank layouts) | §4 | — |
| 27 | One figure per message: F8.2 keeps the 8B panel only (70B panel = F6.3); c4g cells go into F7.3; F7.4 is the 1S grid only | §4 | v1 F7.4, F8.2 |
| 28 | `K:` ref is `develop@89b291f`; v1's `refactor/three-engine-hbm-benchmark@111b7e0` no longer exists | recon D §0 | v1 `K:` row |
| 29 | Prewarm gate 5962597 and merge gate 5968583 have no recorded result | recon D Table 1 row B, "newer ids" | v1 §2 row 16, §4.1 |
| 30 | Na et al. framework: brief says llama.cpp, Chapter 3 branch notes say Intel Extension for PyTorch; open | `DECISIONS.md` D8 | v1 §8 (no framework stated) |

## 1. How to cite sources now

| Short form | Repository, ref | Notes |
| --- | --- | --- |
| `E:<path>` | `TinyLlama.c`, `develop@ffab59f` (5 Dec 2026) unless a hash follows | results only as Markdown tables; trees and jobs are named inside each doc |
| `E:<path>@2c91b0c` | last develop commit with the old doc layout | deleted docs (`docs/plans/*`, `status-2026-11-22.md`, `xengine-results.md`); carries host names — do not copy them |
| `E:LEDGER@5ddb243` | `docs/campaign/hybrid-memory/LEDGER.md` with node labels | campaign ledger (deleted on develop) |
| `S:<path>` | `TinyLlama.c` branch `feat/snc4-domains@80dd65f`, **unmerged** | SNC4 design `docs/research/snc4-design.md`, `docs/cluster.md` |
| `H:<path>@3865c21` | `hw-bench`, `feature/bandwidth-configuration-study` | unchanged |
| `B:<path>@8564696` | `llm-backend-analysis`, `main` | unchanged |
| `K:<path>` | `benchmark`, `develop@89b291f` | results not committed (`K:results/` empty) |
| `T:<file>:<line>` / `T3:` | thesis `develop@46a05d3` / `docs/ch3-quadrant-snc4@68eb6d5` | files under `thesis/chapters/sections/` |

Translating a v1 citation: hash → `HASH-MAP.md` (rows marked inferred, candidate or low: cite the result doc and job id instead,
never the hash); path and section anchor → `recon/C-engine-paths.md` (a) and (b); deleted doc → `@2c91b0c` or `LEDGER@5ddb243`;
"reference-numbers" rows 4.01–4.19 → appendix of `E:docs/research/hybrid-limits.md`, other rows only `@2c91b0c`; `T:` lines →
re-read the current file (recon B §3 lists the labels).

## 2. Page budget (body cap 78; Chapters 1–3 reserved 29.5; Chapters 4–9 ≤ 48)

| Ch. | v1 | v2 | Per section, v2 (v1 where different) | Cut or added, and why |
| --- | ---: | ---: | --- | --- |
| 4 | 10 | 8.5 | 4.1 1.0, 4.2 1.0 (1.5), 4.3 1.5, 4.4 1.5 (2.0), 4.5 1.0, 4.6 1.0 (1.5), 4.7 1.5 | −1.5: the design ladder is carried by T4.2 and F4.1; prefill detail moves to 8.1 (one place for TTFT); ablation (K) is unrun |
| 5 | 5 | 5.5 | 5.1 1.0, 5.2 1.0, **5.2.1 0.5**, 5.3 1.0, 5.4 1.0, 5.5 1.0 | +0.5: Clustering row of T5.1 and the engine's SNC4 rank model (T5.4) |
| 6 | 9 | 10.5 | 6.1 2.5, 6.2 1.0, 6.3 1.5, 6.4 2.0, 6.5 2.0, **6.6 1.5** | +1.5: Quadrant-vs-SNC4 subsection (F6.5, T6.3) |
| 7 | 11 | 12 | 7.1 2.0, 7.2 2.0, 7.3 1.5, 7.4 2.0, 7.5 2.0, 7.6 1.5, **7.7 1.0** | +1: S3/S4 on the placement map (F7.6, T7.2) |
| 8 | 6 | 5.5 | 8.1 2.0, 8.2 1.5 (2.0), 8.3 2.0 | −0.5: F8.2's 70B panel duplicates F6.3 |
| 9 | 4 | 4.5 | 9.1 1.5, 9.2 0.5, 9.3 1.0 (0.5), 9.4 1.5 | +0.5: clustering limitations (Quadrant-only cells, SMT, Cache+SNC4) |
| | **45** | **46.5** | reserve 1.5 (48 − 46.5); body total 29.5 + 46.5 = 76 | under R1 (b), 8.3 can fall to 1.0 → reserve 2.5 |

Floats at final size (a 5 cm figure with caption ≈ 0.4 page, a table row ≈ 0.03 page; estimate): Ch.4 4 figures + 2 tables ≈ 2.8 pp;
Ch.5 1 figure + 4 tables ≈ 1.5 pp; Ch.6 5 figures + 3 tables ≈ 3.0 pp; Ch.7 6 figures + 2 tables ≈ 3.2 pp; Ch.8 3 figures + 1 table
≈ 1.4 pp. Appendix A is 5 pages (cap 8): the SNC4 bring-up record and per-campaign knob lists fit in the 3-page headroom.

## 3. Section states

States are applied strictly (brief): **DRAFT** = all evidence I, final tree and node, no rerun planned; **MIXED** = prose only for the
measured part; **SKEL** = heading, label, one TODO, placeholder floats, zero prose. A section only partly dependent on an open
decision is MIXED (the dependent sentences are placeholders); wholly dependent is SKEL. Quadrant results on develop code count as
final-tree evidence under the SNC4 design's invariant "Quadrant is untouched" (`S:docs/research/snc4-design.md` §6; verified off the
node only). Gate questions (Q) in §13. Labels are proposals.

| § (label) | pp | State | Evidence (job ids) | Floats | Written now | Blockers |
| --- | ---: | --- | --- | --- | --- | --- |
| 4.1 `sec:eng-requirements` | 1.0 | DRAFT | `E:docs/architecture.md` §1, §9; `E:docs/plans/README.md@5ddb243` §1; `E:docs/history/timeline.md:10-16` | T4.1 | full prose; engine name via a macro | Q2 (name) |
| 4.2 `sec:eng-execution` | 1.0 | SKEL (Q4a) / MIXED (Q4b) | `E:src/system/workers.c`; architecture §8; effects on older trees (F2, audit §6) | F4.4 | Q4b: team mechanism prose | SNC4 branch rewrites `workers.c` (N teams, N−1 coordinators); ladder numbers on mixed trees |
| 4.3 `sec:eng-memory-ownership` | 1.5 | SKEL (Q4a) / MIXED (Q4b) | `E:src/system/numa.c`; `E:docs/results/numa-placement.md:34` (5713411, tree 9753611) | — | Q4b: mbind/first-touch/verify prose | `numa.c` rewritten (domains, explicit map per domain); A6 on older tree; block K |
| 4.4 `sec:eng-decode-kernels` | 1.5 | MIXED | `E:src/kernels/gemv.c`, `attention.c`; `gemv-stagger.md:80-84` (5934862-64, a7ce5a3) | F4.1 | kernel and KV-layout mechanism | F4.1 mixed trees; stagger re-check on SNC4 (`S:` design §8) |
| 4.5 `sec:eng-tensor-parallel` | 1.0 | SKEL (Q4a) / MIXED (Q4b) | `E:src/model/tp.c`; `tensor-parallel.md` (5839003/4, b09ecc9, pre-stagger) | — | Q4b: shard layout prose | `tp.c` rewritten (N-rank exchange, two-level reduction) |
| 4.6 `sec:eng-prefill` | 1.0 | MIXED | `E:src/kernels/gemm.c`; `numa-tp-prefill.md` (5845031/2), `prefill-gap.md` (5892439), `gs64-gemm.md` (5910223) | F4.2 | precision ladder mechanism | F4.2 mixed trees (3 trees, 2 nodes); `perf/prefill-amx` unmerged |
| 4.7 `sec:eng-placement-planner` | 1.5 | MIXED | `E:docs/results/hbm-ddr-placement.md` §1, §4; `hybrid-memory.md` §4.3 (derived, 4 plan jobs) | F4.3 | arenas, serial and rows mechanisms, capacity arithmetic | budget semantics change per rank under SNC4 |
| 5.1 `sec:method-questions` | 1.0 | MIXED | v1 §10 salvage (`07-thesis-methodology.tex:80-115`) | T5.1 | contrasts, evidence levels | concurrency contrast (Q1); SNC4 contrast (Q3, Q4) |
| 5.2 `sec:method-platform` | 1.0 | MIXED | `E:docs/cluster.md` "Node facts"; `xengine-8b.md:13-15` pins | — | models, kernel 5.14, THP | pins (Q8); node count (§10 item 11); Q3 |
| 5.2.1 `sec:method-snc4-ranks` | 0.5 | SKEL | `S:docs/research/snc4-design.md` §4–5 (unmerged) | T5.4 | — | Q4; branch unmerged; nothing run on SNC4 |
| 5.3 `sec:method-workloads` | 1.0 | MIXED | `hybrid-memory.md` §0.1; `xengine-8b.md` §1 | — | engine workloads, metrics | baseline metric set (Q8) |
| 5.4 `sec:method-instrumentation` | 1.0 | MIXED | `hybrid-memory.md` §0.1, §7, Validation §2–3; `T:03c` counted bytes | T5.2 | Quadrant counters, placement proof, stall guards | per-domain counters and checks on SNC4 |
| 5.5 `sec:method-protocol` | 1.0 | MIXED | v1 §10 salvage (`07:313-421`); `hybrid-memory.md` §0.1 | F5.1, T5.3 | protocol and statistics | acceptance rule for S-blocks (Q12); F5.1 block set |
| 6.1 `sec:tiers-decode` | 2.5 | SKEL (Q8 open) / MIXED (Q8: xengine rows final) | `xengine-8b.md:133-134` (5892201/02/196, 4432ede); C0 (5950120) | F6.1, T6.1 | Q8-dependent | Q8; pre-stagger tree; latest vLLM (V1) |
| 6.2 `sec:tiers-prefill` | 1.0 | MIXED | `hybrid-memory.md` §1.3 (5950120), §3 (5963862) | — | engine TTFT by tier | baseline TTFT rows (Q8) |
| 6.3 `sec:tiers-sockets` | 1.5 | SKEL | `xengine-8b.md` §4; `K:` explore-q8 (exploratory) | — | — | Q8 (two data sets disagree in scale) |
| 6.4 `sec:tiers-70b` | 2.0 | MIXED | `hybrid-memory.md` §2 (5950121, 5962577) | F6.3, T6.2 | c1/c2 decode, hbm-only capacity finding | T6.2 (Q8) |
| 6.5 `sec:tiers-efficiency` | 2.0 | MIXED | `E:docs/research/hybrid-limits.md:149-150`; `concurrent-tier-bandwidth.md` §5.2, §6 | F6.2, F6.4 | power cap, GEMV ceiling | §10 item 1 (553 vs 569.1); F6.2 needs F6.1's set |
| 6.6 `sec:tiers-snc4` | 1.5 | SKEL | none (S1, S2 unmeasured; Ch.3 SNC4 unmeasured) | F6.5, T6.3 | — | S1, S2; Q3, Q4; Ch.3 branch merge |
| 7.1 `sec:hybrid-bandwidth` | 2.0 | DRAFT | `E:docs/results/concurrent-tier-bandwidth.md` §1–§6 (5916195, 5916213, 5923181, 5924010, 5924011, 5925935) | F7.1 | full prose | reference value flagged inline (§10 item 1) |
| 7.2 `sec:hybrid-serial` | 2.0 | MIXED | `hybrid-memory.md` §1 (5950120); older tree: `hbm-ddr-70b.md` (5892715, 5904620, 5904742, 5904621) | F7.2 | C0 ladder and model | author: keep older-tree points labelled or drop |
| 7.3 `sec:hybrid-fits` | 1.5 | DRAFT | `hybrid-memory.md` §1, §4.1 (5950120, 5962577); `concurrent-tiers.md` (5935827, 5936152, 5936167; tree 6b45f5c, labelled) | F7.3 | full prose | — |
| 7.4 `sec:hybrid-weight-spill` | 2.0 | MIXED (Q3 yes) / DRAFT (Q3 no) | `hybrid-memory.md` §5 (5962578, 5962626); `concurrent-tiers.md` (5935860) | F7.4 | C6/C6b result | 1S grid (M), G (M), no second-node replication |
| 7.5 `sec:hybrid-kv-spill` | 2.0 | DRAFT | `hybrid-memory.md` §4.2–4.4, §6 (5962577, 5963868, 5963869) | — | full prose | — |
| 7.6 `sec:hybrid-policy` | 1.5 | MIXED | `hybrid-memory.md` §4.3, §6, §7; `tools/hybrid_limits.py` | F7.5, T7.1 | Quadrant policy, model agreement | G; S3/S4 outcome |
| 7.7 `sec:hybrid-snc4` | 1.0 | SKEL | none (S3, S4 unmeasured) | F7.6, T7.2 | — | S3, S4; Q4; hw-bench fixes |
| 8.1 `sec:ctx-ttft` | 2.0 | MIXED | `hybrid-memory.md` §3 (5963862); `ttft-70b-diagnosis.md:15` (5935864, cold) | F8.1 | prewarmed TTFT, AMX vs AVX-512 | F8.1 phases cold/unscreened; `perf/prefill-amx`; baselines (Q8) |
| 8.2 `sec:ctx-decode-context` | 1.5 | MIXED | `hybrid-memory.md` §2, §4.2 (5950121, 5962577); 8B: `tensor-parallel.md` (b09ecc9) | F8.2 | 70B context trend (refers to F6.3) | 8B panel older tree |
| 8.3 `sec:ctx-concurrency` | 2.0 | SKEL under every Q1 answer | `E:docs/research/batched-decode-design.md` (5875687); `B:` V3 (vLLM 0.30.0, Cache) | F8.3, T8.1 | — | Q1; Flat data missing |
| 9.1–9.4 `sec:concl-*` | 4.5 | SKEL | — | — | bullets as LaTeX comments only | all of the above |

Totals (strict, recommended Gate answers Q3 = unknown → MIXED for 7.4, Q4a, Q8 open): 33 rows — DRAFT 4 (4.1, 7.1, 7.3, 7.5),
MIXED 16, SKEL 13. Prose to write now ≈ 6.5 pp (DRAFT) + ≈ 13 pp (measured parts of MIXED, estimate) ≈ 19.5 pp. At an assumed
8 minutes per page of careful review that is ≈ 2.6 h, plus ≈ 0.5 h for this plan and the 4 PLOT-NOW figures: over 3 h.
**Proposed demotions to SKEL** (≈ 5 pp): 4.4, 4.6 (await K or the SNC4 merge), 5.2, 5.3 (await Q8, Q3), 6.5 (awaits §10 item 1 and
Q8), 8.1, 8.2 (older trees, unmerged prefill work). After demotion: DRAFT 4, MIXED 9, SKEL 20; ≈ 14.5 pp ≈ 1.9 h + 0.5 h.

Sentences invalidated by merging `feat/snc4-domains` (all from `S:docs/research/snc4-design.md` §2, §4–5): "topology discovery
rejects SNC" (4.3); "one persistent team per socket, one coordinator for socket 1" (4.2); "S ∈ {1, 2}", "two-party exchange" (4.5);
"`LLAMA_HBM_BUDGET_GIB` is per socket, 56 GiB default" → per rank, 7/8 of MemTotal on a node below 60 GB (4.7); "the explicit map has
one triple per socket" (4.3); "the `hw` test tier binds node 0" (5.4). Quadrant numbers stay valid under invariant §6.1 of the design.

## 4. Figure and table register

Verdicts re-judged from recon D Table 3. PLOT-NOW needs measured data, final tree/node or no rerun planned, and a place in v2. No
CSV exists for engine jobs: PLOT-NOW means transcribing Markdown tables into committed CSV in the thesis repo — **needs the author's
approval (Q9)**. Sizes: single plot `.88\linewidth` × height; pairs `.47\linewidth` (recon B §5).

| ID | Content | Final size | Data source today | Verdict, reason | Filled by |
| --- | --- | --- | --- | --- | --- |
| F4.1 | Decode ladder | 5.0 cm | `simd-kernels.md`, `numa-placement.md:34`, `tensor-parallel.md`, `gemv-stagger.md:80-84` (4 trees, node A) | PLACEHOLDER: mixed trees; K unrun | K |
| F4.2 | Prefill ladder | 5.0 cm | `numa-tp-prefill.md`, `prefill-gap.md`, `gs64-gemm.md` (3 trees, 2 nodes) | PLACEHOLDER: mixed trees | K |
| F4.3 | Arena map, one Quadrant socket under `hybrid` | 4.5 cm | `hbm-ddr-placement.md` §1 | DRAW-NOW: diagram, valid per rank too | — |
| F4.4 | Decode step, team jobs, 2S exchange | 4.5 cm | architecture §4.3, §8 | PLACEHOLDER: exchange is redrawn if the N-rank form merges (Q4) | Q4 |
| T4.1 | Feature status | 15 × 3 | architecture §2; recon D Table 2a | WRITE-NOW (SNC4 row `\tbd`) | — |
| T4.2 | Design steps, commit, effect, bound | 16 × 5 | v1 §2 + HASH-MAP | PLACEHOLDER: effect column mixed trees; several hashes inferred/candidate | K, author |
| T5.1 | Factor table | 13 × 4 | §5 below | WRITE-NOW | — |
| T5.2 | Counter set, units, calibration | 8 × 4 | `hybrid-memory.md` Validation §2; `H:docs/06_COUNTERS.md` | WRITE-NOW (Quadrant; SNC4 per-domain rows `\tbd`) | — |
| F5.1 | Experimental dependency order | 5.0 cm | v1 §10 salvage `07:117-187` | PLACEHOLDER: block set depends on Q1, Q3, Q4 | Gate 1 |
| T5.3 | Threats and responses | 10 × 3 | salvage `07:365-421` + stall, power cap, mixed trees, clustering | WRITE-NOW | — |
| T5.4 | SNC4 rank layouts (unit, sockets, domains, ranks, cores, HBM per rank) | 5 × 6 | `S:` design §4.3, §5, Dev. 2 | PLACEHOLDER: unmerged (Q4) | Q4 |
| F6.1 | Decode by tier × engine × sockets | 5.4 cm | `xengine-8b.md:133-134`; `K:` explore-q8 (uncommitted) | PLACEHOLDER: Q8; pre-stagger | Q8, V1 |
| F6.2 | Achieved GB/s vs Ch.3 ceiling | 5.0 cm | `xengine-8b.md:214-215,228` | PLACEHOLDER: follows F6.1; §10 item 1 | Q8 |
| F6.3 | 70B 2S decode vs context, HBM-resident vs DDR | 5.0 cm | `hybrid-memory.md` §2 (5950121, 5962577), §4.2 serial-w80 (5962577) | **PLOT-NOW**: measured, develop code, one node, no rerun; synthetic ≥ 65536 marked | — |
| F6.4 | J/token by tier | 4.8 cm (pair with F6.2) | `xengine-8b.md:400-401` | PLACEHOLDER: pre-stagger; Cache missing | Q8 |
| F6.5 | Quadrant vs SNC4 decode: 8B 1S/2S, 70B 2S; HBM, DDR | 2 × 4.8 cm | none | PLACEHOLDER: no data | S1, S2 |
| T6.1 | Cross-engine 8B | 6 × 7 | `xengine-8b.md:133-134` | PLACEHOLDER: Q8, V1 | Q8 |
| T6.2 | 70B engine vs llama.cpp Q8_0 | 3 × 5 | `xengine-70b.md:44-59`; `K:` 70B set | PLACEHOLDER: two competing sets | Q8 |
| T6.3 | Quadrant vs SNC4, tiers × sockets, decode and TTFT | 8 × 5 | Quadrant: `hybrid-memory.md` §1, §2; SNC4: none | PLACEHOLDER | S1, S2 |
| F7.1 | Raw concurrent bandwidth, E1–E5 | 5.0 cm | `concurrent-tier-bandwidth.md:15-27,128-135` (PNG committed, generator removed) | **PLOT-NOW**: measured, no rerun; state 569.1 vs Ch.3 553 | — |
| F7.2 | Serial ladder vs model, 8B 1S/2S | 5.0 cm | `hybrid-memory.md` §1 (5950120); ceiling column (modelled) | **PLOT-NOW**: C0 points measured, lines labelled modelled; 70B 40/40 older-tree point left out | — |
| F7.3 | Rows vs serial vs HBM-only by case, incl. c4g | 5.4 cm | `hybrid-memory.md` §1, §4.1, §4.2, §4.4, §5 (P4 set) | **PLOT-NOW**: P4 set only; P3 cells only if labelled | — |
| F7.4 | DDR cores × fraction, 70B 1S | 4.8 cm | none (only c14, c20 at the auto fraction) | PLACEHOLDER: grid missing | E grid (Q3) |
| F7.5 | Capacity map (GiB per socket vs context) | 5.0 cm | `tools/hybrid_limits.py` `plan_layers`; `hybrid-memory.md` §4.3 | PLACEHOLDER: modelled (promotable by author: model reproduces 4 of 4 plans) | author |
| T7.1 | Measured vs modelled per cell | 14 × 5 | `hybrid-memory.md` ratio columns, §7 | WRITE-NOW (table) | — |
| F7.6 | Concurrent HBM+DDR under SNC4: raw per tile and socket, engine rows | 2 × 4.8 cm | none | PLACEHOLDER | S3 |
| T7.2 | 70B 1S weight spill, Quadrant vs SNC4 | 6 × 5 | Quadrant: `hybrid-memory.md` §5; SNC4: none | PLACEHOLDER | S4 |
| F8.1 | TTFT phases, M = 256 vs 1024 | 5.0 cm | `ttft-70b-diagnosis.md:15,96-98` (5935864, cold, no pause scan; profile tool removed) | PLACEHOLDER | rerun or author |
| F8.2 | 8B decode vs context, 1S/2S | 4.8 cm | `tensor-parallel.md` (b09ecc9); C0 4096/32768 | PLACEHOLDER: older tree; 70B panel dropped (= F6.3) | author |
| F8.3 | Throughput vs concurrency | 5.0 cm | `B:results/tables/backend_selection/curve_summary.csv` (Cache, vLLM 0.30.0) | PLACEHOLDER: Flat missing; Q1 | Q1 |
| T8.1 | E6 model table | 5 × 4 | `batched-decode-design.md` §3–5 (modelled) | PLACEHOLDER: Q1 | Q1 |

PLOT-NOW: F6.3, F7.1, F7.2, F7.3. WRITE-NOW: T4.1, T5.1, T5.2, T5.3, T7.1. DRAW-NOW: F4.3.

## 5. Factor table (v1 §3.1 updated)

| Factor | Levels | Support today (source) | Decision |
| --- | --- | --- | --- |
| Model | 8B, 70B | 1B, 8B, 70B in README (`E:README.md:69-71`); architecture adds 3B | 8B and 70B; v1 §3.1 otherwise |
| Weight precision | W8A8 gs64 (primary) | unchanged; `K:` explore-q8 used gs32 checkpoints (recon D) | v1 §3.1; gs32 only if Q8 picks the `K:` set |
| Kernels | AMX, AVX-512 | `LLAMA_KERNELS=auto\|scalar\|avx512\|amx` (`E:docs/configuration.md:57`) | prefill only |
| KV precision | FP32 + BF16 copy | BF16/INT8 K/V missing (`E:docs/roadmap.md` "BF16 K/V cache") | fixed; limitation |
| Placement | hbm-only, ddr, hybrid (serial, rows), Cache | unchanged on develop; per-rank on `S:` (§4.6) | all four (Quadrant); S-blocks per §6 |
| Sockets | 1, 2 | Quadrant: `LLAMA_SOCKETS=1\|2`. SNC4 (`S:` Dev. 2): 1S = one rank interleaved over the socket's four nodes, or `LLAMA_DOMAINS_PER_SOCKET=4` four domain ranks; 2S default = 8 domain ranks | §6 layouts `1S-r1`, `1S-d4`, `2S-d8`, `2S-s2` |
| **Clustering** | **Quadrant, SNC4 (un-pruned)** | Quadrant: all data. SNC4 Flat: per socket four DDR domains with 14 cores each and four CPU-less 16 GiB HBM domains (expected, `T3:02b` `tab:snc4-topology`; to verify, Ch.3 owns); largest local HBM allocation 64 → 16 GiB; engine support unmerged (`S:`) | S1–S4 only; no full factorial |
| TP unit (SNC4 only) | domain, socket | `LLAMA_TP_UNIT=domain\|socket` (`S:` §4.3, §5) | domain primary; socket as same-node control |
| SMT | **TODO factor** | Flat nodes SMT off; "an SMT-on node may come" (`K:docs/hardware.md:19`); unknown with SNC4 (`S:docs/cluster.md`) | no chapter content without data |
| Batch / concurrency | 1..N | single request; batched decode gate failed (5875687) | Q1 |
| Context | 4096 … 131072 | unchanged | Quadrant: v1; S-blocks: 4096 and 32768 only |
| Phase | prefill, decode | unchanged | both |
| Memory mode | Flat, Cache | Cache node not on the HBM partition ("C8 … no Cache-mode node is on this partition", `hybrid-memory.md` §8); Cache+SNC4 unknown | Flat; Cache from existing data; G open |

## 6. Experiment blocks

### 6.1 v1 blocks today (status per recon D Table 1)

| Block | Status | Evidence |
| --- | --- | --- |
| A tier 8B | I decode (pre-stagger tree 4432ede); DDR TTFT 2048 now I (cold, C0); Cache TTFT M | `xengine-8b.md` (5892201/02/196); `hybrid-memory.md` §1.3 (5950120) |
| A' FP32 | 2S DDR M; `K:` explore-fp32 on hold | `tensor-parallel.md`; `K:docs/refactor/STATUS.md:15` |
| B 70B 2S fits | decode I; clean TTFT I; gate 5962597 unrecorded | `hybrid-memory.md` §2, §3 (5950121, 5962577, 5963862) |
| C serial ladder | I | §1 (5950120) |
| D concurrent, fits | I | `concurrent-tiers.md` (5935827, 5936152, 5936167); §4.1 (5962577) |
| E weight spill 70B 1S | I incl. kvmatch; 1S grid M; one node only | §5 (5962578, 5962626); 5935860 |
| F K/V spill 70B 2S | I incl. c4g | §4.2–4.4 (5962577, 5963868, 5963869) |
| G Cache comparator | M | §8 |
| H prefill kernels | I (prewarmed 5963862; M = 256 vs 1024 only cold 5935864) | §3; `ttft-70b-diagnosis.md:15` |
| I context ladder | I (70B to 131072 synthetic; 8B 4096/32768 develop, 512–32768 older tree) | §2, §4.2; `tensor-parallel.md` |
| J concurrency | M | `batched-decode-design.md` (5875687) |
| K ablation | M; stagger not toggleable; remaining knobs `LLAMA_KERNELS`, `PLACEMENT`, `SOCKETS`, `THP`, `KV_LAYOUT`, `PREFILL_BATCH` | `E:docs/configuration.md` |
| L1 / L2 llama.cpp | I (b1b770d90); harness removed; `K:` pins b12864 | `xengine-8b.md:13-15`; `xengine-70b.md` (5910211, 5913407, 5912354) |
| V1 / V2 vLLM | I (0.34.0+cpu); latest-stock M; `K:` pins v0.34.0 | `xengine-8b.md:13-15`; 5910177 |
| V3 concurrency | I Cache (vLLM 0.30.0); Flat M | `B:results/tables/backend_selection/key_numbers.csv:16-17` |

### 6.2 New SNC4 blocks (all unmeasured)

Layouts (`S:docs/research/snc4-design.md` status, §4.3, §5, Dev. 2): `1S-r1` = `LLAMA_SOCKETS=1`, one rank, regions interleaved over
the socket's four nodes of the tier (three quarters of reads cross a tile); `1S-d4` = `LLAMA_SOCKETS=1 LLAMA_DOMAINS_PER_SOCKET=4`;
`2S-d8` = two sockets, 8 domain ranks (14 cores + one 16 GiB HBM node each); `2S-s2` = `LLAMA_TP_UNIT=socket`, the same-node
"Quadrant-style software" control. Common dependencies: engine branch merged or run from the branch after its bring-up gates
(`S:` design §8; `scripts/cresco8.sbatch` refuses `CLUSTERING=snc4`, `S:docs/cluster.md`); `hybrid-campaign.sbatch` and
`concurrent-tiers.sbatch` hard-code `explicit:0/2/0,1/3/1` and nodes 0–3 (recon C (f)); Ch.3 topology capture.

| Block | Question | Cells | Engines | Contexts, reps | Depends on | Fills |
| --- | --- | --- | --- | --- | --- | --- |
| S1 tier, fits | Does SNC4 change the HBM/DDR decode and TTFT gap for a model that fits, and what does domain locality add over socket interleave? | 8B W8A8: {hbm, ddr} × {1S-r1, 1S-d4, 2S-d8, 2S-s2}; baselines {hbm, ddr} × {1S, 2S} (the `K:` harness interleaves socket placements on SNC4, `K:docs/hardware.md:104-105`; a baseline cell at depth D is the harness's `depth` shape, prompt D + 128 generated tokens, which also gives the TTFT at D, `K:docs/workloads.md:29,40-41`) | engine, llama.cpp, vLLM (patched per Q5) | d4096, d32768, t2048; 3 + 1 profiled | branch; `K:` SNC4 run; Q8 pins | 6.6, F6.5, T6.3 |
| S2 70B 2S | Same for 70B on two sockets | {HBM-resident hybrid (packs in DDR), ddr} × {2S-d8, 2S-s2}; `hbm` refuses at 8 ranks (packs do not fit beside 8.7 GiB of weights per rank, `S:` §4.6) | engine | d4096, d32768 (real fill); 3 + 1 | branch; campaign script map | 6.6, F6.5, T6.3 |
| S3 concurrent HBM+DDR | Does the tie of v1 §5 change when each tile reads its own HBM stack and DDR controllers under the same package power cap? | raw: per tile k HBM + (14−k) DDR readers and four tiles at once vs 14/56 HBM (shares the Ch.3 run-list item 2.4); engine: 8B 2S-d8 hbm-only vs rows f {0.1, 0.2, 0.3} × two DDR-core counts per 14-core rank (fixed after the raw result) | hw-bench; engine | raw: as hw-bench; engine d4096, d32768; 3 + 1 | hw-bench fixes (`T3:docs/planning/SNC4-RUN-LIST.md` §0); branch; `concurrent-tiers.sbatch` map | 7.7, F7.6 |
| S4 70B 1S weight spill | Does the one Quadrant gain (+10.4%) survive per rank? | {serial, serial-b, rows-kvmatch at two DDR-core counts, ddr} × {1S-d4, 1S-r1}. Per rank at 1S-d4: about 18.5 GB of weights (73.9 GB / 4, derived from `hybrid-memory.md` §5) against a default budget of about 14 GiB (`S:docs/cluster.md`) → every rank spills; 1S-r1's budget is the sum of four node budgets (`S:` status) | engine | d4096 real, d32768 synthetic; 3 + 1 | branch; `hybrid-campaign.sbatch` map; `--plan-only` on the SNC4 fixture first | 7.7, T7.2 |

Pruned under SNC4, and why: contexts 65536–131072 (K/V spill needs new per-rank capacity plans; the Quadrant map is complete); Cache
+ SNC4 engine cells (node unknown, R15); FP32, gs32, 1B/3B; v1 D/P/L prompts (replaced by d4096/d32768/t2048 so that C0 job 5950120
is the Quadrant reference at the same contexts); TTFT 8192; `LLAMA_DOMAINS_PER_SOCKET=1|2` scaling ladder; flat vs two-level reduction
(a prefill protocol choice, not placement); the 1S cores × fraction grid and the c4g grid; 5 repetitions and second-node replication
(Q12). Refused by the design (do not plan): `LLAMA_TP_RESIDUAL=split` above two ranks; default `hbm` for 70B at 8 ranks; `--plan-only`
with default `hbm`; unequal domain counts across sockets; more than 16 ranks (`S:` §4.4, §4.6, §3 item 2, Dev. 2–3, 13).

Priority: S1 (validates the engine on SNC4; Ch.6.6) → S3 raw (no engine dependency; runs with Ch.3's hw-bench campaign) → S4 (the only
Quadrant gain) → S2 (completes 6.6) → S3 engine (run at most two cells if S3 raw shows no gain beyond spread).

| Block | Runs | Rate (recorded on Quadrant; derived) | Node-h (derived) |
| --- | ---: | --- | ---: |
| S1 engine | 96 | 8B ≈ 24 s/run (5950120: 240 runs, 1:37:00) | ≈ 0.65 |
| S1 baselines | 24 cells (36 with patched vLLM) | ≈ 4.7 min/cell (`K:` explore-q8: 11.3 node-h, 144 cells) | ≈ 1.9 (2.8) |
| S2 | 32 | 70B 2S ≈ 115 s/run (5950121: 64 runs, 2:02:25) | ≈ 1.0 |
| S4 | 80 | 70B 1S ≈ 81 s/run (5962626: 84 runs, 1:53:11) | ≈ 1.8 |
| S3 engine | 56 | 8B rate | ≈ 0.4 |
| S3 raw; engine bring-up | — | no recorded duration (bring-up dry-run estimate 4.9 h is unverified, recon C (e)) | unknown |
| Total known | | SNC4 load and fill times unknown | ≈ 5.8 (6.7) + unknown |

## 7. Quadrant-vs-SNC4 comparison: chapter mapping (no new chapter)

Ch.3 labels on both branches: `sec:hbm-clustering`, `tab:flat-numa-nodes`, `sec:measured-placement`. Only on `docs/ch3-quadrant-snc4`:
`sec:clustering-modes`, `fig:quadrant-vs-snc4`, `tab:snc4-topology`, `sec:snc4-measurements`, `tab:quadrant-snc4-references`,
`fig:snc4-read-scaling` (a `\phfigure`, recon B §3). If that branch is not merged first, a reference to a Ch.3-only label is written
as `\phtodo[SNC4]{ref <label>}`, never as `\secref` (no undefined references in CI).

| Where | Content | Refs to Ch.3 |
| --- | --- | --- |
| 5.1 T5.1 | Clustering row; TP-unit row | `sec:hbm-clustering` |
| 5.2.1 | Engine SNC4 model, only what `feat/snc4-domains` implements, marked unmerged: domain = CPU node + its DDR + nearest HBM; rank = domain; 1S/2S layouts; per-rank budgets (56 GiB if MemTotal ≥ 60 GB, else 7/8); 70B at 8 ranks needs `hybrid`; two-level batched reduction (default above two ranks); refusals; nothing run on hardware | `tab:flat-numa-nodes`; `fig:quadrant-vs-snc4` (phtodo) |
| 6.6 | HBM-only and DDR-only, 8B and 70B, 1S/2S, Quadrant (C0, c1/c2) vs SNC4 (S1, S2), domain vs socket unit | `sec:snc4-measurements`, `tab:quadrant-snc4-references`, `fig:snc4-read-scaling` (phtodo) |
| 7.7 | S3 and S4 placed on the map of §8 | `tab:quadrant-snc4-references` (42+14 row), `sec:measured-placement` |
| 9.3, 9.4 | Limitations: Quadrant-only cells (G, J, K, 1S grid), SMT, Cache+SNC4; future work: SNC4 K/V-spill regime | `sec:snc4-measurements` (phtodo) |

## 8. The central result (v1 §5) updated

| Evidence | v1 | Now | Source | Label |
| --- | --- | --- | --- | --- |
| Weight spill 70B 1S d4096 | +11.1% vs serial | kvmatch c14 5.483 vs serial 4.969 = +10.4% (5 of 5); c20 +2.5%; rows-auto-c20 +8.6%; +11.1% (5935860) is a different baseline | `hybrid-memory.md` §5 (5962626) | measured |
| Weight spill 70B 1S d32768 | rows −20% vs planner default | kvmatch c14 3.544 vs 3.460 = +2.4% (5 of 5); c20 −0.2%; rows-auto-c20 2.767 (−20.0%); serial-kv80 2.973 (−14.1%) | §5 (5962626, synthetic) | measured |
| Why the gain shrinks | — | K/V read after the split GEMV at the full-socket rate: 3.5% of bytes at 4096, 22% at 32768 | §5 | measured / derived |
| K/V spill, c4g | predicted +0.4% to +1.7% | 8 cells −0.6% to −2.0%, 0 of 5 above anchor; unmodelled split cost ≈ 1.5% | §4.4, §6 (5963869) | measured / derived |
| Fits | −0.8% to −3.5% | best −0.7% to −3.5% (8B); 70B 2S d32768 −0.8%, −1.2% | §0, §1.4, §4.1 | measured |
| Power cap | 348–355 W (P1) | plus 349 W in every full-socket decode run (exploratory, one node) | `K:docs/explore/Q8_THREADS.md` §8.1 | measured, exploratory |
| **SNC4** | pruned | **open cell**: does per-tile reading change the tie (S3) or the weight-spill gain (S4)? | — | — |

The map framing (fits / weight spill / K/V spill × context) still holds and is now complete on Quadrant: **win** only for weight spill,
+10.4% at 4096 falling to +2.4% at 32768 (kvmatch c14); **tie or small loss** when everything fits and when only K/V spills (no split
won in any repetition of the c4g job); **loss** for mismatched layouts (rows-auto −18.9% at 98304, −20.0% at 1S d32768). The "Hybrid
wins" narrative of v1 §5.2 is restricted to weight spill at short context; c4g can no longer turn K/V spill into a win. Open Quadrant
cells: 1S cores × fraction grid, Cache comparator (G), second-node replication of C6b. v1 §5.2 (narratives otherwise) and §5.3 (controls)
stay by reference, except the Clustering control (now S3/S4) and the c4g item (done).

## 9. Risks (v1 §6 updated; numbering kept)

| # | Risk | Status / evidence | Fallback; chapters affected |
| --- | --- | --- | --- |
| R1 | Concurrency has no engine support | unchanged; no N-process driver | Q1; 8.3, 9.1 |
| R2 | Stock vLLM never reaches Flat HBM | unchanged | Q5; 6.1, T6.1 |
| R3 | Cache node availability | "no Cache-mode node is on this partition" (`hybrid-memory.md` §8); Cache nodes now also in SNC4 reconfiguration (Ch.3 `\phtodo`) | G becomes a limitation; 7.4, 7.6, 9.3 |
| R4 | Flat nodes | under maintenance since 4 Dec 2026; count still inconsistent (§10 item 11) | role labels only; 5.2 |
| R5 | Stall artefacts | explained; prewarm and synthetic guards; cold TTFT +20% at 2048 (`hybrid-memory.md` §3) | report warm and cold; 8.1 |
| R6–R8 | Fidelity, baseline drift, noise | R7 now also llama.cpp b1b770d90 (xengine) vs b12864 (`K:`); vLLM 0.30.0 vs 0.34.0 | v1 §6 by reference |
| R9 | Mixed trees | K harder (stagger retired) | labelled older-tree numbers; Ch.4 |
| R10 | Time | P4 used 14.3 of 40 node-h; S-blocks ≈ 5.8 node-h + unknown | §6.2 priority order |
| R11 | Checkpoint purge | not re-checked | v1 |
| R12 | Engine SNC4 support not merged | `feat/snc4-domains@80dd65f`, nothing run on hardware; develop on SNC4 starts degraded (`S:` design §2) | Q4: hw-bench + baselines only; 5.2.1, 6.6, 7.7 shrink to hardware and baselines |
| R13 | No Flat+Quadrant node after maintenance | unknown (`S:docs/cluster.md` "Quadrant node for an A/B") | G, J, K, the 1S grid and the latest-vLLM rerun become impossible: Ch.4 keeps labelled mixed-tree ladders, Ch.6 keeps vLLM 0.34.0, Ch.7 loses F7.4 and the Cache comparator, Ch.8 loses Flat concurrency. Fallback text: "Quadrant results are reported as recorded; SNC4 cells are a second configuration, not a replication" |
| R14 | Scripts hard-code NUMA ids 0–3 | engine campaign scripts untouched by the branch (recon C (f)); hw-bench list in `SNC4-RUN-LIST.md` §0 ("wrong placement, no error") | fix before S2–S4 and S3 raw |
| R15 | Cache+SNC4 node | unknown | drop Cache+SNC4 cells; 9.3 |
| R16 | SMT | unknown with SNC4; engine takes one CPU per core (`S:docs/cluster.md`) | TODO factor only; record in Appendix A |
| R17 | Two cross-engine data sets | xengine (pre-stagger, harness removed) vs `K:` explore-q8 (exploratory, uncommitted, "not for the thesis text" per its README, recon D §0) | Q8; 6.1, 6.3, 6.4, 8.1 |
| R18 | No machine-readable engine results | recon C (c) | transcription to CSV with a checker (Q9) |
| R19 | Engine name collision | "TinyLlama" is also a public 1.1B model (named in the brief; no repository source) | Q2 |
| R20 | Unrecorded gates | 5962597 (prewarm), 5968583 (merge gate) | do not cite as passed |
| R21 | Inferred/candidate hashes | `HASH-MAP.md` (e.g. `757eab5`, `ffe3ed1`, `9fd93dc`, `c271cb8`) | cite doc + job id |
| R22 | Node labels | A/B not consistently mapped to hosts; P4 X/Y unmapped (recon D §0) | no cross-document "same node" claims |

## 10. Consistency list (v1 §9)

| # | Status | Planned sentence that depends on it |
| --- | --- | --- |
| 1 (553 vs 569.1) | open | 6.5, 7.1 reference line; F6.2, F7.1 |
| 2, 3, 4, 5, 7, 8, 10, 16, 20 | open, not re-checked (Ch.3 vs engine harness) | 7.1 mechanism (3, 8); 4.3 remote HBM (4); 6.3 (5) |
| 6 (mixing tiers) | closed (`T:03c:129-135`); residual: the sentence contrasts the 16 GiB 42/14 pool with the 112 GiB 56/0 value (recon B §6) — Ch.3 owner | 7.1 opening |
| 9 (package power) | open; adds 349 W (`K:`, exploratory) | 6.5 |
| 11 (one vs two Flat nodes) | open (`T:03-cresco8-cluster.tex:58-61` one; engine docs two) | 5.2; replication claims |
| 12 (Cache node on partition) | open (`hybrid-memory.md` §8 vs 5950126 on a Cache node, `hbm-ddr-70b.md:172`) | 5.2, 7.4 |
| 13 (70B weight size) | open: 70.6 GB (`T:03b`) vs 73.9 GB (`hybrid-memory.md` §5) | 6.4, 7.4 |
| 14, 15, 17, 19, 24 | open as v1 (19: appendix rows 4.01–4.19 of `hybrid-limits.md`) | 4.4 (14), 5.4 (15), 6.1 (17, 24) |
| 18 (model range) | changed: README 1B/8B/70B vs architecture 1B/3B/8B/70B | 4.1 |
| 21 | closed: cold start (`hybrid-memory.md` §3 h1) | 8.1 |
| 22, 23 | no conflict / superseded | — |
| 25 | new: 2.769/2.975 (v1, 5962578) vs 2.767/2.973 (doc, 5962626) | 7.4 |
| 26 | new: +11.1% vs +10.4% | 7.4, 9.1 |
| 27 | new: 8.31 vs 14.3 node-h | 5.5 budget sentence |
| 28 | new: C0 180 vs 240 runs | 5.5 |
| 29 | new: fits −0.8% vs −0.7% lower bound; ceiling ratios 0.87–1.02 vs 0.86–1.15 | 7.3, 7.6 |
| 30 | new: SNC4 defaults — design §5 "2 sockets × 4 domains = 8 ranks, `hbm`" vs status paragraph "`LLAMA_SOCKETS` unset is 1 … `LLAMA_PLACEMENT` unset is `file`" (`S:docs/research/snc4-design.md`); verify in code | 5.2.1 |
| 31 | new: xengine HBM and DDR rows ran on different Flat nodes (node A, node B; `xengine-8b.md:12-13`) | 6.1 "same node" contrast |

## 11. Literature (v1 §8 valid by reference; deltas only)

- Keys: all 71 v1 §8 keys are in `references.bib`; llama2.c and MoE-Infinity (arXiv 2401.14361) still need entries (recon B §8).
- `vllm2026` is the metrics design page; v1's "needs a bib entry" is obsolete; re-check the TPOT/ITL wording near `eq:tpot`
  (`T:05-inference-metrics.tex:60`) against it. `llamacpp2026` (commit `ff067f7`) vs `llamacppproject2026` duplication remains; the
  engine runs pinned llama.cpp `b1b770d90` (xengine) and `b12864` (`K:`), neither equal to the bib commit.
- Corrections still applying (v1 §8): `na2024llmcpu` is a 9468; `fang2025kvplacement` is a GPU-class simulation; `agrawal2025evaluating`
  for request metrics only.
- SNC4 positions, framed as **hardware advantage vs software locality**, at v1's levels: `ibeid2025aurora` (bib, AU FT-local; Flat+SNC4
  highest STREAM Triad on a 9470C, 840 vs 680 GB/s, as quoted in `T3:02b`) and `mccalpin2023bandwidth` (T1 SL; SNC4 raises sustained
  bandwidth) — advantage given NUMA-aware binding; `na2024llmcpu` (T4 FT; Quadrant faster than SNC for LLM inference, attributed to
  remote cache accesses with unmanaged allocation, `T3:02b`) — locality is the software's job, which the engine's domain ranks take on;
  `siegmann2024sapphire` (T1 FT; measured in SNC4) and `asiminakis2026shambles` (T1 FT*, preprint; 9468 in SNC4) — their results are
  SNC4-conditioned, so a Quadrant engine result is not directly comparable. S1's domain vs socket unit is the direct test.
- `mccalpin2023slides` is the source Ch.3 uses for SNC4 (~707 GB/s MLC, "not yet reproduced"); slide vs PDF page numbering differs
  (`T3:docs/planning/SNC4-RUN-LIST.md` §3). Ch.3 owns these numbers; Ch.6.6 cites Ch.3, not the slides.
- **Open, not settled here:** which framework Na et al. used (`DECISIONS.md` D8). No sentence names it until the paper body is checked.

## 12. Thesis-repo mechanics

- Chapter files (recon B §1): `thesis/chapters/03-engine-design.tex` (`chap:engine-design`), `04-experimental-method.tex`
  (`chap:experimental-method`), `05-tiers-and-modes.tex` (`chap:tiers-and-modes`), `06-hybrid-placement.tex` (`chap:hybrid-placement`),
  `07-prefill-context-concurrency.tex` (`chap:prefill-context-concurrency`), `08-conclusion.tex` (`chap:conclusion`); six `\input` lines
  after `T:thesis.tex:213`. Section labels as in §3.
- Sections: prefixes `03`–`07` in `sections/` are taken by Ch.2/3 files. Options: inline sections (as Ch.1) or a distinct prefix such
  as `sections/ch4-requirements.tex` (Q11).
- Placeholders: add `thesis/placeholders.tex` byte-identical to `docs/ch3-quadrant-snc4` and the same three-line `\input{placeholders}`
  block at the same place (`T3:thesis.tex:53-55`, after `todonotes`) (`DECISIONS.md` D5). Macros: `\phtodo[tag]{}`, `\tbd[block]`,
  `\interim{}`, `\phfigure{label}{height}{caption}{missing}`.
- Plot styles: `hw bench axis/hbm/ddr` live inside a `\begingroup` in `T:03c-hardware-measurements.tex:25-35`, invisible elsewhere.
  Least invasive fix: a new preamble file (e.g. `thesis/figure-styles.tex`, `\input` next to `placeholders`) defining the three styles
  with identical keys; `03c` stays untouched (its group-local definitions are then redundant, not conflicting). **Author decision (Q10).**
- Engine name: one macro (e.g. `\enginename`) in the preamble so Q2 is a one-line change.
- Data and scripts (Q9): CSV in `data/thesis/<chapter>/<figure>.csv` (header comment: repo, path, hash, job ids, label); generator and
  checker in `scripts/figures/` (the checker re-reads each CSV against its source Markdown table and the inline data of the `.tex`);
  figure files in `thesis/figures/<topic>/NAME.tex` with inline data and the 2–3-line provenance head (current convention, no TeX-time
  file reads, safe under CI's Tectonic build).

## 13. Gate 1 questions

| # | Question | Recommendation | Reason |
| --- | --- | --- | --- |
| Q1 | R1 concurrency: N independent processes per socket + baselines, baselines only, or implement E6? | Baselines only; engine single-stream; N processes only if node time remains after S1–S4. | No driver exists, the E6 gate failed (5875687), and node time after maintenance goes to S1–S4 first. |
| Q2 | Engine name in the thesis: TinyLlama.c or llama3.x.c? | TinyLlama.c, through one macro, with one sentence that it is unrelated to the TinyLlama 1.1B model. | Citations must resolve to the renamed repository; the macro keeps the choice reversible. |
| Q3 | After maintenance, will any node run Flat + Quadrant, or only SNC4? | Ask the operators now; plan for SNC4 only. | The SNC4-only case is the safe planning case (R13 fallback text exists). |
| Q4 | SNC4 for the engine: (a) wait for the SNC4 branch, or (b) hw-bench + baselines only? | (a) Wait for the branch, gated by its day-one bring-up (`S:` design §8); run hw-bench and baselines in parallel. | Without the branch the engine cannot run on an SNC4 node at all. |
| Q5 | R2: may the patched vLLM appear as a labelled diagnostic row? | Yes, labelled diagnostic. | Stock vLLM has no Flat-HBM row without it. |
| Q6 | Is the 78-page cap right? | Keep it. | The plan lands at 76 with a 1.5-page reserve. |
| Q7 | Section states: anything to promote or demote? | Demote 4.4, 4.6, 5.2, 5.3, 6.5, 8.1, 8.2 to SKEL. | Keeps the review pack under 3 h (§3). |
| Q8 | Which cross-engine data set is final? | Quadrant rows from xengine, labelled with tree and versions; SNC4 rows from a committed `K:` campaign (S1). | xengine is the only committed Quadrant set; explore-q8 is labelled exploratory by its own README. |
| Q9 | May Markdown result tables be transcribed into committed CSV in the thesis repo? | Yes, with the checker of §12. | No machine-readable engine results exist anywhere. |
| Q10 | Where do the `hw bench` plot styles live? | A preamble file with identical definitions; `03c` untouched. | No edit to a file the Ch.3 branch also changes. |
| Q11 | Section files: inline or separate with a new prefix? | Separate files with prefix `chN-`. | Parallel writers edit separate files; no prefix collision. |
| Q12 | Acceptance for S-blocks: 3 repetitions (brief) or v1's 5 + second node for any "win"? | 3 repetitions; a "win" is reported as a lead unless 5 repetitions on two nodes exist. | Keeps node time at ≈ 5.8 node-h and the v1 §5.3 standard intact. |
