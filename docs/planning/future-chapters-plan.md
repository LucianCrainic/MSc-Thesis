# Plan for the chapters after Hardware Characterisation (draft, 28 November 2026)

Scope: every chapter after Chapter 3 (Hardware Characterisation) through the Conclusion. Planning document only; nothing here is
thesis text. Candidate research questions and contributions are in Appendix A and are for the author only.

## How to read the sources

| Short form | Meaning |
| --- | --- |
| `E:<path>@<hash>` | engine repository `LucianCrainic/llama3.x.c`, file at that commit. Unless stated, `@5e14327` is the tip of `develop` (27 Nov). |
| `E:<path>@48459ce (fhc)` | branch `feature/hybrid-campaign` (P4 campaign, not merged) |
| `E:LEDGER@cb02da3 (dhm)` | `docs/campaign/hybrid-memory/LEDGER.md` on branch `docs/hybrid-memory-campaign` (newest ledger, 6 commits beyond develop) |
| `H:<path>@3865c21` | `struggling-student/hw-bench`, branch `feature/bandwidth-configuration-study` (the revision Ch.3 cites at `03c-hardware-measurements.tex:1`) |
| `B:<path>@8564696` | `llm-backend-analysis`, branch `main` (vLLM 0.30.0 vs llama.cpp, Cache mode) |
| `K:<path>@111b7e0` | `benchmark`, branch `refactor/three-engine-hbm-benchmark`. **Working tree is dirty**: modified `README.md`, `.gitignore`; untracked `docs/results.md`, `docs/running.md`, `scripts/`. Only committed state is cited. It contains no result data (`results/.gitkeep` only). |
| `T:<file>:<line>` | thesis file under `thesis/thesis/` |
| job NNNNNNN | Slurm job id as given by the cited document |

Every number below carries one of these sources. "to be measured" means no source exists. "modelled" means a prediction of
`E:tools/hybrid_limits.py` or of a document's model, never a measurement.

---

## 0. Executive summary

**Proposed chapters (body pages; Ch.1-3 ≈ 26-28 pages, target ≈ 75):**

| Ch. | Title (working) | Pages |
| --- | --- | ---: |
| 4 | Design of a Memory-Placement-Aware CPU Inference Engine | 10 |
| 5 | Experimental Method and Measurement Protocol | 5 |
| 6 | Memory Tiers and Modes When the Model Fits in HBM | 9 |
| 7 | Hybrid HBM+DDR Placement and Concurrent Tier Reads under Capacity Pressure | 11 |
| 8 | Prefill, Context Length and Concurrency | 6 |
| 9 | Conclusion and Future Work | 4 |
| | **Total** | **45** |

The llama.cpp and vLLM baselines are not a chapter; they appear as rows in Ch.6 and Ch.8 (decision of 20 Nov).

**What the repositories already establish (the evidence base is large; the gaps are specific):**
- The engine (`E:README.md@5e14327`) decodes 8B W8A8 at 51.9 tok/s (1S) and 99.1 tok/s (2S) on Flat HBM, 29.8/55.9 on Flat DDR,
  46.3/79.2 in Cache mode, ahead of llama.cpp and patched vLLM in decode (`E:docs/xengine-results.md`, jobs 5892201/5892202/5892196).
- Hybrid placement: **no measured configuration reads HBM+DDR faster than HBM-only when the data fit in HBM** (raw reads: best split
  562.4 vs 569.1 GB/s per socket; engine row split -0.8% to -3.5% end to end), and the one measured gain is the **70B one-socket weight
  spill, +11.1% over the serial layer hybrid** (job 5935860). Section 5 gives the details and the three outcome narratives.

**Single most important open risk:** the umbrella question names *concurrency*, but the primary instrument is a single-request
engine. Multi-request batched decode was designed and modelled but not implemented; its gate failed on latency
(`E:docs/plans/E-followups/E6-batched-decode-design.md@5e14327`, job 5875687). Unless the author decides now how concurrency is
answered (independent processes, baselines only, or implementing E6), Ch.8 and part of the umbrella question have no engine data.
Second-order risk: stock vLLM never reaches HBM in Flat mode (`E:docs/xengine-results.md@5e14327`, Headline), so the settled
"stock vLLM" baseline is a DDR baseline in Flat mode.

---

## 1. Chapter plans

### Chapter 4. Design of a Memory-Placement-Aware CPU Inference Engine (10 pp)

**Purpose.** Present `llama3.x.c` as the instrument: a dependency-free C11 engine (derived from Karpathy's llama2.c via a 2024
Llama 3 port) that owns and verifies the placement of every large allocation, and trace how each design step moved single-stream
decode from compute-bound towards the memory-bandwidth bound measured in Ch.3. Uses from Ch.2: weights vs activations vs KV state
(`sections/00a`, `00c`), engines (`00b`), GEMV vs GEMM and arithmetic intensity / Roofline (`04-performance-background`), metrics
(`05-inference-metrics`). Uses from Ch.3: the per-socket HBM and DDR read ceilings and core scaling
(`T:chapters/sections/03c-hardware-measurements.tex:36-43`, `fig:flat-read-scaling`, `tab:flat-memory-references`; source
`H:data/processed/thesis/principal_memory.csv@3865c21`), the remote-HBM collapse (`03c:101-103`, 46.5 GB/s), the two-socket
local aggregate (`tab:flat-node-placement`), the AMX tile peaks and projection Rooflines (`03c:192-230`,
`fig:measured-projection-rooflines`; `H:data/processed/thesis/principal_gemm.csv@3865c21`), and the power-limited operating point
(`03c:54-59`).

Sections:

**4.1 Requirements and design principles (1 p)**
- Single-stream Llama 3.x (1B-70B), FP32 and Q8_0 checkpoints, two executables `run`/`runq` (`E:docs/architecture.md@5e14327` §1).
- Requirement derived from Ch.3: decode reads every weight once per token, so tokens/s ≤ bandwidth / bytes per token (`eq:token-bound`, `T:03b-platform-llm.tex:145`).
- Placement must be a first-class, verified engine decision rather than an external `numactl` wrapper (motivation: `E:docs/plans/README.md@5e14327` §1, 112-thread runs slower than 56).
- Correctness gates per change class (bitwise / tolerance / statistical) (`E:docs/architecture.md` §9).
- Lineage: llama2.c (verified: repository page) → 2024 Llama 3 C port → author's work from `c57fd23` (31 Oct 2026).

**4.2 Execution model: worker teams and synchronisation (1.5 pp)**
- Persistent pinned teams, one per socket, fan-out dispatch, per-member join flags (`E:src/workers.c`, architecture §8).
- Fused QKV and W1/W3+SwiGLU jobs; about 160 team jobs per 8B token (architecture §6 item 6).
- Two-socket exchange with per-row flags; leader pinning bug and fix (`a0669a2`).
- Measured effects: teams vs OpenMP decode +4% to +11% (F2, cited by architecture §2), audit A/B 5-8% (`E:docs/audit-2026-11.md` §6); 8B Q8 2S 87.3 → 95.5 tok/s from fused reduction + fan-out (architecture §6 item 6, `E:docs/tensor-parallel.md`).

**4.3 Memory ownership: bound regions, first touch, verification (1.5 pp)**
- `mmap` + `mbind` before first touch; team-local first write; `move_pages` verification; strict mode fails on any misplaced page (`E:src/numa.c`, architecture §5).
- A6 result: engine-owned HBM equals staged HBM (8B W8A8 50.76 vs 50.91 tok/s; FP32 15.69 vs 16.07), DDR 29.69, remote HBM 12.84 (`E:docs/numa-placement.md@5e14327`, job 5713411) — links to Ch.3 remote-HBM collapse.
- THP: the node runs THP `[always]`; owned regions get 2 MiB pages anyway (`E:docs/gemv-stagger.md` §1).
- Topology discovery rejects SNC layouts (`E:docs/plans/A-numa-placement/A1-topology-discovery.md@5e14327`, "sysfs-snc4 ... Must be rejected").

**4.4 Decode kernels: AVX-512 GEMV, VNNI W8A8, attention and KV layout (2 pp)**
- Contiguous row ranges, four-row FMA chains, software prefetch distance (`E:docs/kernels.md`).
- W8A8 Q8_0 VNNI GEMV at gs64 and gs32 (`E:docs/gs32-amx.md` §6).
- Head-major K/V cache default (`3cd89f9`); split-K decode attention; group attention opt-in (`E:docs/decode-attention-results.md`).
- 2 MiB stripe aliasing and the GEMV stagger (`LLAMA_GEMV_STAGGER`, default since `bd18928`).
- KV storage is FP32 plus a BF16 copy for AMX attention — state explicitly because Ch.3 sizes KV in BF16 (`T:03b-platform-llm.tex:126-130`).

**4.5 Tensor parallelism across sockets (1 p)**
- Row shards Wq/Wk/Wv/W1/W3, column shards Wo/W2, vocabulary-split classifier, socket-local KV (architecture §5).
- Two reductions per layer, 32 KiB per layer and token for 8B (architecture §6 item 3).
- Result: 8B W8A8 91.25 vs 49.52 tok/s (1.84x), FP32 30.63 vs 16.42 (1.87x); the 112-thread non-TP control 24.67 (`E:docs/tensor-parallel.md`, jobs 5839003/5839004). Tie to Ch.3 two-socket local aggregate.

**4.6 Prefill: batched GEMM and AMX (1.5 pp)**
- Precision ladder: AVX-512 FP32 GEMM, AMX-BF16 (opt-in), VNNI Q8, AMX-INT8 (architecture §7); packed copies placed by `LLAMA_HYBRID_PACKED`.
- Tiled flash-style attention, AMX-BF16 attention with persistent BF16 K/V copy (`E:docs/prefill-gap.md`).
- Prefill-gap fixes and M = 1024 microbatches (status §2.2).
- Moves prefill from bandwidth-bound per-token to compute-bound; distance to AMX peak (Ch.3 225.92 TOP/s INT8, `03c:192-194`).

**4.7 The placement planner and the hybrid mechanism (1.5 pp)**
- `LLAMA_PLACEMENT=hbm-only|ddr|hybrid`: arenas per (socket, role, tier), budgets `LLAMA_HBM_BUDGET_GIB` (56 GiB default) and `LLAMA_DDR_BUDGET_GIB`, `--plan-only`, `check_placement.py --planned` (`E:docs/hbm-ddr-placement.md@5e14327`, merged `117cd0d`).
- Serial layer hybrid: `LLAMA_HYBRID_WEIGHTS_HBM_LAYERS`, `LLAMA_HYBRID_KV_HBM_LAYERS`, BF16 K/V copy in the layer's tier.
- Concurrent row split: `LLAMA_HYBRID_SPLIT=rows`, `LLAMA_HYBRID_DDR_FRACTION`, `LLAMA_HYBRID_DDR_CORES`; bitwise-invariant by construction (`E:docs/concurrent-tiers.md@5e14327` §3; merged `5c86d9d`).
- Capacity arithmetic: a K/V layer in HBM costs three arenas (K, V, BF16 copy); 70B 2S HBM-resident edge 46k positions (`E:LEDGER@cb02da3 (dhm)`, "kvfit miss explained").
- Instrumentation hooks: `--json` report, `LLAMA_PROFILE`, synthetic KV build, `LLAMA_BENCH_PREWARM_SECONDS` (`e73408d`).

**Figures and tables (Ch.4)**

| ID | Content | Axes / configurations | Source data / script | Status |
| --- | --- | --- | --- | --- |
| F4.1 | Decode ladder | x: design step (scalar → AVX-512 → teams → owned HBM → 2S TP → stagger); y: 8B tok/s and achieved GB/s as % of Ch.3 HBM read | tables in `E:docs/kernels.md` (job 5621182), `numa-placement.md` (5713411), `tensor-parallel.md` (5839003/4), `gemv-stagger.md` (5934862-64) | data exist on **different trees and nodes**; plotting script missing; one-tree ablation rerun recommended (§2) |
| F4.2 | Prefill ladder | x: rung (per token, AVX-512 GEMM, AMX-BF16, AMX-INT8, + prefill-gap, gs64); y: TTFT 2048 tokens, 1S and 2S | `E:docs/numa-tp-prefill-results.md` (5845031/2), `prefill-gap.md` (5892439), `gs64-gemm.md` (5910223); tables by `E:tools/campaign_tables.py` | data exist; plot script missing |
| F4.3 | Arena map of one socket under `hybrid` | diagram | `E:docs/hbm-ddr-placement.md` §1 | missing (TikZ to draw) |
| F4.4 | Decode step timeline and team jobs, 2S exchange | diagram | architecture §4.3, §8 | missing |
| T4.1 | Feature status (default / opt-in / removed) | — | `E:docs/architecture.md` §2 | exists as source table |
| T4.2 | Design steps with commit, effect, bound reached | §2 of this plan | — | to be built from §2 |

