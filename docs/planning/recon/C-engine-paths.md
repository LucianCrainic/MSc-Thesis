# Engine path, anchor, data and SNC4 reconnaissance (read-only)

Repository: `LucianCrainic/TinyLlama.c`, clone `origin/develop` tip `ffab59f` (2026-12-05). "Last commit" = `git log -1 origin/develop -- <path>`. Hashes are current-history hashes. "Cite as" is the form `path@<commit>` that resolves in the current repository.
Key finding for citing: **`2c91b0c`** (2026-11-29, on develop) still has the OLD doc layout and every file later deleted; the repository itself cites deleted files as `2c91b0c:<path>` (`docs/README.md@ffab59f:106`, `docs/history/timeline.md@ffab59f:7`, `docs/roadmap.md@ffab59f:6`). The plan's `E:docs/<name>.md@5e14327` can therefore be cited verbatim as `docs/<name>.md@2c91b0c`. For deleted files after the node-label pass (`6166ff7`) prefer `@5ddb243` (no host names).

## (a) Path map

### Docs
| old path (plan) | current path at `origin/develop` | last commit | notes / cite as for removed |
|---|---|---|---|
| `docs/architecture.md` | `docs/architecture.md` | `d4c7071` 2026-11-30 | same path; sections changed, see (b) |
| `docs/xengine-results.md` | `docs/results/xengine-8b.md` | `6be6533` 2026-11-29 | renamed `6568c4f` (R099); a "Plan" block and a "Validation record" were added |
| `docs/xengine-70b.md` | `docs/results/xengine-70b.md` | `205524f` 2026-11-29 | renamed `6568c4f` (R085) |
| `docs/kernels.md` | `docs/results/simd-kernels.md` | `5ddb243` 2026-11-29 | renamed in `5ddb243` (R073): split by function; part of the content went to `architecture.md` §10 |
| `docs/numa-placement.md` | `docs/results/numa-placement.md` | `9276a8e` 2026-11-29 | `6568c4f` |
| `docs/tensor-parallel.md` | `docs/results/tensor-parallel.md` | `ca56c4d` 2026-11-29 | `6568c4f` |
| `docs/gemv-stagger.md` | `docs/results/gemv-stagger.md` | `5ddb243` | `6568c4f` |
| `docs/gs32-amx.md` | `docs/results/gs32-amx.md` | `6be6533` | `6568c4f` |
| `docs/gs64-gemm.md` | `docs/results/gs64-gemm.md` | `6568c4f` | |
| `docs/prefill-gap.md` | `docs/results/prefill-gap.md` | `5ddb243` | |
| `docs/decode-attention-results.md` | `docs/results/decode-attention.md` | `6be6533` | |
| `docs/numa-tp-prefill-results.md` | `docs/results/numa-tp-prefill.md` | `6be6533` | |
| `docs/hbm-ddr-placement.md` | `docs/results/hbm-ddr-placement.md` | `ca56c4d` | |
| `docs/hbm-ddr-research.md` | `docs/results/hbm-ddr-70b.md` | `5ddb243` | renamed (R095) |
| `docs/concurrent-tiers.md` | `docs/results/concurrent-tiers.md` | `5ddb243` | |
| `docs/concurrent-tier-bandwidth.md` | `docs/results/concurrent-tier-bandwidth.md` | `5ddb243` | |
| `docs/hybrid-memory-results.md` (fhc) | `docs/results/hybrid-memory.md` | `5ddb243` | renamed `6568c4f`; **sections renumbered**, see (b) |
| `docs/hybrid-memory-results-validation.md` | folded into `docs/results/hybrid-memory.md`, "Validation record" §1-4 | `5ddb243` | file deleted by `479a41f`; last as separate file `6568c4f`; all 21 `*-validation.md` / summary-table files were folded the same way |
| `docs/plans/hybrid-limits.md` | `docs/research/hybrid-limits.md` | `ca56c4d` | `6568c4f` (R095); also carries the "reference-numbers" appendix |
| `docs/plans/E-followups/E6-batched-decode-design.md` | `docs/research/batched-decode-design.md` | `6be6533` | `6568c4f` (R099) |
| `docs/hbm-roofline.md` | `docs/research/hbm-roofline.md` | `9276a8e` | `6568c4f` |
| `docs/audit-2026-11.md` | `docs/history/audit-2026-11.md` | `6be6533` | `6568c4f` (R097); inventory commit renamed `29cc02e` -> `f41a874` |
| `docs/ttft-70b-diagnosis.md` | `docs/results/ttft-70b-diagnosis.md` | `5ddb243` | `6568c4f`; its tool/script `tools/ttft_diagnosis_summary.py`, `scripts/ttft-diagnosis.sbatch` were deleted (below) |
| `docs/phase2.md` | REMOVED in `5ddb243` (docs: split the reference docs by function...) | - | cite `docs/phase2.md@2c91b0c`; phase-2 numbers live in `docs/results/phase2-baseline.md` (from `docs/phase2-validation.md`, `6568c4f`, last `6568c4f`) |
| `docs/plans/README.md` | REMOVED in `6be6533` (timeline, decisions, roadmap added) | - | cite `docs/plans/README.md@5ddb243`; successors `docs/history/timeline.md`, `docs/history/decisions.md`, `docs/roadmap.md` |
| `docs/plans/A-numa-placement/A1-topology-discovery.md` | REMOVED in `6be6533` | - | cite `@5ddb243`; "sysfs-snc4/ ... Must be rejected" is at line 124 there. On `feat/snc4-domains` that rejection is replaced (see (e)) |
| `docs/status-2026-11-22.md` | REMOVED in `6be6533` | - | cite `@5ddb243`; repo quotes it as `2c91b0c:docs/status-2026-11-22.md` |
| `docs/campaign/hybrid-memory/LEDGER.md` (dhm) | REMOVED in `6be6533` | - | cite `@5ddb243` (labelled nodes) or `@2c91b0c` (host names present). All dhm commits are on develop (`fcc4c2b`) |
| "reference-numbers" (`docs/campaign/hybrid-memory/reference-numbers.md`) | REMOVED in `6be6533`; verbatim appendix "Appendix: values reported twice" in `docs/research/hybrid-limits.md` (rows 1.02, 2.01, 2.91, 4.14 present) | `ca56c4d` | cite the appendix (`hybrid-limits.md@ca56c4d`, row id) or `reference-numbers.md@5ddb243` |
| `docs/figures/hbm-ddr-decode.svg`, `hbm-ddr-capacity.svg` | same paths (plus `hbm-ddr-windows.svg`) | `052a04c` 2026-11-25 | unchanged |
| `docs/figures/concurrent-tier-bandwidth.png` | same path | `2018e52` 2026-11-25 | unchanged |
| `README.md` | `README.md` | `6647545` 2026-11-29 | rewritten (see (d)) |
| `docs/running.md`, `results.md`, `methodology.md`, `06_COUNTERS.md`, `BANDWIDTH_CONFIGURATION_STUDY.md`, `literature/` | not engine files (thesis `T:`/`H:` repos) | - | excluded |