Page budget: 4.1 1.0, 4.2 1.5, 4.3 1.5, 4.4 2.0, 4.5 1.0, 4.6 1.5, 4.7 1.5 = 10.

### Chapter 5. Experimental Method and Measurement Protocol (5 pp)

**Purpose.** Define what is measured, where, and how a result is accepted, so that Ch.6-8 only report. Uses Ch.2 metrics
(`05-inference-metrics`: TTFT, TPOT, throughput) and counters; uses Ch.3 node manifest (`T:03-cresco8-cluster.tex:82-201`),
memory-mode definitions (`T:02b-memory-subsystem.tex:56-280`) and the counter conventions of hw-bench
(`H:docs/06_COUNTERS.md@3865c21`). Salvages most of `07-thesis-methodology.tex` (§10).

**5.1 Questions, contrasts and evidence levels (1 p)**
- Primary contrast: verified local HBM vs local DDR on the same Flat node, same binary (salvage `07:92-99`).
- Flat-vs-Cache is a comparison of management modes on different nodes (salvage `07:97-99`); anchor ratio between nodes 1.004 (`E:docs/xengine-results.md` §8).
- Evidence levels (salvage `07:80-90`).
- Engine-neutral framing: engine = instrument; llama.cpp and vLLM = baselines.

**5.2 Platform, nodes and software pins (1 p)**
- Nodes: Flat `hbm13`, `hbm14` (Quadrant); Cache nodes of `cresco8_hbm` / debug `hbm15` (`E:LEDGER@cb02da3` P0 findings). **Flag:** Ch.3 says one Flat node (§9 item 11).
- Limits: 24 h per job, 5 nodes per user, debug 1 h / 2 nodes (`E:LEDGER` "Compute limits").
- Pins: engine commit per campaign; llama.cpp `b1b770d90` (xengine); vLLM image `0.34.0+cpu` (xengine) — the "latest stock vLLM CPU release" must be re-pinned at run time (version to be determined; not in any repo).
- Models: Llama 3.1 8B Instruct and 70B Instruct (NousResearch mirror rev `d50656ee`); checkpoints and sha256 manifest (`E:LEDGER` "Manifest (D1)").
- Kernel 5.14 (RHEL 9.4), no weighted interleave; THP `always`.

**5.3 Workloads and metrics (1 p)**
- Prompts: D (86 prompt + 128 generated), P (2048), L (8192) for 8B; 547/2113-token fixtures for 70B; prime-number prompt + `--warm-context` ladder for decode-at-depth (`E:scripts/hybrid-campaign.sbatch@48459ce`).
- Metrics: TTFT (engine definition), decode tok/s, TPOT native and uniform (`E:docs/xengine-results.md` §1), bytes per token from CAS counters, achieved GB/s vs Ch.3 ceiling, J/token (RAPL package+DRAM).
- Synthetic K/V for depths ≥ 65536 with the 30 s primer guard; acceptance by slowest-step guard.

**5.4 Instrumentation and acceptance (1 p)**
- `perf stat -a --per-socket -I 100`: HBM CAS × 32 B (calibrated, `fix/hbm-cas-32b`), DDR CAS × 64 B, UPI flits, RAPL, cycles/ref-cycles; cut to phase windows by `E:tools/hbm_ddr_results.py`.
- Placement proof: `tools/check_placement.py --planned`; token-trace equality per group; logits gates.
- The node-wide kernel-mode stall (6.5-14 s, 3.4-10.3 s after first forward; `E:LEDGER` "P4 C0 verified" correction) and its two guards (`LLAMA_SYNTHETIC_KV_MIN_SECONDS`, `LLAMA_BENCH_PREWARM_SECONDS`); pause scan in `E:tools/hybrid_campaign_summary.py@48459ce`.
- Cache-mode limitation: no privileged counters or RAPL on the Cache node (`E:docs/xengine-results.md` §6; reference-numbers 2.101).

**5.5 Run protocol and statistics (1 p)**
- Exclusive node, interleaved repetitions (repetition r starts at cell r mod n), 3 or 5 reps, one profiled run per cell (salvage `07:315-349`).
- Median [min-max]; paired A/B within one job; one-sided permutation test where used (`E:docs/concurrent-tier-bandwidth.md` §1); unit of replication is a run, not a token.
- Limits-model ceilings (`E:docs/plans/hybrid-limits.md`) as the reference every cell is compared with; stop rule (30%).
- Threats to validity table (salvage `07:367-421`).

| ID | Figure/table | Source | Status |
| --- | --- | --- | --- |
| T5.1 | Factor table with pruned levels | §3 of this plan | to write |
| T5.2 | Counter set, units, calibration | `E:docs/xengine-results.md` §3; `H:docs/06_COUNTERS.md` | exists as source text |
| F5.1 | Experimental dependency order | salvage `07:123-154`, redraw | exists in old draft |
| T5.3 | Threats and responses | salvage `07:372-421` | exists in old draft |

Page budget: 5.1 1, 5.2 1, 5.3 1, 5.4 1, 5.5 1 = 5.

### Chapter 6. Memory Tiers and Modes When the Model Fits in HBM (9 pp)

**Purpose.** Quantify the tier effect (Flat HBM vs Flat DDR vs Cache) on prefill and decode for models that fit, for one and two
sockets, with the two baselines, and express every decode rate as a fraction of the Ch.3 bandwidth ceiling. Uses Ch.2 decode
bandwidth bound and prefill compute bound; Ch.3 `tab:flat-memory-references`, `fig:flat-read-scaling`, `fig:cache-working-set`
(Cache residency vs working set), `tab:flat-node-placement` (two-socket local first touch 1,159 GB/s vs interleaved 254).

**6.1 Decode: HBM vs DDR vs Cache, 8B (2.5 pp)**
- 8B W8A8 decode table: engine 51.9/29.8/46.3 (1S), 99.1/55.9/79.2 (2S); llama.cpp, vLLM rows (`E:docs/xengine-results.md` Headline, jobs 5892201/5892202/5892196).
- HBM/DDR decode ratio 1.74 (engine 1S) vs Ch.3 read ratio about 2.1 (`03c:38-39`) — explain the gap (GEMV efficiency 72-80% of stream, power cap).
- Achieved bandwidth: engine 400 GB/s 1S HBM (73% of roofline), 232 GB/s DDR (89%) (xengine §2 table; reference-numbers 2.91).
- Cache mode keeps 75% (1S) / 54% (2S) of the HBM gain (xengine §7); relate to Ch.3 Cache curve at 8 GiB.
- Energy per token 10.96 (HBM) vs 21.03 J (DDR) 1S (xengine §6).

**6.2 Prefill: tier hardly matters (1 p)**
- HBM/DDR prefill 1.00-1.20x for all engines (status §1).
- Engine current TTFT P 1S 1.170 s, 2S 0.690 s (`E:docs/gs64-gemm.md`, job 5910223); vLLM 0.618/0.369 s at lower logit fidelity (rms 0.395 modelled vs gate 0.2; `E:docs/prefill-gap.md` §7).
- Link to Ch.3 Roofline: INT8 M=256 crosses the HBM ridge (`03c:224-226`).

**6.3 Socket scaling and NUMA (1.5 pp)**
- Engine TP 1.91x (HBM) 2S/1S, 0.015 GB UPI per token; llama.cpp 0.59x on HBM, 4.44 GB/token across UPI (xengine §4).
- Tie to Ch.3: remote HBM 46.5 GB/s and interleaved 254 GB/s.
- vLLM stock never reaches HBM in Flat (xengine Headline; patch `E:scripts/vllm/numa-hbm.patch`).

**6.4 70B on two sockets (fits: weights + K/V in HBM, packed copy in DDR) (2 pp)**
- 70B gs64 2S hybrid 80/80 decode 11.583 tok/s, DDR 6.216 (jobs 5935580, 5929407; `E:docs/xengine-70b.md`).
- Decode vs context: c1 hyb80 d4096 10.51, d32768 7.20; c2 ddr d4096 5.89, d32768 4.65 (`E:LEDGER` "P4 C1/C2/C7 verified", job 5950121).
- `hbm-only` no longer fits because of the AMX packed copy (83.0 GB gs32 / 78.6 GB gs64 per socket vs 60.13 GB budget; xengine-70b.md) — a capacity finding in its own right.
- Engine vs llama.cpp on 70B Q8_0: decode 10.97 vs 2.70 tok/s (547 tokens, HBM) (xengine-70b.md).

**6.5 Efficiency against the Ch.3 bound (2 pp)**
- Calibrated efficiency: 70B 2S 431.2 GB/s per socket = 0.758 of 569.1; 8B 1S 0.721 (`E:docs/plans/hybrid-limits.md` §3.2).
- GEMV ceiling: all-HBM engine GEMV 447-459 GB/s at 4 KiB pages (`E:docs/concurrent-tier-bandwidth.md` §5.2).
- Power cap: active socket 348-355 W in every window; core clock 1.4-1.7 GHz under HBM traffic (same doc §6) — consistent with Ch.3 `03c:54-59`.
- Which reference to use (553 counted in Ch.3 vs 569.1 engine harness) is a flagged inconsistency (§9 item 1).

| ID | Content | Axes / configs | Source | Status |
| --- | --- | --- | --- | --- |
| F6.1 | Decode tok/s by tier × engine × sockets | grouped bars; Flat HBM/DDR/Cache; 1S/2S; engine, llama.cpp, vLLM | `runs.csv` of jobs 5892201/02/196 → `E:tools/xengine_summary.py`, `E:tools/xengine_tables.py` | measured on tree `a3402b6` (decode current, TTFT stale per reference-numbers 2.01-2.06); figure script missing; rerun needed for latest stock vLLM |
| F6.2 | Achieved GB/s vs Ch.3 ceiling | x: configuration; y: counter GB/s per socket; horizontal lines 553/261 (Ch.3) and 569.1/262.5 (engine harness) | xengine §2 table | data exist; script missing |
| F6.3 | 70B 2S decode vs context, HBM-resident vs DDR | x: context 4096-131072 (log); y: tok/s; lines hyb80, ddr, model ceilings | jobs 5950121, 5962577; `E:tools/hybrid_campaign_summary.py@48459ce`, `E:tools/hybrid_limits.py` | measured to 32768 real, 65536-131072 synthetic (ddr); plot script missing |
| F6.4 | J/token by tier | bars | xengine §6 | data exist (Flat only); Cache missing |
| T6.1 | Cross-engine table 8B | — | xengine Headline | exists |
| T6.2 | 70B engine vs llama.cpp Q8_0 | — | `E:docs/xengine-70b.md` | exists (vLLM not in Q8 table: no equivalent format) |

Page budget: 6.1 2.5, 6.2 1, 6.3 1.5, 6.4 2, 6.5 2 = 9.

### Chapter 7. Hybrid HBM+DDR Placement and Concurrent Tier Reads under Capacity Pressure (11 pp)

**Purpose.** Answer the central placement question: when the working set exceeds HBM, how should weights and K/V be split, and
does reading both tiers concurrently beat reading them in turn or beat HBM-only? Uses Ch.2 serial/parallel bound (`min_i B_i/f_i`
vs `1/Σ f_i/B_i`, as in `T:03c:113-120`) and KV growth; Ch.3 `sec:measured-placement` and `tab:flat-node-placement` (mixed core
splits: 42/14 1,187 GB/s; 28/28 at 256 GiB 1,015 GB/s with a 817 GB/s shard bound; `H:data/processed/bandwidth_search/ranking.csv@3865c21`).

**7.1 The bandwidth question in isolation (2 pp)**
- E1 split teams, E2 shared cores, E3 page interleave, E4 two sockets, E5 engine GEMV (`E:docs/concurrent-tier-bandwidth.md@5e14327`, jobs 5916195, 5916213, 5923181, 5924010, 5924011, 5925935).
- Reference HBM-only 569.1 [554.2-571.2]; best split 562.4; interleave +1-3%; GEMV row split +1.4-3.9% (upper bound 0.3-0.5 tok/s).
- Mechanism: power cap, clocks, data-content effect, DDR saturation at 28 cores, loaded DDR latency 366 ns (§6 of that doc).
- Side finding: 2 MiB stripe aliasing (8-10% GEMV loss) → engine stagger.
- Reconcile with Ch.3's 42/14 figure (§9 item 6).

**7.2 Serial layer hybrid: the byte-fraction model holds (2 pp)**
- 70B 40/40 hybrid 8.14-8.18 tok/s between HBM 10.90 and DDR 6.23; serial model 7.96-7.99 (residual 2.2-2.4%) (`E:docs/hbm-ddr-research.md`, jobs 5892715, 5904620; older tree).
- HBM and DDR controller activity anti-correlated at 10 ms (r = -0.986, job 5904742): tiers are read in turn.
- 8B C0 serial ladder (n = 32/24/16/8/0 layers): serial cells 0.95-1.09 (1S) and 0.87-1.01 (2S) of calibrated ceiling (job 5950120; `E:LEDGER`).
- Weight spill vs K/V spill marginal cost: weight-first beats KV-heavy by 12.0% at 8192 positions (job 5904621).

**7.3 Concurrent row split when everything fits (1.5 pp)**
- 8B 1S: hbm-only 44.05, best rows -1.1% (job 5935827); 8B 2S -1.2% (5936152); 70B 2S 4096 -2.3% (5936167); 70B 2S 32768 -0.8/-1.2% (5962577).
- Mismatched fraction/cores lose up to 34% (`E:LEDGER` P3).
- Explanation: DDR cores remove more HBM bandwidth than they add (E1 36+20 521 vs 569).

**7.4 Weight spill: 70B on one socket (2 pp)**
- 70B 1S, 4096: rows-auto f 0.254, 20 DDR cores 5.370 vs serial (59/80 layers) 4.834 = **+11.1%**; DDR 3.173; model predicted serial 4.67, concurrent 5.52 (job 5935860).
- 70B 1S, 32768: planner default (w64 kv0) 3.433 beats rows-auto-c20 (w80 kv80) 2.769 (-20%) and serial-kv80 2.975 (job 5962578) — K/V in DDR is the better spill.
- Pending: `rows-kvmatch` at 1S (queued per `E:LEDGER`), DDR-core × fraction grid at 1S (missing).
- Cache-mode comparator for the same 70B 1S case (missing, decisive; §5).

**7.5 K/V spill: 70B on two sockets at long context (2 pp)**
- 65536: serial-w80 5.295 vs rows-auto-c20 5.284 (-0.2%), serial-kv80 4.981 (-5.9%); 98304: rows-auto -18.9%, kvmatch -3.6%; 131072 kvmatch -3.3% (job 5962577; `E:docs/hybrid-memory-results.md@48459ce` §5.2).
- Planner capacity: 56/37/28 K/V layers in HBM at 65536/98304/131072 (same §5.3).
- c4g grid predictions +0.4% to +1.7% (kvfit) and -0.4/-0.5% (kvmatch) — job 5963869 running/pending (`E:LEDGER@cb02da3`).
- Older-tree deep-context table (73,728-130,944 positions, weight-first vs KV-heavy, split vs grouped attention; reference-numbers 1.84-1.99).

**7.6 A placement policy (1.5 pp)**
- Rule from data: weights first, then K/V by layer, spill K/V to DDR before weights; row split only for weight spill.
- Limits model as the decision tool: `t_serial`, `t_concurrent_split` (`E:docs/plans/hybrid-limits.md@48459ce` §3.1 incl. 27-Nov correction).
- Model vs measurement agreement 0.87-1.02 (C3/C4 stop rule).
- What Cache mode would do with the same working sets (Ch.3 `fig:cache-working-set`: 45% hits at 64 GiB) — measurement missing.

| ID | Content | Axes / configs | Source | Status |
| --- | --- | --- | --- | --- |
| F7.1 | Raw concurrent bandwidth | x: DDR cores (E1) or DDR byte share (E2/E3); y: GB/s; HBM-only reference line; E5 inset | `E:docs/figures/concurrent-tier-bandwidth.png` by `E:tools/concurrent_tier.py` | exists (needs restyling for thesis) |
| F7.2 | Serial ladder vs model | x: HBM layer fraction; y: tok/s; points 8B 1S/2S (C0), 70B 40/40; lines serial and concurrent ceilings | job 5950120 via `E:tools/hybrid_campaign_summary.py@48459ce`; older `E:docs/figures/hbm-ddr-decode.svg` by `E:tools/plot_hbm_ddr.py` | data exist; thesis plot script missing |
| F7.3 | Rows vs serial vs HBM-only by case | bars: fits 8B 1S/2S, 70B 2S 4096/32768; spill 70B 1S 4096/32768; K/V spill 2S 65536/98304/131072 | jobs 5935827, 5936152, 5936167, 5935860, 5962577, 5962578 | data exist; script missing |
| F7.4 | DDR cores × fraction heatmap | x: DDR cores (8, 14, 16, 20); y: fraction; colour: % vs serial | 2S: job 5963869 (pending); 1S: missing | in progress / missing |
| F7.5 | Capacity map | x: context; y: GiB per socket; stacked weights, K, V, BF16 copy, packed; budget line | `E:tools/hybrid_limits.py` `plan_layers` @96a20ed (fhc); older `E:docs/figures/hbm-ddr-capacity.svg` | model exists; figure missing |
| T7.1 | Measured vs modelled ceilings per cell | — | `E:docs/hybrid-memory-results.md@48459ce` §5 | exists (draft) |

Page budget: 7.1 2, 7.2 2, 7.3 1.5, 7.4 2, 7.5 2, 7.6 1.5 = 11.

### Chapter 8. Prefill, Context Length and Concurrency (6 pp)

**Purpose.** Cover the two remaining axes of the umbrella question: context length (KV traffic overtaking weights) and
concurrency, plus TTFT where the tier barely matters. Uses Ch.2 KV growth and batching (Orca/PagedAttention background), Ch.3
projection Rooflines (M = 1 → 4096; HBM benefit shrinks with reuse, `03c:216-222`) and Little's-law concurrency (`T:03b:197-215`).

**8.1 TTFT and the AMX gap (2 pp)**
- 70B TTFT 12-16x the AMX ceiling; 89% GEMM at 9.1% of AMX peak (M=256); M=1024 cuts TTFT 29% (2113 tokens: 7.915 → 5.603 s); packed copy re-read 2.4x from DDR (`E:docs/ttft-70b-diagnosis.md@5e14327`, job 5935864).
- AMX vs AVX-512 prefill (c7: amx t2048 7.038 vs avx512; `E:LEDGER` C1/C2/C7; prewarm check 5962596 avx512 37.5 s vs amx 5.15-5.28 s).
- Warm vs cold TTFT (stall), harness discrepancy 5.2 vs 6.4-7.1 s (open, §9 item 21).

**8.2 Decode vs context length (2 pp)**
- 8B: 1S HBM decode D 51.9 → L 37.2 (0.72); vLLM 0.87 (xengine §1).
- 8B TP at 512/8192/32768: W8A8 91.3/50.6/29.6 (2S) vs 49.5/28.5/15.6 (1S) (`E:docs/tensor-parallel.md`).
- 70B: K/V reads exceed weights from about 64k positions (reference-numbers 1.21); measured 2S decode down to 3.420 at 131072 (serial-w80) and DDR 2.739 (job 5962577).
- Head-major KV layout 1.34x / 1.65x at 32768 (1B) (`E:docs/decode-attention-results.md` §8-9).

**8.3 Concurrency (2 pp)** — depends on the decision in §6 R1.
- Engine: single request. E6 model: N = 8 gives 2.05-2.94x aggregate but 2.72-3.90x per-request latency; two independent one-socket processes = 2x aggregate (`E:docs/plans/E-followups/E6-batched-decode-design.md`).
- Baselines under concurrency, Cache mode: vLLM BF16 peaks at C = 64-128 with 631-1,175 tok/s (8B); llama.cpp 117-176 tok/s at C = 4-32 (`B:results/tables/backend_selection/key_numbers.csv@8564696`, vLLM 0.30.0).
- Flat-mode concurrency (HBM vs DDR) for any engine: to be measured.
- KV capacity under concurrency: Ch.3 sixteen 8k contexts = 16 GiB (8B, BF16) (`T:03b:128-131`); engine stores FP32 K/V (2x).

| ID | Content | Source | Status |
| --- | --- | --- | --- |
| F8.1 | TTFT breakdown by phase, M = 256 vs 1024 | job 5935864, `E:tools/ttft_diagnosis_summary.py` | data exist; plot missing |
| F8.2 | Decode tok/s vs context (8B 1S/2S; 70B 2S HBM/DDR) | B7 5839003/4; 5950121; 5962577 | data exist; plot missing |
| F8.3 | Throughput vs concurrency, HBM vs DDR vs Cache | Cache: `B:` notebooks 09/10 @8564696; Flat: missing | Cache measured (old vLLM 0.30.0); Flat missing |
| T8.1 | E6 model table (N, aggregate, latency) | `E6-batched-decode-design.md` §3-5 | exists |

Page budget: 8.1 2, 8.2 2, 8.3 2 = 6.

### Chapter 9. Conclusion and Future Work (4 pp) — outline in §7.

---

## 2. Engine progression: from the baseline to the optimised engine

"Bound" column: **C** = compute/overhead-bound (HBM ≈ DDR), **M** = memory-bandwidth-bound, with the fraction of the measured
read ceiling where a source gives one. Commits are merges on `develop` unless stated.

| # | Step | Commit / branch | What changed | Measured effect (source) | Bound / position vs Ch.3 | Ablation needed? |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | Inherited baseline | llama2.c → 2024 Llama 3 port (`10b7531`, `master`) | scalar C, OpenMP, mmap'd file | none on this platform | — | no (historical) |
| 1 | Phase one/two baseline | `c57fd23` (31 Oct), `2a16a18` (1 Nov) | build, tokenizer, formats, reports (`E:docs/phase2.md`) | 8B FP32 7.52 (HBM) vs 6.93 (DDR) tok/s, 56 threads (`E:docs/kernels.md`, job 5621182) | **C**: within 4-9% across tiers | no |
| 2 | AVX-512 GEMV/attention/norm kernels, prefetch | `446b680` | SIMD kernels, Q8 prefetch | 8B FP32 HBM 14.90 (447 GB/s, 81% of 552), DDR 8.31 (94% of 265); Q8 44.49 (64%) / 28.51 (86%) (kernels.md) | **M** on DDR; FP32 near M on HBM; Q8 below the HBM bound | no |
| 3 | Worker teams replace OpenMP | `fec5f44` (F2), OpenMP removed `a3402b6` | persistent pinned teams, fan-out, join flags | decode +4 to +11% vs OpenMP (architecture §2 citing F2); A6: 8B W8A8 50.91 teams vs 46.71 OpenMP (job 5713411) | towards M (removes sync floor) | no (A6 is a same-tree A/B) |
| 4 | Engine-owned NUMA placement and verification | `fec5f44` (A1-A5), A6 `40a9c2c` | mbind-before-touch regions, `move_pages` | owned HBM = staged (50.76 vs 50.91); DDR 29.69; remote HBM 12.84 (numa-placement.md) | no speed change; makes M-tier claims verifiable | no |
| 5 | Two-socket tensor parallelism | `c34542f` (B1-B6), sync fixes `a0669a2`, `eb0bd60`, `ee1ff8e` | shards, socket-local KV, fused flag reduction | 8B W8A8 91.25 vs 49.52 (1.84x); FP32 30.63 (≈980 GB/s, 82% of 2×600); 87.3 → 95.5 from sync fixes (tensor-parallel.md, architecture §6) | **M** at node level (Ch.3 two-socket aggregate) | no |
| 6 | Batched prefill + AMX BF16/INT8 | `fec5f44` (C1-C3), `c34542f` (C4-C6), `51e8424` (D1) | GEMM, AMX tiles, packing | 8B 2048-token TTFT: FP32 per token 121.3 s → AVX-512 GEMM 10.50 → AMX-BF16 2.94 (1S)/1.61 (2S); Q8 41.17 → AMX-INT8 2.82/1.62 (numa-tp-prefill-results.md, 5845031/2) | prefill moves from M (per token) to **C** (GEMM) | no |
| 7 | Tiled prefill attention; head-major KV | `fd5ec7b`, `3cd89f9` | fused tiled attention; KV `[layer][head][pos][dim]` | 8B 8192 TTFT 25.1 → 16.2 s (AMX-BF16); 1B decode at 32768 1.34x FP32 / 1.65x W8A8 (architecture §2, §6.8) | long-context decode towards M for K/V streams | partly: no 8B/70B decode A/B of the layout at depth (`LLAMA_KV_LAYOUT=rows` vs `head`) |
| 8 | Audit/simplification, D2 defaults | `a3402b6` | retired paths, defaults set from D2 | decode 5-8% faster than OpenMP-era runs (audit §6) | — | no |
| 9 | Prefill-gap fixes, M = 1024, AMX-BF16 attention | `d1b45bf` | 9 fixes | P 1S 2.29 → 1.31 s; HBM reads per prefill 65.7 → 28.6 GB (status §2) | prefill still C, 2.1x off vLLM at the HF gate | no |
| 10 | Interleaved Wo/W2 reduction (2S prefill) | `3a6db5b` | add partials between GEMM blocks | P 2S -30 ms paired; L 2S -161 to -175 ms (status §3) | C | no |
| 11 | gs64 GEMM tile order; gs32 AMX and VNNI | `01dc09d`, `af1d666`, `b9b9bbb` | skewed tile store; half-shape tiles; VNNI gs32 GEMV | TTFT -8 to -10% (5910223); gs32 P TTFT 60.1 → 1.76 s 1S; gs32 decode 24.6 → 48.0 tok/s 1S (status §5) | gs32 decode from **C** (portable kernel) to M | no |
| 12 | Planned HBM/DDR placement | `117cd0d` (from `feature/hbm-ddr-placement` `1bc9189`) | `hbm-only|ddr|hybrid` planner, arenas, budgets | default path bitwise equal; A/B 1S HBM 44.74 vs 44.77, 2S 89.55 vs 89.72 (`E:LEDGER` P2 row, job 5923182) | enables mixed-tier experiments | no |
| 13 | GEMV stagger (2 MiB aliasing) | `59f6bc6` opt-in, `bd18928` default | worker w starts at block w | 8B 1S +5.0%, 2S +1.9%, 70B 2S +6.0% on 2 MiB pages; none on 4 KiB (gemv-stagger.md, 5934862-64; replicated 5935737) | moves Q8 decode closer to the GEMV ceiling (447-459 GB/s) | no |
| 14 | 70B port: synthetic KV, profile fix | `ee24659` | `SYNTHETIC_KV=1` build, warm-up excluded from exchange timing | synthetic -0.8 to -3.0% vs real (5929377); later found stall-dependent, fixed `571e182` (+0.9% at 32768, 5962577) | instrument | no |
| 15 | Concurrent row split | `5c86d9d` (from `feature/concurrent-tiers` `a313020`) | rows of each Q8 matrix across HBM and DDR in one team call | +11.1% 70B 1S spill; -0.8 to -3.5% when fits (§5) | adds DDR bandwidth only when bytes must live in DDR | grid at 1S missing |
| 16 | Benchmark prewarm | `e73408d` | untimed prewarm before timed work | removes 7.5-12 s spans from t8192 TTFT (5962596) | measurement fidelity | gate 5962597 status not recorded |