### Source (all moved 2026-11-29 by `refactor/source-layout`, merge `e4cd6f7`)
| old | current | last commit |
|---|---|---|
| `src/workers.c` | `src/system/workers.c` (move `e1b7032`) | `3f6e938` 2026-12-05 |
| `src/numa.c` | `src/system/numa.c` | `92b42b0` 2026-11-29 |
| `src/tp.c` | `src/model/tp.c` (move `9f3a209`) | `bc9794a` 2026-11-30 |
| `src/gemv.c`, `src/gemm.c`, `src/attention.c` | `src/kernels/gemv.c` (`5d234f5` 2026-11-29), `src/kernels/gemm.c` (`b227bf5` 2026-12-01), `src/kernels/attention.c` (`a37fedc` 2026-11-29); move `b8ca5a2` | |
| `src/report.c` | `src/app/report.c` (move `51d4a76`) | `b227bf5` 2026-12-01 |
| `tests/stream_bench.c` | MOVED to `bench/stream_bench.c` (`c99cbf6`, 11-28), then REMOVED by `e6359cb` (refactor(bench): remove the CPU benchmark programs); repo says benchmarks "moved to a separate repository" (`docs/building-and-testing.md@ffab59f:185`, `docs/roadmap.md:27`) | cite `bench/stream_bench.c@0549cc5` (repo's own citation) |

### tools/ and scripts/
| old | current | last commit / cite as |
|---|---|---|
| `tools/hybrid_limits.py` | same (`plan_layers` at line 203) | `6be6533` 2026-11-29 |
| `tools/hybrid_campaign_summary.py` | same | `d1c55e6` 2026-11-29 |
| `tools/check_placement.py` | same | `04984fd` 2026-11-24 (develop) |
| `tools/plot_hbm_ddr.py` | same | `b896c51` 2026-11-25 |
| `tools/hbm_ddr_results.py` | same | `d1c55e6` |
| `tools/concurrent_tiers_summary.py`, `tools/campaign_tables.py` | same | `479a41f`; `e6359cb` |
| `tools/xengine_summary.py`, `tools/xengine_tables.py`, `tools/xengine_*.py` | REMOVED in `205524f` (refactor(xengine): remove the cross-engine comparison; merge `c5c73e3`, 2026-11-30) | cite `@d1c55e6` (parent of `205524f`) |
| `scripts/xengine.sbatch`, `scripts/xengine70.sbatch`, `scripts/vllm/numa-hbm.patch` | REMOVED in `205524f`; cross-engine harness is gone from the tree (`docs/building-and-testing.md:186` lists it) | cite `@d1c55e6`. The `docs/results/xengine-*.md` results documents were KEPT |
| `tools/concurrent_tier.py`, `scripts/concurrent-tier.sbatch` | REMOVED in `043643c` ("remove the finished P1 concurrent-bandwidth study") | cite `@e4cd6f7` (parent) |
| `tools/ttft_diagnosis_summary.py`, `scripts/ttft-diagnosis.sbatch` | REMOVED in `134084b` | cite `@043643c` (parent) |
| `scripts/hybrid-campaign.sbatch` (fhc) | same | `e6359cb` 2026-11-29 |
| `scripts/cresco8.sbatch` | same | `7957b6c` 2026-11-29 |
| `scripts/concurrent-tiers.sbatch` | same | `e6359cb` |
| `scripts/vllm/numa-hbm.patch` | see above | |
`docs/results/xengine-8b.md` still names `tools/xengine_summary.py` and `runs.csv`, which no longer exist on develop.

## (b) Section anchors (old file at `ff72515`/`bf14024` vs current)
Matching (same number, same topic): `xengine-8b.md` Headline, §1-§10 (a "Plan" block with its own `### 1/3/5/6` and a "Validation record" were added, so cite "§N (Q-number)" not bare §N); `concurrent-tier-bandwidth.md` §1, §3, §4, §5.2, §8, §9; `hybrid-limits.md` §3.1, §3.2 (27-Nov correction present at §3.1); `batched-decode-design.md` §3-§5, §5.3; `hbm-roofline.md` §1; `decode-attention.md` §8-§9; `gs32-amx.md` §6; `prefill-gap.md` §7; `concurrent-tiers.md` §3 (Design); `audit-2026-11.md` §6 (Test record); `ttft-70b-diagnosis.md` §1 and §6 (Answer; Hypotheses); `hbm-ddr-placement.md` §1 and §4.
**Mismatches / caveats**
1. `architecture.md`: §1-§9 same topics, but old **§10 "Cluster workflow" no longer exists**: §10 is now "Kernels" (10.1-10.4), §11 "Model formats" is new. Cluster workflow and the `cresco8.sbatch STAGE=bench` knobs (plan line 343) are in `docs/cluster.md`. §6 items 1-8 unchanged (item 3 two reductions, 6 sync/fan-out, 7 leader pin, 8 head-major KV still correct); §7 gained 7.1; §9 gates + the `LLAMA_PROFILE` row sit in §2 table row 48 (plan line 378 "architecture §9" for per-phase time: profile is a status-table row in §2, source map §3).
2. `hybrid-memory.md` (old `hybrid-memory-results.md@bf14024`): **renumbered**. Old §5 "C3 and C4" is now §4; old §5.2 (K/V spills; 65536/98304/131072) is now **§4.2**; old §5.3 planner capacity model is **§4.3**; old §5.1 -> §4.1; old §5.4 gone/merged; old "§0 Method in six lines" -> §0.1; C0, C1/C2, TTFT sections added (§1-§3), §5 is now C6/C6b. Numbers cited by the plan (5.295, 5.284, 4.981, -18.9%, -3.6%, -3.3%, 8.31 node-h) are all still present. Plan's job 5963869 is now a measured section §4.4.
3. `hybrid-memory-results-validation.md` §1 (budget: 8.31 node-h by four jobs): now "Validation record" `### 1. Jobs` of `hybrid-memory.md`; node time total is **14.3 node-h** (eleven jobs), so the "8.31 used" line in the plan is stale.
4. `hbm-ddr-placement.md`, `ttft-70b-diagnosis.md`, `gemv-stagger.md`, `concurrent-tiers.md`: validation records were appended as `### 1..7` blocks under `## Validation record`, so a bare "§N" is ambiguous; use "§N of the main text".
5. `concurrent-tier-bandwidth.md` "§6.2" and "§6.4" are numbered list items 2 and 4 of §6, not sub-sections (same in the old file).
6. `status-2026-11-22.md` §1-§5 and `plans/README.md` §1: deleted; cite `@5ddb243`.
7. `docs/history/audit-2026-11.md` §2 inventory now says `f41a874` (was `29cc02e`); hashes inside the docs were rewritten to current ones.

## (c) Raw data
No machine-readable result data in any ref (`origin/develop`, `origin/feat/snc4-domains`, `origin/master`, and `git log --all`): no `runs.csv`, no summary CSV/JSON. JSON/CSV files ever tracked: `tests/integration/baseline_logits.json` (test fixture), formerly `docs/benchmark-example.json`, `tests/baseline_logits.json`, `tools/xengine70/prompts/{short,long}.ids.json` (removed with xengine). `/results/` is in `.gitignore`.
**Results exist only as Markdown tables**: 23 files under `docs/results/` (43 files under `docs/` in total on develop). Pointers to raw artefacts are by name only: each results document's "Validation record" lists Slurm job id, tree commit, elapsed time and the result directory name (e.g. `docs/results/hybrid-memory.md@5ddb243` Validation record §1: 11 jobs, directories `p4-2026112x-...`), kept on cluster scratch; `docs/cluster.md@ffab59f:91` says checkpoints "stay in scratch" and protection against a purge is the manifest plus recipe; `docs/history/hash-map.md` says artefact names `repo-<hash>` keep OLD hashes. `docs/results/xengine-8b.md:591` refers to a `runs.csv` (264 rows) generated by tools that are gone. Tables are regenerable only with the cluster artefacts (`tools/hybrid_campaign_summary.py <results directory>`, `tools/campaign_tables.py`, `tools/concurrent_tiers_summary.py`, `tools/hbm_ddr_results.py` remain). Thesis figure data must therefore be transcribed from the Markdown tables (or the cluster directories re-read by the author).

## (d) Engine identity and tree
- Name: **TinyLlama.c** now (`README.md@6647545` line 1/14; `docs/README.md`); "The engine was called llama3.x.c until 28 November 2026" (`docs/history/timeline.md@ffab59f:8`). The local clone directory and the plan's `llama3.x.c` are the old name.
- Model range: README lists Llama 3.2 1B, 3.1 8B and 3.1 70B Instruct (FP32, Q8_0); `docs/architecture.md@d4c7071` §1 says "1B, 3B, 8B and 70B". The plan's "README 1B to 8B" (old README) is stale. 3B is claimed in architecture but not in the README table: note the inconsistency.
- Lineage: `docs/architecture.md` §1: "derived from llama2.c"; `docs/history/timeline.md:10-16`: "descends from llama2.c and its Llama 3 fork: one file, FP32 and Q8_0, OpenMP"; the pre-fork history "is not in this repository". README no longer carries a lineage sentence.
- Licence: MIT, `LICENSE@ffab59f` "Copyright (c) 2023 Andrej" (llama2.c author's notice kept).
- History: `origin/master` = one commit `e89b80a` (2026-10-31, "chore: initialize repository", EMPTY tree). First commit with content: `eb2631c` (2026-10-31, "organize inference sources and remove obsolete platform assets": adds `src/run.c` 1093 lines, `LICENSE`, `.clang-format`). First feature commit: `a9871aa` (2026-10-31, "add shared runtime infrastructure and instrumented benchmark mode"); Phase-1 merge `fd72198` (= old `c57fd23`). `origin/develop` has 583 commits; 690 across all refs.
- README headline numbers: **none any more** (no `tok/s` in `README.md` or `docs/README.md`). The old README (`README.md@ff72515`) gave FP32 30.6 and Q8 91.3 tok/s on two sockets, TTFT 1.6 s at 2048 tokens, no job ids ("1B to 8B"). The plan's "README: 51.9 / 99.1 tok/s (1S/2S), 29.8/55.9 Flat DDR" are NOT from the README: they are xengine rows (`docs/results/xengine-8b.md`, jobs 5892201/5892202/5892196; also in `docs/history/timeline.md`, `docs/research/hybrid-limits.md`). Re-attribute to `xengine-8b.md`.

## (e) SNC4 branch (`feat/snc4-domains`, worktree read-only)
- Branch head `80dd65f` (2026-12-05), equal to `origin/feat/snc4-domains`. **Not merged into develop** (`merge-base --is-ancestor` false). Merge-base `b227bf5` (2026-12-01, "merge: perf/gemm-pieces"). 95 commits beyond develop; develop has 2 commits not in the branch (`3f6e938`, `ffab59f`, the barrier-abort fix; the branch carries a cherry-pick `8816d84` plus `d71538a`). Diff vs develop: 40 files, +7096/-1129; docs 6 files, tools 3 (`capture_sysfs.py` new, `check_placement.py`), `scripts/snc4-bringup.sbatch` new (386 lines).
- Design doc: `docs/research/snc4-design.md`, added `b0f10f0` (2026-12-04, "docs(research): design of Quadrant and SNC4 support through memory domains"), last updated `97571e8` (2026-12-04, "SNC4 design status with the socket unit merged..."). 371 lines. Header: "Design, accepted"; status line: "implemented on `feat/snc4-domains`, verified off the node, not yet run on one."
IMPLEMENTED on the branch (per `snc4-design.md@97571e8` status + Deviations 1-14 + commit subjects):
1. Topology discovery: memory domains = CPU-bearing node + its DDR + nearest HBM + package; clustering classified `quadrant`/`snc2`/`snc4`; pairing by explicit map (`explicit:0/8/0,...` one triple per domain, SLIT check `dist[D_k][H_k] < dist[D_k][H_j]`) or numaperf (HBM read bandwidth above every initiator; multi-initiator ties resolved by SLIT, tie = error). Commits `a23f153` "feat(numa): discover memory domains under sub-NUMA clustering", `ccb950a` "test(numa): modelled Flat/SNC4 sysfs fixture". Unsupported machines (3 CPU-nodes per package, unequal counts, shared nodes) refused (Dev. 3).
2. Rank/domain model: TP rank = domain by default (`LLAMA_TP_UNIT=domain|socket`, `LLAMA_DOMAINS_PER_SOCKET=1|2|4`, `LLAMA_TOPOLOGY=virtual:PxDxT`); up to 16 ranks/teams (`b5546fd` "allow pools of up to 16 teams"); N-1 coordinator threads pinned to team leaders. Default on SNC4 Flat: 2 sockets x 4 domains = 8 ranks (14 cores + 16 GiB HBM each), only when two sockets are requested (Dev. 2); one socket = today's one-rank engine.
3. Placement/budget: each rank's regions bound to its own domain's HBM/DDR node; budgets per rank in all three construction paths; default 56 GiB when the HBM node MemTotal >= 60 GB (Quadrant unchanged), else 7/8 of MemTotal (about 14 of 16 GiB); `LLAMA_HBM_BUDGET_GIB` is per rank. 70B Q8 gs64 at S=8: ~8.7 GiB weights/rank fit, AMX-INT8 packs do not, so `hbm` refuses and names `LLAMA_PLACEMENT=hybrid` (packs go to the rank's DDR). Socket unit (control): regions interleaved (`MPOL_INTERLEAVE`) over the socket's allowed nodes of the tier, verified against that node set.
4. TP generalisation: N-rank exchange in four forms; fixed add order socket-major `s_k = ((p_k0+p_k1)+p_k2)+p_k3`, `residual += s_0 + s_1` (bitwise equal to today at two ranks); two-level batched reduction (reduce-scatter in socket, exchange across UPI, all-gather) default at >2 ranks with several per socket, `LLAMA_TP_BATCH_REDUCE=interleaved|barrier` for flat comparison; two-level is NOT overlapped with the GEMM (Dev. 4).
5. Refused: sequence-parallel residual (`LLAMA_TP_RESIDUAL=split`) for S>2 (early, also under `--plan-only`); layouts the model does not divide over (names the knob); shard counts above 16; unequal domain counts between sockets; AMX-INT8 prefill widths not multiples of 64 x max(ranks,2) (INFO, falls back); 3-node packages. On develop SNC4 is rejected/degraded (design §2).
6. `--plan-only` covers planned modes only (`hbm-only`, `hybrid`, strict `ddr`), not default `hbm` (design line 83); it reports `build.tp_batch_reduce` (Dev. 14) and nodes/arenas with a `rank` key; run with `LLAMA_SYSFS_ROOT=<fixture>` on sparse checkpoints of 1B/8B/70B shapes.
7. Fixtures/tests: `tests/support/sysfs_fixtures.py` (modelled SNC4 Flat tree, with/without numaperf, permuted numbering, SMT, restricted jobs), `tests/support/fixtures.py` (sparse header-only checkpoints), `tests/integration/test_numa.py`, `test_tp.py`, `test_plan.py`, `test_report.py`, `tests/unit/workers.c`, `tests/tools/test_bringup.py`; Quadrant comparison against a develop build; ThreadSanitizer on macOS (Linux: partial, plan tests skipped under tsan, `1344ba2`).
8. Tools/scripts: `tools/capture_sysfs.py`, `scripts/snc4-bringup.sbatch` (day-one capture, mode check, per-domain bandwidth via the engine itself, gates, first S=8/S=2 measurements), report fields `topology.clustering`, `topology.domains[]`, `ranks`, per-rank `hbm_budget_bytes`.
PLANNED / needs the node (design §7-§9): binding and page verification on real SNC4, pinning, every bandwidth/performance figure, real HMAT/SLIT/MemTotal, stagger and fan-out re-checks, gates of §8, whether a Quadrant node stays available for the A/B. **Nothing has been run on SNC4 hardware** (status line; STATUS.md agrees; the nodes were still being reconfigured when written).
- Status notes of the SNC4 work (kept outside the repository): Setup 2026-12-04; Checkpoint 0 answered (owner accepted all recommendations); phases 1, 2a, 2b, 2c, 3, 3b (socket unit), 4 (bring-up), 5 (docs), review fixes (`82d91eb`), `fix/snc4-plan-tsan` (`1344ba2`), `fix/snc4-exchange-abort` (`80dd65f`, 2026-12-05) all merged into the feature branch; develop untouched at `b227bf5` when written. Final run on `82d91eb`: mac full 27/27, mac sanitize 28/28, mac tsan 27/28 (a timing limit under load), linux quick 28/28, linux tsan subset 4/6 (barrier timeout under load; pre-existing exchange-fail-worker race, fixed for the abort path in `80dd65f`; test_plan cannot mmap large sparse checkpoints under tsan). "DONE... Final report sent 2026-12-05." Open items: follow-up for the pre-existing exchange abort-path tsan race on develop (develop fix is `3f6e938`/`ffab59f`); bring-up job estimates (12 h limit, dry-run estimate 4.9 h) unverified. STATUS.md also records the Quadrant-only guard (`cresco8.sbatch` refuses `CLUSTERING!=quadrant`).

## (f) Hard-coded NUMA ids in `scripts/` and `tools/` at `origin/develop`
Pattern `--membind|numactl|node 2|0-55|physcpubind|HBM_NODE|DDR_NODE|cpunodebind` plus `explicit:`: matches per file (count) and whether `feat/snc4-domains` changes the file:
- `scripts/lib/cresco8-common.sh` 8 (cpunodebind/membind from `CPU_BIND`/`MEM_BIND` at :144-145, `--membind="$node"` staging at :241, `ctest --preset hw` pinned `--cpunodebind=0 --membind=0` at :274): **changed** on branch (+115 lines; now `explicit:0/2/0,1/3/1` for quadrant and the 8-triple map for snc4 at :88-89; hw tier binds to the socket's four nodes at :345).
- `scripts/cresco8.sbatch` 1 (`EXPLICIT='explicit:0/2/0,1/3/1'`, :53; comment "S0 = cores 0-55, DDR 0, HBM 2"): **changed** (7 lines; refuses non-Quadrant).
- `scripts/hybrid-campaign.sbatch` 3 (`LLAMA_TOPOLOGY=explicit:0/2/0,1/3/1` :58; `numactl --cpunodebind=0` :106; `numactl -H` :281, :473 greps `node [0-3] free`): **not changed**.
- `scripts/concurrent-tiers.sbatch` 3 (`topology=explicit:0/2/0,1/3/1` :44; `numactl --cpunodebind=0` :80; `--cpunodebind=0 --membind=0` :173; `numactl -H` :148 counted): **not changed**.
- `scripts/hbm-ddr.sbatch` 1 and `scripts/hbm-ddr-research.sbatch` 1 (`numactl -H` only; no hard-coded node ids): **not changed**.
- `tools/check_placement.py` 1 (docstring example `--weights-node 2 --embedding-node 0 --kv-node 2`; arguments are user-supplied): **changed** (+126; per-domain node sets such as `8+9+10+11,...`).
So everything the campaign scripts pin (the Quadrant map `0/2/0,1/3/1`, nodes 0-3) is Quadrant-specific; the P4/concurrent-tier scripts are untouched by the SNC4 branch. Thesis text should say the measured results are Quadrant/Flat only.