**Recommended one-tree ablation (missing; needed for F4.1/F4.2 to be on one tree and one node):** at `develop` tip on one Flat
node, 8B W8A8 and FP32, D workload, 1S and 2S, 5 interleaved reps, toggling only knobs that still exist:
`LLAMA_KERNELS=scalar|avx512`, `LLAMA_PLACEMENT=file|ddr|hbm`, `LLAMA_SOCKETS=1|2`, `LLAMA_GEMV_STAGGER=0|1`, `LLAMA_THP=never`,
`LLAMA_KV_LAYOUT=rows|head` at `--warm-context 32768`, `LLAMA_PREFILL_BATCH=1|256|1024` with `LLAMA_KERNELS=avx512|amx` for TTFT.
OpenMP (removed in `a3402b6`) and packed4 (removed) cannot be ablated on the current tree; cite the historical A/Bs. Script:
`E:scripts/cresco8.sbatch` `STAGE=bench` takes these as job-wide knobs (architecture §10); a matrix wrapper is missing.
Run-time estimate: C0 ran 180 8B runs in 1:37:00 (job 5950120), i.e. about 32 s per 8B run including load (derived); the scalar
cells are slower (7.5 tok/s, kernels.md) — about 2 node-hours (estimate from that rate; scalar cells uncertain).

---

## 3. Experiment matrix

### 3.1 Factors and what the repositories support

| Factor | Levels requested | Supported by the engine (source) | Decision for the matrix |
| --- | --- | --- | --- |
| Model | Llama 3 8B, 70B | 1B, 3B, 8B, 70B (70B since the port; README still says "1B to 8B", `E:README.md`) | 8B (fits everywhere) and 70B (capacity pressure). 1B only where attention-dominated contrast is needed (already in B7/E5) |
| Weight precision | BF16, INT8, INT4 | FP32 (`run`), Q8_0 W8A8 gs64/gs32, W8A32, per-channel (fails HF gate); BF16 only as AMX prefill copy; **no INT4** | W8A8 gs64 primary; gs32 for identical-weights cross-engine; FP32 for one bandwidth-heavy control (8B); BF16/INT4 baseline-only (llama.cpp Q4 / vLLM BF16) if at all |
| Kernels | AMX vs AVX-512 | `LLAMA_KERNELS=amx|avx512|scalar` | prefill only (decode is VNNI GEMV either way) |
| KV precision | — | FP32 K/V + BF16 copy under AMX attention; INT8/BF16-only K/V not implemented (hybrid-limits §3.1) | FP32 fixed; note as limitation |
| Placement | HBM-only, DDR-only, hybrid split, Cache baseline | `hbm-only`, `ddr`, `hybrid` (layers, rows), Cache = `file`/`ddr` on a Cache node | all four |
| Sockets | 1, 2 | `LLAMA_SOCKETS=1|2` | both |
| Clustering | Quad vs SNC4 | engine rejects SNC topologies; no SNC4 node (Ch.3 `02b:272-274`) | **SNC4 pruned** (needs admin reconfiguration + engine work) |
| Batch / concurrency | 1..N | single request only; independent processes possible | see R1 decision |
| Context | short to 128k | `--warm-context`, synthetic K/V ≥ 65536, limit 131072 | 4096, 32768, 65536, 98304, 131072 |
| Phase | prefill vs decode | separate timers | both |
| Memory mode | Flat, Cache | Flat hbm13/hbm14; Cache nodes (availability conflicting, §9 item 12) | both |

### 3.2 Metrics and instrumentation status

| Metric | Instrumented? | Source |
| --- | --- | --- |
| TTFT, decode tok/s, TPOT native/uniform | yes (engine `--json`; baselines native/HTTP) | `E:src/report.c`; xengine §1 |
| Bytes per token per tier, achieved GB/s | yes, Flat only (CAS counters) | `E:tools/hbm_ddr_results.py`; Cache node has no counters (xengine §6) |
| Achieved GB/s vs Ch.3 peak | derivable | this plan §1, F6.2 |
| UPI traffic | yes (flits; payload per flit assumed 64/9 B vs calibrated 6.93 B, reference-numbers 4.14) | xengine §4 |
| Core/uncore clock, power | yes on Flat (perf cycles/ref-cycles, RAPL; turbostat) | concurrent-tier-bandwidth §6 |
| Energy J/token | yes on Flat (RAPL pkg+DRAM, HBM inside package); **no** on Cache node | xengine §6 |
| AMX busy | yes (`EXE.AMX_BUSY`) | ttft-70b-diagnosis §1 |
| Per-phase time | yes (`LLAMA_PROFILE=1`) | architecture §9 |
| Placement proof | yes (`check_placement.py --planned`) | hbm-ddr-placement §4 |

### 3.3 Pruned matrix (engine) — each cell with status

Notation: d = decode at warm context; t = TTFT for that prompt; s = synthetic fill.

| Block | Model, sockets | Placement cells | Contexts / prompts | Reps | Status (source) |
| --- | --- | --- | --- | --- | --- |
| A Tier effect, fits | 8B W8A8, 1S/2S | Flat hbm, Flat ddr, Cache | D, L; P, L TTFT | 3 | **measured** on `a3402b6` (5892201/02/196); TTFT superseded by gs64 (5910223, HBM only); Flat DDR/Cache TTFT on current tree **missing** |
| A' Tier effect, FP32 control | 8B FP32, 1S/2S | hbm, ddr | 512/8192/32768 | 3 | hbm measured (B7 5839003/4); ddr 1S A6 (5713411); 2S ddr **missing** |
| B 70B fits (2S) | 70B gs64 2S | hyb80 (packed=ddr), ddr | d4096, d32768, d65536s (ddr), d131072s (ddr); t2048, t8192 | 5/3 | **measured** 5950121, 5962577; t8192 clean prewarmed rerun **in progress** (prewarm gate 5962597) |
| C Serial ladder | 8B 1S/2S | hybrid n = 32/24/16/8/0 weight+KV layers | d4096, d32768; t2048 | 3 | **measured** 5950120 (C0) |
| D Concurrent, fits | 8B 1S/2S; 70B 2S | rows f 0.1/0.2/0.3 × cores 8/14/20 | d4096 (8B, 70B), d32768 (70B) | 5 | **measured** 5935827, 5936152, 5936167, 5962577 |
| E Weight spill | 70B 1S | serial (w59 or w64), rows-auto c14/c20, rows f0.35 c20, rows-kvmatch, ddr | d4096, d32768s | 5 | 4096 **measured** 5935860; 32768 **measured** 5962578 except rows-kvmatch (**queued**, `E:LEDGER`); grid **missing** |
| F K/V spill | 70B 2S | serial-w80, serial-kv80, rows-auto c14/c20, rows-kvmatch c20, c4g kvfit/kvmatch c8 f0.15 & c16 f0.28 | d65536s, d98304s, d131072s | 5 | C3/C4 **measured** 5962577; c4g **in progress** (5963869) |
| G Cache comparator at spill | 70B 1S and 2S on Cache node | `file`/`ddr` (hardware cache) | d4096, d32768 | 3 | **missing** (C8 skipped, `E:LEDGER` P4 row) |
| H Prefill kernels | 70B 2S | amx vs avx512, M 256 vs 1024 | t547, t2113, t2048, t8192 | 3-5 | **measured** 5935864, 5950121 (partly void by stall), 5962596; clean prewarmed set **in progress** |
| I Context ladder | 8B 2S, 70B 2S | hbm/hyb80, ddr | 512…131072 | 3-5 | 8B to 32768 measured (B7, older tree); 70B as B/F |
| J Concurrency | 8B 1S/2S | N independent processes × {hbm, ddr, Cache} | D | 3 | **missing** (no engine support for batching; E6 design only) |
| K One-tree ablation (Ch.4) | 8B | knobs of §2 | D, P | 5 | **missing** |

Baselines:

| Block | Engine | Cells | Status |
| --- | --- | --- | --- |
| L1 | llama.cpp `b1b770d90` | 8B Q8_0 Flat HBM/DDR/Cache 1S/2S | **measured** (xengine) |
| L2 | llama.cpp | 70B Q8_0 Flat HBM/DDR 2S, FP32 DDR | **measured** (5910211, 5913407, 5912354) |
| V1 | vLLM CPU stock (+ HBM patch variant) | 8B W8A8 Flat HBM(patched)/DDR/Cache 1S/2S | **measured** with `0.34.0+cpu` (xengine); "latest stock release" rerun **missing** |
| V2 | vLLM stock | 70B FP32 DDR 2S | **measured** (5910177); 70B Q8 has no equivalent format in vLLM CPU (xengine-70b.md Setup) |
| V3 | vLLM / llama.cpp concurrency | Cache mode, C = 1..128 | **measured** with vLLM 0.30.0 (`B:`@8564696); Flat **missing** |

### 3.4 Pruning justification

| Pruned | Why |
| --- | --- |
| SNC4 entirely | no SNC4 node on CRESCO8 (`T:02b-memory-subsystem.tex:272-274`); engine topology discovery rejects SNC (A1 plan); hw-bench has no SNC4 data. Mention as literature context only (`na2024llmcpu`, `ibeid2025aurora`) |
| HBM-only memory mode | not configured; same reason |
| INT4 in the engine | not implemented; adding it is a new kernel track. Baselines can show 4-bit as context |
| BF16 weights in the engine | decode reads FP32 or int8; BF16 is a prefill copy only |
| K/V precision axis | only FP32 exists; BF16/INT8 K/V would change capacity (reference-numbers 1.13-1.14) — future work |
| 70B on 1S with hbm-only | does not fit (weights 68.8 GiB vs 56 GiB budget; reference-numbers 1.03, 1.130) |
| Full factorial cores × fraction × context | P1 showed the gain exists only near f 0.1-0.25 with 6-18 DDR cores (`concurrent-tier-bandwidth.md` §5.2); grid limited to balance points |
| 8B at contexts > 32768 | K/V-dominated regime is shown more cheaply by 70B; 8B fits HBM at 430k positions 2S (reference-numbers 2.98) so no spill |
| Cross-engine at every context | baselines only at D, P, L (and 547/2113 for 70B) |

### 3.5 Run counts and node-hours (only from recorded durations)

| Block | Runs | Basis | Node-hours |
| --- | ---: | --- | ---: |
| K one-tree ablation | about 150 | 8B ≈ 32 s/run (C0: 180 runs in 1:37:00, 5950120) | ≈ 1.5-2 (estimate; scalar cells longer, unknown) |
| E 70B 1S grid (4 cores × 3 fractions × 2 contexts × 5 reps + anchors) | ≈ 130 | 70B ≈ 2.2 min/run (C6: 28 runs in 1:02:27, 5962578) | ≈ 4.8 |
| G Cache comparator (70B 1S/2S, 2 contexts, 3 reps, + 8B check) | ≈ 30 | ≈ 1.9 min/run (C1/C2/C7: 64 runs in 2:02:25, 5950121) | ≈ 1 (excludes a real 32768 warm-up per run; real warm-up of 73,728 took 1,970.65 s, reference-numbers 1.40) |
| J engine concurrency (N = 1,2,4 processes × 3 tiers × 1S/2S × 3 reps) | ≈ 54 | 8B rate as K | ≈ 0.5 |
| V1/V3 latest stock vLLM, Flat and Cache | unknown | no recorded duration for xengine jobs | unknown |
| c4g grid (in progress) | — | ~1.9 node-h (`E:LEDGER@cb02da3`) | 1.9 |

Campaign budget context: P4 cap 40 node-h, 8.31 used by four jobs (`E:docs/hybrid-memory-results-validation.md@48459ce` §1);
124.2 node-h used 1-24 Nov (`E:LEDGER` Compute limits). No Slurm allocation cap exists (same).

---

## 4. Status of every item

Legend: **I** = implemented/measured (path@commit, job), **P** = in progress (branch/job), **M** = missing.

### 4.1 Engine features

| Item | Status | Where |
| --- | --- | --- |
| AVX-512 GEMV, attention, norms | I | `E:src/gemv.c`, `src/attention.c`@5e14327 |
| VNNI W8A8 gs64 and gs32 GEMV | I | `b9b9bbb` |
| Worker teams, fan-out, flag joins | I | `E:src/workers.c` |
| Bound regions + page verification | I | `E:src/numa.c` |
| Two-socket TP | I | `E:src/tp.c` |
| Batched prefill AVX-512 / AMX-BF16 / AMX-INT8 (gs64, gs32) | I | `E:src/gemm.c` |
| Tiled and AMX-BF16 prefill attention | I | `d1b45bf` |
| Head-major KV | I | `3cd89f9` |
| Planner hbm-only/ddr/hybrid | I | `117cd0d` |
| Concurrent row split | I (opt-in) | `5c86d9d` |
| GEMV stagger | I (default) | `bd18928` |
| Synthetic KV + min-seconds guard | I (build option) | `571e182` |
| Bench prewarm | I (opt-in) | `e73408d`; gate 5962597 result not recorded |
| Group decode attention | I (opt-in, gates missed) | architecture §2 |
| Multi-request batched decode | M (design only, gate failed) | E6 doc |
| BF16-only or INT8 K/V | M | hybrid-limits §3.1 |
| INT4 weights | M | — |
| SNC topology support | M (rejected by design) | A1 plan |
| K/V tiering by position (within a layer) | M | capacity study lists "KV tiering" (`E:docs/status-2026-11-22.md` §4) |
| Per-channel W8A8 passing HF gate | M (fails gate) | status §2.3 |

### 4.2 Scripts and tools

| Item | Status | Where |
| --- | --- | --- |
| Generic bench/check job | I | `E:scripts/cresco8.sbatch` |
| Cross-engine 8B harness | I | `E:scripts/xengine.sbatch`, `tools/xengine_*.py` |
| Cross-engine 70B harness | I | `E:scripts/xengine70.sbatch`, `tools/xengine70/` |
| Concurrent raw bandwidth | I | `E:scripts/concurrent-tier.sbatch`, `tests/stream_bench.c`, `tools/concurrent_tier.py` |
| Row-split campaign | I | `E:scripts/concurrent-tiers.sbatch`, `tools/concurrent_tiers_summary.py` |
| P4 hybrid campaign + summary | P | `E:scripts/hybrid-campaign.sbatch@48459ce (fhc)`, `tools/hybrid_campaign_summary.py@48459ce` |
| Limits model | I (develop) / P (planner capacity model on fhc `96a20ed`) | `E:tools/hybrid_limits.py` |
| TTFT diagnosis | I | `E:scripts/ttft-diagnosis.sbatch` |
| Placement checker | I | `E:tools/check_placement.py` |
| One-tree ablation wrapper (§2) | M | — |
| Engine N-process concurrency driver | M | — |
| Cache-node 70B cells in hybrid-campaign (C8) | M | skipped in P4 |
| Latest stock vLLM build/pin | M | — |
| Thesis plotting scripts (pgfplots/CSV exports) for F4-F8 | M | only `tools/plot_hbm_ddr.py` and `tools/concurrent_tier.py` produce figures |
| Three-engine harness (`K:`) | P (code, no results; dirty tree) | `K:src/llm_bench/`@111b7e0 |
| hw-bench notebooks 00-07 | I | `H:notebooks/`@3865c21 |

### 4.3 Experiment cells (from §3.3) and figures

| Item | Status |
| --- | --- |
| A tier effect 8B decode | I (5892201/02/196) |
| A tier effect 8B TTFT on current tree (DDR, Cache) | M |
| A' FP32 2S DDR | M |
| B 70B 2S fits decode | I (5950121, 5962577) |
| B 70B TTFT clean (prewarmed) | P (gate 5962597; rerun planned in `E:LEDGER`) |
| C serial ladder 8B | I (5950120) |
| D concurrent fits | I (5935827, 5936152, 5936167, 5962577) |
| E 70B 1S spill 4096 | I (5935860) |
| E 70B 1S spill 32768 main cells | I (5962578) |
| E rows-kvmatch 1S | P (queued) |
| E 1S cores × fraction grid | M |
| F K/V spill C3/C4 | I (5962577) |
| F c4g grid | P (5963869) |
| G Cache comparator | M |
| H prefill amx/avx512/M | I (5935864, 5962596); clean set P |
| I context ladder | I (partly older tree) |
| J engine concurrency | M |
| K one-tree ablation | M |
| L1, L2 llama.cpp | I |
| V1 vLLM 8B (0.34.0) | I; latest-stock rerun M |
| V2 vLLM 70B FP32 DDR | I |
| V3 concurrency Cache (vLLM 0.30.0) | I; Flat M |
| F4.1, F4.2 | data I, figures M |
| F4.3, F4.4 | M |
| F6.1-F6.4 | data I (F6.4 Cache M), figures M |
| F7.1 | I (png exists) |
| F7.2, F7.3, F7.5 | data/model I, figures M |
| F7.4 | P (2S) / M (1S) |
| F8.1, F8.2 | data I, figures M |
| F8.3 | Cache I, Flat M |

**Counts (66 rows of 4.1-4.3, each row once). Mixed rows are counted as follows: "I; rerun/Flat M" and "I/P" count as I; "P/M"
counts as P; figure rows whose data exist but whose figure does not count as M, because the deliverable is the figure.** Totals:
implemented/measured **37** (features 14, tools 9, cells/figures 14), in progress **6** (0, 2, 4), missing **23** (6, 5, 12).

---

## 5. The central result: does hybrid (HBM+DDR concurrently) beat HBM-only?

### 5.1 What the repositories already show

| Evidence | Result | Source |
| --- | --- | --- |
| Raw reads, split teams (E1) | best 54+2 = 562.4 GB/s vs HBM-only 569.1 (-1.2%); 28+28 501.1 | `E:docs/concurrent-tier-bandwidth.md@5e14327` §4 |
| Shared cores (E2) | best 561.2 (4:1) | same |
| Page interleave (E3/E4) | +0.8 to +3.5%, overlapping ranges, "small, partly replicated, not robust" | same §1 |
| Staggered HBM-only | 578.3 — nothing mixed exceeds it | same §3 |
| Engine GEMV row split (E5) | +1.4% to +3.9% weight-stream upper bound, needs exact worker split | same §5.2 |
| hw-bench, two sockets | 42/14 striped 1,186.6 [1,180-1,194] vs 56/0 1,162.8-1,164.0 (overlaps 52/4 1,169) | `H:data/processed/bandwidth_search/ranking.csv@3865c21`; `T:03c:110-113` |
| hw-bench, October one socket | 28+28 combined 483.4 vs 56 HBM 554.2 (socket 0) | `H:data/processed/thesis/concurrent_tiers.csv@3865c21` |
| Serial hybrid (layers) | tiers read in turn; serial model within 2.2-2.4% | jobs 5892715, 5904620, 5904742 |
| Engine row split, fits | -0.8% to -3.5% vs all-HBM (8B 1S/2S, 70B 2S 4096/32768) | jobs 5935827, 5936152, 5936167, 5962577, 5950120 |
| Engine row split, weight spill 70B 1S 4096 | **+11.1%** vs serial hybrid (5.370 vs 4.834), still below all-HBM (impossible: does not fit) | job 5935860 |
| Engine row split, 70B 1S 32768 (rows keeps K/V in HBM) | -20% vs planner default (K/V in DDR) | job 5962578 |
| Engine row split, K/V spill 2S | -0.2% to -19% vs serial-w80 | job 5962577 |
| Model prediction for c4g | +0.4% to +1.7% (kvfit), within run spread ≤ 1% | `E:LEDGER@cb02da3` |
| Mechanism | socket at ~350 W package limit in every window; HBM-only core clock 1.4-1.7 GHz | concurrent-tier-bandwidth §6 |

**Reading:** concurrent HBM+DDR reads do not exceed HBM-only bandwidth or throughput by more than the run-to-run spread on this
node's operating point. Concurrency beats *serial* hybrid only when weights must live in DDR.

### 5.2 Three outcome narratives

| Outcome | Thesis narrative | Effect on chapters and figures | Conclusion sentence (shape) |
| --- | --- | --- | --- |
| **Hybrid wins** (a cell, e.g. 70B 1S grid or c4g kvfit, beats the best alternative beyond spread on two nodes) | "DDR is a second bandwidth source worth scheduling when capacity forces bytes out of HBM" | Ch.7 leads with F7.3/F7.4; 7.6 turns into a policy: rows split for weight spill with tuned DDR cores; Ch.9 claims a conditional gain with its region of validity | Gains are capacity-conditional (spill), not bandwidth-additive |
| **Ties** (current evidence for fits and K/V spill) | "On a power-capped socket the two tiers share one budget; placement is a capacity problem, not a bandwidth-aggregation problem" | Ch.7 leads with F7.1 + mechanism (power, clocks, DDR saturation); F7.3 shows zero-centred bars; 7.6 policy = weights first, K/V spill first | HBM-only when it fits; serial layer placement otherwise; concurrency adds ≤ 1-4% |
| **Loses** (row split below serial/HBM-only, as at 32768 1S and 98304 2S) | "Concurrency costs HBM cores and adds DDR bytes; naive splitting hurts by up to 19-34%" | Ch.7 emphasises the costs (mismatched cores -34%, rows-auto -19%); limits model shows why (K/V at full-socket rate after the split GEMV) | Default must stay serial; hybrid row split is a narrow tool |

The data already contain all three: win (70B 1S 4096), tie (fits, K/V spill with K/V matched), loss (rows-auto at 98304, 1S 32768).
The thesis can present the result as a **map** over (fits / weight spill / K/V spill) × context, which is robust whatever c4g says.

**What prior work predicts for each outcome.** Paraphrased at the verification level recorded in §8.
- **Wins.**
  - BW-AWARE (`agarwal2015bwaware`, T2 FT, simulated GPU) and BATMAN (`chou2017batman`, T2 FT, simulated 4× fast tier) predict a gain when traffic is split by bandwidth share and the fast tier alone saturates.
  - Caption (`sun2023cxl`) and the Micron weighted-interleave study (`sehgal2024micronweighted`) observe such gains on real DDR+CXL hardware (T2 FT).
  - The 70B 1S weight-spill result (+11.1% vs serial) is the case these papers describe: bytes that must sit in the slow tier are better read concurrently than in turn.
- **Ties.** The aggregation papers assume both pools can run at their own peaks at the same time. BW-AWARE states the memory-level-parallelism assumption (T2).
  - The thesis's mechanism is why that assumption fails here. The socket is at its about 350 W limit in every window, with core clock 1.4-1.7 GHz under HBM traffic (`E:docs/concurrent-tier-bandwidth.md@5e14327` §6).
  - Cores moved to DDR remove HBM concurrency: E1 36+20 gives 521.2 GB/s vs 569.1 HBM-only (same doc, line 133).
  - Little's-law per-core concurrency limits, which McCalpin applies to the 9480 (`mccalpin2023bandwidth`, T1 SL), make that cost expected rather than anomalous.
  - Colloid (`vuppalapati2024colloid`, T2 slides only) predicts the same tie from loaded latency: HBM 206 ns stays below DDR 366 ns (§6.4 of the same doc).
  - Fast-tier-first systems predict this outcome when the data fit: TPP (`maruf2023tpp`, T2 FT), HeMem (`raybuck2021hemem`, T2 FT), Memtis (`lee2023memtis`, T2 AB).
- **Loses.** Camp (`liu2026camp`, T2 FT) reports that aggressive interleaving hurts latency-bound work.
  - The measured losses (mismatched cores -34%, rows-auto -19% at 98304) are explained in the repository by lost HBM cores and K/V placement, not by latency.
  - Whether Camp's mechanism also contributes is not established: to be measured with the latency and CAS counters already collected.

### 5.3 Decisive experiment and controls

**Experiment:** 70B gs64 on one socket (forced weight spill: 68.8 GiB of weights vs 56 GiB budget), decode at 4096 and 32768,
comparing (i) planner default serial hybrid, (ii) `LLAMA_HYBRID_SPLIT=rows` with K/V layers matched to (i) (`rows-kvmatch`),
(iii) rows at the balance fraction, (iv) `ddr`, and (v) the same model on a **Cache-mode** node (hardware-managed HBM), plus the
2S c4g grid (job 5963869) for K/V spill.

| Control | Levels | Why | Prior work that predicts the effect (level per §8) |
| --- | --- | --- | --- |
| Thread split | `LLAMA_HYBRID_DDR_CORES` 8, 14, 16, 20 (of 56) | gain exists only at matched finishing times (E5: 12 or 16 instead of 14 lose 3-5%) | `mccalpin2023bandwidth` (T1 SL): bandwidth per core set is limited by outstanding misses, so DDR cores are HBM concurrency lost |
| Interleave ratio | `LLAMA_HYBRID_DDR_FRACTION` auto, 0.15, 0.2, 0.28 | balance point vs minimum-fit fraction | `agarwal2015bwaware`, `chou2017batman` (T2 FT): optimum at the bandwidth share; `liu2026camp` (T2 FT): analytic best ratio. Compare both with `E:tools/hybrid_limits.py` |
| K/V placement held equal | `LLAMA_HYBRID_KV_HBM_LAYERS` = serial cell's | isolates the weight-row effect (kvmatch) | `dulloor2016xmem` (T2 abstract + introduction), `liu2025soaralto` (T2 FT): place per object, not per page |
| Page size / aliasing | default 2 MiB with stagger vs `LLAMA_THP=never` | E5 gain differs by page size (§5.1 of P1) | `lee2023memtis` (T2 AB): huge-page-aware tiering; no source predicts the aliasing itself |
| Clustering | Quad only; SNC4 not available | state as a limit | `na2024llmcpu` (9468, T4 FT): Quad beat SNC for inference; `ibeid2025aurora`, `mccalpin2023bandwidth`: SNC4 raises STREAM. The sign for hybrid decode is unknown |
| Capacity pressure | 8B (fits), 70B 2S (fits ≤ 46k positions), 70B 2S ≥ 65536 (K/V spill), 70B 1S (weight spill) | the result depends on regime | Fast-tier-first (`maruf2023tpp`, `raybuck2021hemem`) when it fits; aggregation (`chou2017batman`) once bytes must sit in DDR |
| Cache comparator (block G) | 70B 1S/2S on a Cache node, fresh allocation per rep | hardware-managed alternative to explicit spill | `allen2017knl` (T1 FT): Flat > Cache and run-to-run variance on KNL; `yu2017banshee` (T2 FT): fill and tag bandwidth overhead; `asiminakis2026shambles` (T1 FT*, preprint): Cache ≈ HBM-only for cache-friendly HPCG on Xeon Max |
| Node | repeat best cell on hbm13 and hbm14 | P1 replicated E5 on two nodes | — |
| Power/clock | record RAPL and cycles per window | mechanism; no knob available to change PL1 (concurrent-tier-bandwidth §9) | none of the T2 aggregation papers models a power-capped package; this is the thesis's own explanation |
| Stall | prewarm / synthetic min-seconds, pause scan | 46% artefact seen in 5950121 | — |

Acceptance: a "win" needs the median above the competitor with non-overlapping ranges in 5 reps and replication on the second node
(the P1 standard).

---

## 6. Risks and fallbacks

| # | Risk | Evidence | Fallback |
| --- | --- | --- | --- |
| R1 | **Concurrency axis has no engine support** | E6 design gate failed; engine is single-request (README) | Decide now: (a) answer concurrency with N independent processes per socket (no code; E6 §5.3 says 2 one-socket processes = 2x aggregate) and with baselines; or (b) narrow the umbrella question to single-stream for the engine and treat concurrency via baselines only; (c) implement E6 only if time allows (large) |
| R2 | Stock vLLM never reaches HBM in Flat | xengine Headline; stock+membind 24.7 tok/s, 99.9% DDR reads | Report stock vLLM as Flat-DDR and Cache baselines; show the patched variant as a labelled diagnostic only (the settled decision excludes the tiered-KV branch, not this one-line patch — author to confirm) |
| R3 | Cache-mode node availability for engine runs | ledger: "C8 skipped (no Cache-mode node in cresco8_hbm)" vs hbm01/hbm15 Cache jobs | use debug partition (1 h, 2 nodes) for 8B; for 70B request a Cache node in the regular partition; fallback: modelled Cache curve (capacity study §5, labelled modelled) |
| R4 | Flat nodes shared by the author's own campaigns; only 2 | ledger node allocation rules | one job per node; schedule c4g/1S grid/ablation sequentially; 24 h wall limit |
| R5 | Measurement artefacts: node-wide kernel-mode stall (6.5-14 s) | `E:LEDGER` P4 C0 correction; 70B TTFT 6.4 s vs 0.8 s | prewarm for TTFT, synthetic min-seconds, pause scan; report cold TTFT separately |
| R6 | Engine fidelity | W8A8 HF gate rms ≤ 0.2 passed (0.116-0.138); per-channel fails (0.34-0.40); token traces equal across placements | keep gs64 default; every placement cell checks traces; never mix per-channel into results |
| R7 | Baseline build drift | llama.cpp pinned `b1b770d90`; vLLM versions 0.30.0 (`B:`) and 0.34.0 (xengine) differ | pin one release per baseline for all new runs; keep old rows labelled with version |
| R8 | Noise vs small effects | HBM-only reference spread 3% (P1 §9); hybrid effects ≤ 2% | paired interleaved reps, second node, permutation test; claim "no gain beyond x%" rather than a sign |
| R9 | Mixed trees in historical data | reference-numbers §4 lists 19 quantities with two values | one-tree ablation (block K); label older-tree numbers |
| R10 | Time | P4 cap 40 node-h, 8.31 used; open P4 items | priority order: c4g → 1S grid + kvmatch → Cache comparator → ablation → concurrency → latest vLLM |
| R11 | Storage purge of 70B checkpoints in scratch | ledger Q2 open; 70B Q8 files 154 GB vs 100 GB store quota | manifest + recipe exist; re-conversion ≈ 3 node-h (estimate, capacity study §6) |

---

## 7. Conclusion and Future Work outline (Chapter 9, 4 pp)

**9.1 Answers (1.5 pp)** — one paragraph per axis of the umbrella question: tier (decode 1.6-1.8x, prefill ≤ 1.2x, Cache keeps
54-75% of the decode gain for 8B), sockets (TP needed; NUMA-oblivious engines lose on HBM), capacity/placement (weights first,
spill K/V first; row split only for weight spill), context (K/V overtakes weights ≈ 64k for 70B), concurrency (per R1 decision).

**9.2 What the platform limits (0.5 pp)** — power-capped socket; engine reaches 0.72-0.76 of the measured HBM read rate; prefill
at 9-13% of AMX peak.

**9.3 Limitations (0.5 pp)** — Quad only, no SNC4/HBM-only mode; FP32 K/V; one model family; Cache node without counters; two Flat
nodes.

**9.4 Future work (1.5 pp)**
- **MoE with hot experts in HBM**: expert weights are read only when routed, so a hot/cold split matches HBM capacity vs DDR
  capacity better than dense layer splits; position against KTransformers (`chen2025ktransformers`, references.bib), Fiddler
  (arXiv 2402.07033, verified: abstract) and MoE-Infinity (arXiv 2401.14361, verified: abstract), which place experts across
  CPU/GPU or cache them; here the two tiers are both CPU memory.
- BF16/INT8 K/V (capacity: 70B 2S edge 139k BF16, 277k INT8 positions, reference-numbers 1.13-1.14, derived; to be re-derived with
  the three-arena planner).
- Position-granular K/V tiering and page migration (TPP, arXiv 2206.02878, verified: abstract; `fang2025kvplacement`).
- Batched decode (E6) and serving.
- SNC4 and HBM-only modes; higher power limit (counterfactual for the power-cap mechanism).
- Closing the AMX prefill gap (W1/W3 re-reads, ttft-70b-diagnosis §6).
- CXL-tiered memory as the next heterogeneous tier (`jang2026itme`, `jang2026hymcache`).

---

## 8. Positioning against prior work

Sources and verification levels, as recorded by whoever checked the reference. Paraphrases below stay at that level.

| Tag | Meaning |
| --- | --- |
| **bib** | already in `bibliography/references.bib`. The level comes from the audit file where it has one. |
| **T1** | `docs/literature/parts/theme1-xeonmax-hbm.md` (Xeon Max, KNL, method) |
| **T2** | `docs/literature/parts/theme2-tiering.md` (tiering and bandwidth aggregation) |
| **T3** | `docs/literature/parts/theme3-llm-systems.md` (LLM systems) |
| **T4** | `docs/literature/parts/theme4-cpu-inference.md` (CPU inference, heterogeneous memory) |
| **AU** | `docs/literature/parts/existing-citations-audit.md` (audit of existing citations) |
| **own** | verified by me in this session (level stated) |

Level codes: FT = full text; FT* = full text read through a summarising fetch; PFT = partial full text; SL = companion slides read in full plus registry metadata, paper body not read; AB = abstract only; WEB = web page only. None of the T1/T2/T4 keys are in `references.bib` yet (checked by grep); they live in the parts' `.bib` files.

**Corrections that apply to every chapter (from T4 and AU):**
- `na2024llmcpu` measured a Xeon Max **9468** (48 cores per socket), not a 9480 (T4, FT).
  - Na et al. support claims about matrix instructions, core count, batch size, sequence length and memory or clustering mode.
  - They do not study numerical representation or kernels (AU rows 1, 28; FT-local).
- `fang2025kvplacement` is an IEEE CAL letter. It is a simulation of a GH200-class GPU with HBM plus LPDDR, with no implemented policy and no CPU (T4, AU row 7).
  - Cite it only as a formulation and upper bound in a different system class.
- `agrawal2025evaluating` defines TTFT, TBT and TPOT. It does not define loading time or the throughput rows (AU row 30). Use it in Ch.5 for request metrics only.
- The TPOT/ITL definition in `05-inference-metrics.tex:103` is not supported by `vllm2026`. The vLLM metrics design page supports it (AU row 31). Ch.5 must cite the design page.
- `llamacpp2026` and `llamacppproject2026` duplicate each other (T4). Ch.4-6 should cite the commit-pinned one consistently.

### Chapter 4 (engine design)

| Key | Source, level | Position of this thesis against it |
| --- | --- | --- |
| `chen2025ktransformers` | bib; T4 FT (add pp. 1014-1029) | Same kernel split as the engine: AMX for prefill, AVX-512 for decode, NUMA-aware tensor placement. It runs on a dual 8452Y with no HBM and offloads to a GPU. The engine adds verified per-tier placement inside one CPU. |
| `he2024inferenceopt`, `xfastertransformer2026` | T4 PFT; README only | Intel AMX-era CPU engine with INT8 KV and cross-socket oneCCL; no HBM. Contrast: the engine studies placement rather than numerics. |
| `he2024distributedcpu`, `shen2023efficientcpu` | bib; T4 / AU AB | CPU engines for 5th-generation Xeon or unnamed hardware; INT4 weight-only quantisation. Not HBM. |
| `kim2024amx` | T1 AB | Places layers on AMX or GPU by arithmetic intensity. It is GPU-assisted, so cite it only for the intensity logic. |
| `abouelhamayed2025sparamx` | T1 AB (preprint) | Sparse AMX decode kernels; treats decode as memory-bound on CPUs. |
| `sanca2023postmoore` | T1 FT (workshop) | AMX gains depend on HBM locality: one AMX thread replaces fewer AVX-512 cores when data are remote. Supports §4.3, where the engine owns placement before AMX use. |
| `gerogiannis2025deca` | T4 AB | Simulated 56-core Xeon with HBM; argues that with HBM the decompression path, not bandwidth, limits decode. Relevant to why Q8 decode reached only about 64% of the HBM bound before stagger. |
| `williams2009roofline`, `doerfler2016roofline`, `yuan2024roofline` | bib / T1 FT (abstract, method, Table 1) / bib | Measured rather than nominal ceilings per tier and mode; Doerfler is the KNL precedent. |
| `dao2022flashattention` | T3 AB | IO-aware tiled attention, the reference point for the engine's tiled prefill attention. |
| `kwon2023pagedattention`, `vllm2026`, `llamacpp2026` | bib (AU: kwon FT-web) | The two baselines; vLLM's paged KV is GPU-origin. |
| llama2.c (karpathy/llama2.c) | own, repository page | Engine lineage. |

### Chapter 5 (method)

| Key | Source, level | Use |
| --- | --- | --- |
| `agrawal2025evaluating` | bib; AU FT-web | TTFT, TBT and TPOT definitions only. |
| vLLM metrics design page | AU FT-web (needs a bib entry) | ITL and TPOT on streamed outputs. |
| `salaria2025metametrics`, `stuhlmann2025bench360` | bib (not audited) | Benchmarking methodology. |
| `allen2017knl` | T1 FT | Cache-mode run-to-run variability from direct-mapped conflict misses on KNL, depending on which physical pages a job receives. Justifies repetitions across fresh allocations for every Cache-mode cell (§5.5). |
| `ramos2017capability` | T1 FT | Precedent for "measure the tiers, then model". |
| `little1961proof`, `mccalpin2023bandwidth` | bib; T1 SL | Concurrency × latency = bandwidth, applied to Xeon Max. Supports reading DDR-core counts as a concurrency budget. |
| `mccalpin2007stream`, `mccalpin1995balance` | T1 WEB / AB | Benchmark and machine-balance citations, if STREAM figures appear in Ch.5. |

### Chapter 6 (tiers and modes when the model fits)

| Key | Source, level | Position |
| --- | --- | --- |
| `mccalpin2023bandwidth` | T1 SL (paper body not read; check numbers against the chapter before quoting) | Independent 9480 Flat/Quadrant measurement: HBM read bandwidth is far below the peak ratio over DDR, limited by per-core concurrency and loaded latency (Little's law). It also states that SNC4 raises sustained bandwidth. Ch.6 compares the engine's achieved GB/s (§6.5) with the ceiling McCalpin explains, rather than with Intel's peak. |
| `wang2023memorybandwidth` | T1 SL | HBM-only vs DDR-only 9480 nodes; application gains track arithmetic intensity. Predicts the Ch.6 split: large HBM gain for decode, small for prefill. Measured 1.6-1.8× decode and ≤ 1.2× prefill (xengine). |
| `siegmann2024sapphire` | T1 FT (9468, SNC4, preferred-HBM) | HBM helps only bandwidth-bound codes; AMX INT8 with HBM gains in some cases and not others. Same direction as the engine's tier result, on a different SKU and clustering mode. |
| `na2024llmcpu` | bib; T4 FT (9468) | The only peer-reviewed LLM-on-Xeon-Max study (T4). It finds Flat + Quadrant best, AMX helping prefill and HBM helping decode. Ch.6 extends it to a 9480, verified placement, 70B, two-socket tensor parallelism and Cache mode, with engine-level bytes per token. |
| `allen2017knl`, `sodani2016knights`, `peng2017hybridmemory` | T1 FT / T1 FT / bib (AU FT-web) | KNL precedent for Flat vs Cache. Allen measured a Flat > Cache STREAM gap and Cache-mode variability. Ch.6 §6.1 asks whether Xeon Max Cache mode shows the same gap for decode (measured: Cache keeps 54-75% of the HBM gain). |
| `ibeid2025aurora`, `reguly2023xeonmax` | bib; AU FT-local / AB (T1: peer-reviewed SC-W'23 version exists) | Xeon Max 9470C modes on Aurora; HBM-only bandwidth-bound HPC codes. Context for SNC4, which the thesis cannot run. |
| `asiminakis2026shambles` | T1 FT* (preprint) | On a 9468 in SNC4, Cache mode matched HBM-only for HPCG. Contrast with decode, which streams the whole model each token (Ch.3 Cache curve). |
| `zhao2023intelllama2` | T4 web page (vendor) | Vendor statement that Xeon Max lowers Llama 2 latency. A pointer only. |
| `chen2026memorybound`, `gholami2024memorywall` | bib / T3 AB | Decode is memory-bound. |
| `dettmers2022llmint8`, `xiao2023smoothquant`, `kurt2026quantization` | T3 AB / T3 metadata / bib | W8A8 format context. |

### Chapter 7 (hybrid placement): bandwidth aggregation vs fast-tier-first

Framing from T2: no verified paper measures concurrent HBM+DDR reads on Xeon Max in Flat mode. The thesis result is therefore a new measurement, not a replication. T2 also notes that the 9480's HBM:DDR peak ratio (about 5:1) is closer to BATMAN's 4× simulated case than to DDR/CXL pairs.

| Line of work | Key | Source, level | What it predicts or does | Position of the thesis |
| --- | --- | --- | --- | --- |
| Bandwidth aggregation | `agarwal2015bwaware` | T2 FT (simulated GPU) | Places pages in proportion to the pools' bandwidths so both serve requests at once. Assumes enough memory-level parallelism to saturate both pools. | Predicts a win at the bandwidth-share fraction. Its MLP assumption fails here: on a power-capped socket, cores moved to DDR take bandwidth from HBM (P1 E1). |
| Bandwidth aggregation | `chou2017batman` | T2 FT (simulation, fast tier 4×) | Caps the fast tier's share of accesses at its share of total bandwidth, in both cache and flat modes. Average gains about 10-11% in simulation. | The direct precedent. The thesis tests it on real hardware and finds ≤ 1-4% (raw) and -0.8% to -3.5% (engine) when the model fits. |
| Bandwidth aggregation, real SPR-class hardware | `sun2023cxl` (Caption) | T2 FT | Tunes the fraction of new pages sent to CXL; beats the best static split on Sapphire Rapids with DDR + CXL. | Same CPU generation, but the slow tier has its own link and controllers. The benefit appears when DDR saturates. |
| Bandwidth aggregation, model | `liu2026camp` (Camp) | T2 FT | Closed-form model of weighted-interleave ratios across DRAM-CXL; aggressive interleaving hurts latency-bound work. | Compare Camp's predicted best ratio with the engine's limits model (`E:tools/hybrid_limits.py`) in §7.6. |
| Bandwidth aggregation, Linux mechanism | `sehgal2024micronweighted` | T2 FT (vendor preprint) | Linux 6.9+ weighted interleave on Xeon 6 with DDR + CXL; the best weights shift with load. | Not available on CRESCO8: kernel 5.14, no `MPOL_WEIGHTED_INTERLEAVE` (`E:docs/campaign/hybrid-memory/LEDGER.md@5e14327:75`). The engine's row split and P1's per-chunk `mbind` (E3) are the substitutes. |
| Latency balancing | `vuppalapati2024colloid` | T2 slides only (re-check the body before a stronger claim) | Move traffic to the alternate tier only when the default tier's loaded latency exceeds it. | Consistent with the tie: loaded HBM latency (206 ns) stays below loaded DDR (366 ns) (`E:docs/concurrent-tier-bandwidth.md` §6.4), so Colloid would not move traffic. |
| Fast-tier-first | `maruf2023tpp` (TPP) | T2 FT; own AB | Promotes hot pages to the fast tier; its discussion leaves bandwidth-heavy placement in the slow tier open. | Matches the measured policy "HBM-only when it fits, weights first". |
| Fast-tier-first | `raybuck2021hemem` (HeMem) | T2 FT (accepted manuscript); supersedes my unverified note | User-level, sampling-based hot-to-DRAM tiering, compared with hardware-managed Optane Memory mode. | Parallels the Flat (explicit) vs Cache (hardware) comparison. |
| Fast-tier-first | `lee2023memtis` (Memtis) | T2 AB | Sizes the hot set to the fast tier's capacity; huge-page aware. | One sentence; relevant to 2 MiB weight mappings. |
| Fast-tier-first | `yan2019nimble`, `kim2021autotiering` | T2 AB / FT | Migration cost; AutoNUMA-era baseline. | Weights are static, so a one-time placement avoids migration. |
| Object-level placement | `dulloor2016xmem`, `liu2025soaralto` | T2 abstract + introduction / FT | Place per data structure, by access pattern or MLP-aware cost. | Closest to the engine's per-role arenas (weights vs K/V vs packed copy). |
| Partial-HBM placement on Xeon Max | `asiminakis2026shambles` | T1 FT* (preprint) | Most of all-HBM HPCG performance retained with a minority of the footprint in HBM. | Contrast: decode reads every weight byte each token, so the serial model governs (§7.2). |
| DRAM caches | `yu2017banshee`, `jevdjic2014unison`, `qureshi2012alloy` | T2 FT | DRAM caches spend bandwidth on tags and fills. | Predicts a weak Cache-mode comparator when the working set exceeds HBM (§5.3, block G). Do not claim Xeon Max uses the Alloy organisation (T2). |
| LLM tiering | `fang2025kvplacement`, `sheng2023flexgen`, `lee2024infinigen`, `gao2024cachedattention`, `lu2026thinfer`, `jang2026itme`, `jang2026hymcache` | bib (fang: AU FT-web, T4); T3 AB | KV or weight placement across GPU, CPU, disk or CXL. Fang is a GPU-class simulation. | T2 and T4: bandwidth-balancing has not been shown for CPU LLM inference, and no verified paper studies weights-vs-K/V placement across HBM and DDR on Xeon Max. |
| Tiered placement by access frequency | `song2024powerinfer`, `alizadeh2024flash` | T4 PFT / AB | Hot/cold placement across GPU/CPU or DRAM/flash. | Different tier pair, the same capacity logic. |

### Chapter 8 (prefill, context, concurrency)

| Key | Source, level | Use |
| --- | --- | --- |
| `patel2024splitwise` | T3 FT | Prefill and decode have different resource profiles. |
| `zhong2024distserve`, `agrawal2024sarathi`, `yu2022orca` | T3 AB / bib | Phase split and iteration-level batching. Background for the E6 design and the baseline concurrency results. |
| `jiang2025neo` | T4 AB | CPU-side attention over a host-resident KV cache; KV bandwidth on the CPU matters. |
| `liu2024kivi`, `hooper2024kvquant`, `he2024inferenceopt` | T3 AB / T4 PFT | KV quantisation; INT8 KV on CPUs, the engine's missing lever. |
| `cao2025moelightning` | T4 AB | Hierarchical roofline across tiers, related to the two-tier ceilings in §8.2. |
| `na2024llmcpu` | bib; AU FT-local | Batch-size and sequence-length trends on a 9468. |

### Chapter 9 (future work)

| Topic | Keys | Source, level |
| --- | --- | --- |
| MoE hot experts in HBM | `chen2025ktransformers`, `kamahori2025fiddler`, `cao2025moelightning`, `song2024powerinfer` (hot/cold by activation frequency); MoE-Infinity arXiv 2401.14361 | bib + T4 FT; T4 PFT; T4 AB; T4 PFT; own AB |
| Dynamic or weighted ratio | `sun2023cxl`, `liu2026camp`, `sehgal2024micronweighted` | T2 FT |
| CXL as the next tier | `jang2026itme`, `jang2026hymcache`, `tang2024cxlkv` | bib; T4 FT (workshop) |
| SNC4 | `ibeid2025aurora`, `na2024llmcpu`, `mccalpin2023bandwidth` | bib; T1 SL |

Not usable: the Hot Chips Sapphire Rapids talk, Meswani HPCA 2015 and Goglin MEMSYS 2016 were dropped by T1/T2 because their content is unverified. The AnandTech "48 outstanding misses" source cannot be verified (AU row 38).

---

## 9. Consistency check (flagged, not resolved)

| # | Quantity | Value A | Value B | Note |
| --- | --- | --- | --- | --- |
| 1 | HBM read per socket, 56 cores | 542 GB/s sweep, 553 counted (`T:03c:38-41`) | 569.1 [554.2-571.2] (`E:docs/concurrent-tier-bandwidth.md@5e14327` §3); 552 (`E:docs/hbm-roofline.md` §1); 572 and 587 single sockets (`H:docs/BANDWIDTH_CONFIGURATION_STUDY.md@3865c21`); 578.3 staggered | different harness, data content (zero vs random: 600.9 vs 565.8) and operating point (350 vs 362-363 W). The engine's limits model uses 569.1 |
| 2 | Figure value vs CSV | 541.86 GB/s at 56 cores (`T:figures/hw-characterisation/flat-read-scaling.tex:23`); text says 542 | 543.4 useful read (`H:data/processed/thesis/principal_memory.csv@3865c21`) | rounding/different selection |
| 3 | Idle / loaded latency | HBM 139 / 209 ns, DDR 116 / 373 ns (`T:03c:61-64`) | HBM 156 / 206 ns, DDR 132 / 366 ns (concurrent-tier-bandwidth §6.4) | different chase sizes/harness |
| 4 | Remote HBM, 56 cores | 46.5 GB/s (`T:03c:101-103`) | 50 GB/s (`E:docs/hbm-roofline.md` §1) | |
| 5 | Two sockets, local HBM | 1,159 (`T:03c:106-108`); 1,164 for 56/0 (`T:03c:147`) | 1,127.8 node A / 1,148.4 node B (P1 E4); 1,104 (roofline) | |
| 6 | Value of mixing tiers | Ch.3: "Using both tiers can increase aggregate throughput", 42/14 1,187 GB/s highest (`T:03c:110-113`) | P1: no split exceeds HBM-only; spread DDR cores +1-2% "at or below" reference (concurrent-tier-bandwidth §1, §3) | **substantive**: same question, different conclusions. **Status: being addressed in the Ch.3 revision** (Ch.3 is being edited to state non-additivity explicitly). Details:<br>- The 42/14 range 1,180-1,194 overlaps the 52/4 range 1,162-1,182 (`T:03c:141,144`; Ch.3 says so at `03c:112-113`).<br>- The 42/14 row is a **16 GiB pool** (`working_set_gib` 16.0 in `H:ranking.csv@3865c21`, row `s01_striped_h42`). The 56/0 row it is set against in the table is a 112 GiB pool (`T:03c:147`).<br>- The same-pool 56/0 control `s01_split_h56` (16 GiB) gives 1,162.8 [1,138.8-1,169.7] (same CSV).<br>- The 42/14 shard bound, 1,147, is below its own aggregate and below 1,159 local HBM (`T:03c:141`, `:135`). |
| 7 | 28+28 combined, one socket | 483.4 (`H:data/processed/thesis/concurrent_tiers.csv@3865c21`) | 501.1 (P1 E1); 490.7 (job 5904726, `E:LEDGER` Prior evidence) | |
| 8 | Uncore clock at 56 HBM cores | 1.54 GHz (`T:03c:54-55`) | 1.7 [1.5-1.9] GHz turbostat (concurrent-tier-bandwidth §6.2) | |
| 9 | Package power | ≈ 350 W (`T:03c:56`) | 362-363 W (hw-bench Nov search); 348-355 W (P1) | two operating points |
| 10 | Cache mode beyond HBM | 134 GB/s at 64 GiB, 82 at 128 GiB (`T:03c:166-169`) | 98 GB/s at 96 GB (`E:docs/hbm-roofline.md` §1); 191 GB/s STREAM traffic at 96 GiB (`B:results/tables/backend_selection/key_numbers.csv@8564696`); 174.5 triad at 96 GiB (`H:principal_memory.csv`) | different kernels (read vs triad vs counter traffic) |
| 11 | Number of Flat nodes | one (`T:03-cresco8-cluster.tex:183-185`; `T:02b-memory-subsystem.tex:269-270`; `07-thesis-methodology.tex:17-18`) | two, hbm13 and hbm14 (`E:LEDGER` P0; capacity study "2 Flat HBM nodes") | |
| 12 | Cache node in `cresco8_hbm` | "C8 skipped (no Cache-mode node in cresco8_hbm)" (`E:LEDGER` P4 row) | "Diagnostic 5950126 (8B 2S, hbm01 Cache mode)" (same ledger) | internal inconsistency |
| 13 | 70B INT8 weight size | 70.6 GB (`T:03b-platform-llm.tex:106`) | 73.85 GB per token gs64 incl. scales; 74.97 GB file; 79.4 GB gs32 (reference-numbers 1.02, 1.04; LEDGER manifest) | accounting convention |
| 14 | KV per token | BF16: 128 KiB (8B), 320 KiB (70B) (`T:03b:126-130`) | engine stores FP32: 256 / 640 KiB node plus BF16 copy (reference-numbers 1.07, 2.92) | capacity statements must use the engine's 3-arena cost |
| 15 | Energy measurability | RAPL root-only, energy out of scope (`07-thesis-methodology.tex:353-363`) | RAPL package+DRAM measured with `perf stat` (xengine §6; P1 §8); hw-bench pJ/B | |
| 16 | oneDNN INT8 M=1 | 0.471 → 0.713 T int-op/s (`T:03c:218-219`) | 236 / 358 GB/s × 2.04 op/B = 0.481 / 0.730 (derived from `E:docs/hbm-roofline.md` §1) | minor; different campaigns |
| 17 | HBM/DDR ratio | ≈ 2.1x useful read (`T:03c:38-39`) | decode 1.74x (8B 1S engine, xengine §7) | expected gap, explain in Ch.6 |
| 18 | Engine model range | README "1B to 8B" (`E:README.md@5e14327`) | 70B runs on develop (xengine-70b.md, P4) | stale README |
| 19 | 8B decode/TTFT across trees | 19 rows (reference-numbers §4, rows 4.01-4.19) | — | cite that table |
| 20 | P1 core clock | 1.64 vs 1.75 GHz (random vs zero) | cycles/56 gives 2.10 vs 2.17 GHz (`E:LEDGER` P1 job D) | ledger records it as unconfirmed |
| 21 | 70B 2S AMX TTFT at 2048, clean | ≈ 5.2 s (job 5962596) | 6.4-7.1 s (job 5950121, same engine) | open harness difference (`E:LEDGER`) |
| 22 | 70B HBM TTFT | 9.917 s at 2113, M=256 (5935580) | 5.603 s at 2113, M=1024 (5935864) | batch size, not a conflict; label M |
| 23 | Concurrent-vs-serial model, 70B 1S | +15-32% (`E:LEDGER` P4 row, before correction) | +19/+20/+14/+6% at 4096/32768/65536/131072 (after 27-Nov correction, `E:LEDGER@cb02da3`) | superseded |
| 24 | vLLM version | 0.34.0+cpu (xengine) | 0.30.0 (`B:docs/methodology.md@8564696`) | baselines not comparable across these |

---

## 10. Salvage list

### From `thesis/chapters/sections/07-thesis-methodology.tex` (unused)

| Lines | Content | Reuse | Change needed |
| --- | --- | --- | --- |
| 8-68 | RQ table and predictions | Appendix A of this plan only (not .tex) | RQ2/RQ3 match the measured question; drop vLLM-branch wording |
| 70-75 | vLLM tiered-KV branch as instrument | **drop** (settled decision) | — |
| 80-90 | Four evidence levels | Ch.5 §5.1 | keep |
| 92-115 | Primary contrast; three comparisons | Ch.5 §5.1 | drop or footnote the Platinum 8592+ comparison (no data in any repo) |
| 117-187 | Experimental sequence and figure | Ch.5 F5.1 | redraw: Stage 1 = Ch.3, Stage 2 = Ch.6, Stage 3 = Ch.7, Cache branch = Ch.6/7 comparator |
| 189-273 | Factor table, model selection, budget, Salaria citation | Ch.5 T5.1 | fill with §3 levels and the measured limits (24 h, 5 nodes) |
| 275-291 | Runtime and correctness controls | Ch.5 §5.4 | replace vLLM-branch text with engine gates (bitwise/statistical, HF gate) |
| 293-311 | Metrics and counters | Ch.5 §5.3-5.4 | add CAS 32 B calibration, AMX busy |
| 313-349 | Run protocol, statistics | Ch.5 §5.5 | keep; align with interleaved repetitions |
| 351-363 | Energy | Ch.5 §5.4 | **contradicted** by measured RAPL (§9 item 15): rewrite with Flat RAPL available, Cache node not |
| 365-421 | Threats to validity | Ch.5 T5.3 or Ch.9 §9.3 | add stall, power cap, mixed trees |
| 424-438 | When an implementation contribution is justified | **drop**; Ch.4 §4.1 gives the engine rationale | — |

### From `thesis/chapters/sections/01-hpc-and-clusters.tex` (unused)

| Lines | Content | Reuse |
| --- | --- | --- |
| 5-23 | What a cluster/node is; single-node scope | Ch.1 or Ch.3 (other team's call); one sentence of scope into Ch.5 §5.2 |
| 25-100 | Workstation-vs-cluster figure | optional, Ch.1; not needed by Ch.4-9 |
| 103-125 | How a cluster is used: batch scripts archive commands; the allocation is not the machine | Ch.5 §5.2 and §5.5 (exclusive node, archived environment) |
| 127-147 | Why HPC hardware differs | already covered by Ch.3; do not duplicate |

### From `thesis/appendices/a-reproducibility-checklist.tex`
- Sections "Configuration probes" (l.12), "Minimum platform record" (l.99), "Exposing HBM in Flat mode" (l.152): keep as the appendix; add engine knob list per campaign and the sha256 manifest of checkpoints (`E:LEDGER` Manifest).

---

## Appendix A (author's eyes only; NOT for .tex). Candidate research questions and contributions

**Candidate research questions**

| ID | Candidate question | Answered by |
| --- | --- | --- |
| cRQ1 | For models that fit in HBM, how much of the Ch.3 HBM/DDR bandwidth ratio does single-stream decode and prefill retain on Flat HBM, Flat DDR and Cache mode, on one and two sockets? | blocks A, A', B, L1, V1; F6.1-F6.4 |
| cRQ2 | Can concurrent reads from HBM and DDR exceed HBM-only bandwidth or decode throughput on a power-limited Xeon Max socket, and if not, why? | P1 study (F7.1), block D, §5 |
| cRQ3 | When weights and K/V exceed HBM, which placement (weights-first, K/V-first, serial layers, concurrent rows, Cache mode) minimises decode latency as context grows? | blocks C, E, F, G; F7.2-F7.5 |
| cRQ4 | How do context length and concurrency shift the bottleneck between weights, K/V and compute, and does the tier choice still matter for prefill? | blocks H, I, J, V3; F8.1-F8.3 (J depends on R1) |

**Candidate contributions**

| ID | Contribution | Supported by |
| --- | --- | --- |
| cC1 | A dependency-free CPU engine with verified, planner-owned HBM/DDR placement and a bitwise-invariant concurrent row split | Ch.4; `117cd0d`, `5c86d9d` |
| cC2 | A placement map (fits / weight spill / K/V spill × context) for Llama 3.1 8B and 70B on Xeon Max, with a calibrated limits model reproducing the planner and the measurements within 0.87-1.02 | Ch.7; jobs 5950120, 5935860, 5962577, 5962578, 5963869 |
| cC3 | Evidence that tier mixing does not add bandwidth on this power-capped socket (≤ 1-4%), with mechanism (power, clocks, DDR saturation) | P1 jobs; Ch.7.1 |
| cC4 | Identification of 2 MiB stripe aliasing in lockstep GEMV and a zero-cost stagger fix (+1.9% to +6.0% decode) | gemv-stagger.md; Ch.4.4 |
| cC5 | Cross-engine measurement showing NUMA-oblivious engines lose on HBM across sockets and stock vLLM never uses Flat HBM | xengine; Ch.6.3 |
| cC6 | (Conditional on block J or E6) concurrency results on Flat vs Cache | R1 decision |
