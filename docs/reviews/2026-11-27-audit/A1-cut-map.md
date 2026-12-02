# A1 Cut map: Chapters 1–3 (checkpoint, 2026-11-28)

Sources: `A0-build-audit.md` (baseline build), `A0-examiner-findings.md` (EX-*), `A0-hpc-findings.md` (HPC-*), `A0-copyedit-findings.md` (CE-*). Supervisor spot checks against hw-bench `3865c21`: `configs/theory.toml` (AVX-512 BF16 = 32 op/cycle), `docs/03_METHODS_AND_DATA.md` (privileged `sudo perf stat` on the Flat node since 2026-10-19), and `data/processed/bandwidth_search/ranking.csv` (single-socket 56-core HBM: s0 571, s1 587 GB/s).

## 1. Page budget

Baseline (clean build, 47 pp, body 37 pp): Ch.1 3 · Ch.2 17 · Ch.3 17. Words (prose + tables + captions, marker boxes excluded): Ch.1 ≈610 · Ch.2 ≈5,270 · Ch.3 ≈6,720.

| Chapter | Now | Target after A2 | Target words | After A4 / final | Notes |
|---|---|---|---|---|---|
| Ch.1 Introduction | 3 | ≈1.5 | ≈450 | 3–4 | It grows only when the RQ, contribution, scope and organisation placeholders are written after the experiments. |
| Ch.2 Background | 17 | ≈10 | ≈3,100 | ≈12.5 | Includes the new Related Work section (≈2.5 pp, A4). The core is cut harder than "11–12" to make room for it. |
| Ch.3 Hardware Characterisation | 17 | ≈11.5 | ≈3,900 | ≈11.5 | lstopo, the cluster facts and the Flat setup move to the appendix. A measured-ceilings synthesis table is added. |
| **Ch.1–3** | **37** | **≈23** | **≈7,450** | **≈27.5** | Leaves ≈47 pp for the remaining chapters of a 75 pp body. |
| Appendix A (reproducibility) | 0 (disabled) | ≈3–4 | — | — | Re-enabled. Not counted as body. Fixes the two undefined `\appref`s. |

Calibration is ≈440 words/page, plus fixed float cost. The 11 NOTE boxes (≈940 words, ≈2 pp) are deleted, as instructed. Every page estimate is checked by a rebuild in A3.

## 2. Global rules for all editors

- Delete every rendered `\info` NOTE box. Report its gist in the change summary; the supervisor writes the single dated `editorial-review.md` entry.
- `\unsure` REVIEW boxes are resolved as listed below.
- Keep the RQ, contribution, scope, organisation, abstract and title `\todo` placeholders verbatim. Convert any other `\todo` into a LaTeX `% TODO(...)` comment so it does not render, and report it.
- Remove nothing that carries an argument or a measured number unless this map says where it goes. Measured numbers change only where a decision below says so.
- Derived arithmetic (for example token bounds from measured ceilings) is allowed only if shown or traceable. Each derived number is listed in the change summary with its inputs.
- Labels: keep every label that is referenced anywhere. If labelled content is dropped, keep the label on the nearest surviving text and report it. Never rename a label.
- Use the canonical forms from CE §(d) style sheet: *KV state* for the concept and *KV cache* for the data structure, as the text already distinguishes them. Also: Flat/Cache mode; SNC4; Quadrant; HBM2e only in the spec table; GiB for hardware capacities, GB (10^9) for model payloads (HPC-18, EX-60). Use British -ise.
- Remove "next chapter" forward references for material now in §3.4–3.6 (EX-31).

## 3. Overlap resolutions

| Overlap | Verdict | Owner | Action |
|---|---|---|---|
| §2.5.2 HBM/DDR/modes vs §3.2.2–3.2.3 | Confirmed | §3.2 | §2.5.2 keeps ≈80 words: generic bandwidth/latency/capacity vocabulary, one sentence each on addressable vs hardware-cache configurations, and a pointer. Flat and Cache stay *defined* in Ch.2 (satisfies D4 of the Ch.2 review plan). |
| §2.5.3 NUMA vs §3.2.4 clustering/NUMA | Partial | §2.5.3 owns the mechanism (first touch, affinity vs policy). §3.2.4 owns Quadrant/SNC4, CPU-less HBM nodes and the node table. | Delete the binding recipe and cpuset duplicates (MEM:171-175, 277-289; CLUS:42-45). The `numactl` recipe goes to the appendix. |
| §2.6 requirements vs §3.5.2 fits-where | Partly rejected | Formulas in §2.6, numbers in Ch.3 | Trim §2.6 (table to 3 rows; budget equation to one sentence). Ch.3 cites `eq:kv-live-payload` instead of re-deriving it. |
| §2.7 Roofline vs §3.5.1/3.5.3/3.5.4/§3.7 | Confirmed | §2.7 definitions only; Ch.3 numbers only, and only measured ones | Drop the conceptual Roofline figure and its worked example (EX-24). Add a 3–4 sentence ceiling convention to §2.7: nominal vs measured, useful vs counted bytes (HPC-21). Ch.3 rebuilds its implications on measured ceilings (EX-48). §3.5.4 is folded into §3.6.1 (EX-52). |
| §2.2–2.4 textbook length | Confirmed | — | ≈2,160 → ≈1,250 words. §2.4 is dissolved: concurrency vs batch goes to §2.3 and precision decoupling to §2.2 (EX-17, decision D4 below). The lifetimes figure is dropped (EX-16). |
| §3.4 cluster details → appendix | Confirmed | Appendix A | Move partitions, QoS, time limits, Slurm, Lustre/NVMe/shm sizes, module versions and lstopo to the appendix. The body keeps three facts that change interpretation: shared nodes unless exclusive, mmap on Lustre, and the kernel settings. |

## 4. Section-by-section map

Key: K keep · C→N condense to ≈N words · M merge · A move to appendix · D drop · F fix.

### Ch.1 `00-introduction.tex` (E1): ≈610 → ≈450

| § | Action | Detail |
|---|---|---|
| 1.1 Motivation | C→360, F | Rebuild the tension on *measured* ceilings: 553 vs 261 GB/s counted per socket (≈2.1×), and HBM at 55% of the nominal 1 TB/s, cited to `tab:flat-memory-references`/§3.4. Nominal figures appear only parenthetically (EX-01, HPC-06). Mention that a decode-shaped M=1 projection gains only 1.43×/1.51× (§3.5). Keep the capacity tension (64 GiB HBM vs 512 GiB DDR per socket). Label the 70B worked example as an example (EX-05). Recast "the question this thesis addresses" as an open gap (EX-02). Fang is a simulation study (C4 audit). Na et al. used the 9468 (C4). Drop the uncited "larger memory than GPUs" claim or point it to §3.1 (EX-04). Delete NOTE INT-2. |
| 1.2 Objective | C→60 | One objective sentence. No scope variables (EX-06). |
| RQ/Contrib/Scope/Organisation | K | Placeholders untouched. |

### Ch.2 group A (E2): `01-theoretical-background.tex`, `00-llm-inference-foundations`, `00a-model-weights`, `00c-autoregressive-kv`, `00b-inference-engines`: ≈2,250 → ≈1,350

| § | Action | Detail |
|---|---|---|
| Ch.2 opener | C→40 | Name the thread: payload → traffic → tier (EX-10). |
| 2.1 Transformer computation | C→260 | Trim tokeniser and normalisation text (EX-12). The single owner of the persistent vs input-dependent split (CE-R14). Keep the figure, shorten its caption. REVIEW BG-1d: remove the box. Keep the current citation, but **flag** that pre-norm/RMSNorm needs a verified source (A4 adds Touvron 2023 / Zhang & Sennrich 2019 after verification). Delete NOTE BG-6. |
| 2.2 Model weights | C→380 | Delete 2.2.1 (duplicates 2.1; EX-11). 2.2.2 mmap vs copy → ≈110 (EX-13). 2.2.3 formats → ≈150. It becomes the single owner of bits/weight incl. metadata, Q8_0 = 8.5 bpw (HPC-12). Absorb precision decoupling from 2.4 (EX-17). Delete NOTE BG-1f. Resolve the llama.cpp key duplication: use `llamacpp2026` where a version matters and `llamacppproject2026` otherwise. |
| 2.3 Autoregressive inference and KV | C→560 | Drop the factorisation equation (EX-15). State the off-by-one once (CE-R13). Keep the KV-retains definitions and GQA formula. Keep the 4-term capacity taxonomy, but drop the toy example and `fig:inference-memory-lifetimes` (EX-16). Absorb "requests, sequences and execution batches" from 2.4 as a ≈120-word subsection (EX-17). Delete NOTE BG-2. |
| 2.4 Inference engines | **D as section** (D4) | Engine definition in 2 sentences, merged into the 2.3 subsection. Generic kernels/SIMD/threads text deleted. Timers/overhead text → §2.8 (CE-R18). "from-scratch C engine developed for this thesis" → "the engines used in this thesis" (EX-18). TODO BG-2 becomes a comment. Delete NOTE BG-1b and BG-2. |

### Ch.2 group B (E3): `01-cpu-memory-systems`, `04-performance-background`, `05-inference-metrics`: ≈2,900 → ≈1,750

| § | Action | Detail |
|---|---|---|
| 2.5.1 Caches, residency | C→140 | Keep file size, VM, allocation and RSS as distinct quantities (EX-19). |
| 2.5.2 HBM, DDR, modes | C→80 | See the overlap table. |
| 2.5.3 NUMA | C→190 | Owner of the mechanism. Delete NOTE BG-2. |
| 2.6 Memory requirements | C→320 | Table to 3 rows (Lifetime, Size drivers, Access; EX-21). Keep `eq:weight-payload` and `eq:kv-live-payload`. Budget equation → one sentence (EX-22). The GB/GiB convention stays here, and Ch.1 points to it. |
| 2.7 Performance models | C→520 | Drop the conceptual Roofline figure and worked numbers (EX-24). Keep the I and ridge equations, the "gap ≠ cause" caveat, 2m/s_W (2.7.2 →≈170, unsupported design-guidance sentences cut, EX-25) and Little's law (owner, ≈120). Add the ceiling convention (HPC-21, ≈70 words). Delete NOTE BG-3. |
| 2.8 Performance metrics | C→250 (D6) | 5-row table: TTFT, TPOT, TBT/ITL, E2E latency, prefill/decode throughput. Cite Agrawal only for TTFT/TPOT/TBT, and mark the rest "defined here" (EX-27). Use TBT as primary with ITL as an alias. Drop the vLLM streaming remark. This resolves REVIEW BG-1e. Delete NOTE BG-2. |
| 2.9 Related work (new) | — | Written in A4 (≈2.5 pp) from the verified literature. Not in A2. |

### Ch.3 new order (D5)

New order: 3.1 Processor · 3.2 Memory subsystem · 3.3 Platform configuration (02c+03 merged) · 3.4 Measured memory performance · 3.5 Measured projection Rooflines · 3.6 Implications for LLM inference (03b rebuilt) + measured-ceilings synthesis (EX-72, EX-48, EX-58).

### Ch.3 group A (E4): `02-xeon-max-processor`, `02b-memory-subsystem`: ≈2,800 → ≈1,650

| § | Action | Detail |
|---|---|---|
| 3.1 lead + 3.1.1 tiles | C→200 | SNC4 detail moved to 3.2.4. EDAC evidence → one clause (CE-R05). |
| 3.1.2 cores/caches | C→110 | Fill buffers/L2 queue stated once. The L2 queue (48) bounds prefetched streams (HPC-16). |
| 3.1.3 vector/matrix | C→150, F | **D3:** AVX-512 BF16 = 32 op/cycle (`vdpbf16ps`, hw-bench `configs/theory.toml@3865c21`, uops.info). 64 is the FP32 FMA rate (HPC-02). The runtime-dispatch claim is softened to "oneDNN dispatches BF16/INT8 GEMMs to AMX" with a citation or flag (EX-33). `arch_prctl` details deleted. |
| 3.1.4 clocks/peaks | C→200, F | Peaks at the 1.9 GHz base are *reference values*, not upper bounds. Measured effective clocks are 1.99–2.59 GHz (`principal_compute.csv@3865c21`; HPC-01, EX-32). The HBM row reads "quoted product figure (up to 1 TB/s)". The interface arithmetic (1,638 GB/s) is a labelled derivation (HPC-03). Delete the uncited negative claim (EX-34). Governor/SMT detail → manifest table. |
| 3.2 lead + 3.2.1 | C→180 | Drop the KNL aside and the novelty claim (EX-36). The three-path list becomes one sentence (EX-38). Published STREAM figures → §3.4.1 comparison (EX-37). |
| 3.2.2 modes | C→190 | Owner of the Flat/Cache/HBM-only definitions and `fig:hbm-modes`. HBM-only on DIMM-populated nodes requires removing DIMMs (HPC-05). The DAX step is scoped to the CRESCO8 Flat node, with details in the appendix (HPC-19). The Flat-vs-Cache design argument is deleted (EX-39). |
| 3.2.3 Cache mode | C→260, F | Lookup, miss fill and victim write-back are separate transactions, marked as the likely mechanism (HPC-13). Delete the "decode can stream from the HBM cache" prediction (EX-41, HPC-14). Counters paragraph → one clause + pointer to 3.3 (EX-42). |
| 3.2.4 clustering/NUMA | C→260 (D1) | Quadrant vs SNC4 mechanism. Node table for Flat/Quadrant: nodes 0,1 DDR+CPU, 2,3 HBM (HPC-23). Compact placement-policy table (bind/preferred/interleave/first touch; HPC-17). SNC4 status per D1. Binding recipe and cpuset → appendix. |

### Ch.3 group B (E5): `02c-sd650-v3-node`, `03-cresco8-cluster`, `02-experimental-platform.tex`, `appendices/a-reproducibility-checklist.tex`, `thesis.tex` (appendix lines only): ≈1,430 → ≈520 in body

| § | Action | Detail |
|---|---|---|
| Ch.3 opener | C→60 | Drop `goto2026aurorahpl`/Aurora filler (EX-35). Reflect the new section order. Delete NOTE INT-4. |
| 3.3 Platform configuration (new heading; 02c merged) | C→520 | Node, cooling and power in ≈80 words. Cluster and network in ≈80; cite or drop NDR200 (EX-46). Keep three consequences: shared nodes unless exclusive, mmap on Lustre, kernel settings. Recast protocol sentences as platform properties (EX-30). Counters: say which runs had privileged access — the Flat node has allowed `sudo perf stat` since 2026-10-19 (hw-bench `docs/03_METHODS_AND_DATA.md@3865c21`); unprivileged jobs see `perf_event_paranoid=2` (HPC-04, CE-R07). Manifest table ≤8 rows, with the Flat node as a second column. This resolves TODO INT-4 (date/probe from hw-bench) (EX-47). Delete the 29 September sentence. |
| Appendix A | A, enable | Receives the scheduler, storage and software facts, `fig:cresco8-lstopo`, the Flat-mode DAX setup and the `numactl` binding/verification recipe. Edit the intro sentence. Uncomment in `thesis.tex` with `\appendix`. |
| `02-experimental-platform.tex` | F | New `\input` order. Remove the `02c` input but keep the file (its content moves into 3.3). |

### Ch.3 group C (E6): `03b-platform-llm`, `03c-hardware-measurements`: ≈2,140 → ≈1,750

| § | Action | Detail |
|---|---|---|
| 3.4 lead (method) | C→110, F | A four-term definition list: useful / counted (controller) / lookup / fill bytes. Data-availability sentence with the hw-bench revision (EX-57). |
| 3.4.1 local Flat | C→280, F | **D2:** state the per-socket HBM ceiling convention. 553 GB/s counted (Oct, socket 0, 8 GiB) is the reference used for the ridges. The observed spread is 542–587 GB/s across campaigns and sockets, with sources (HPC-09, EX-54). Ratio 2.1 stated as counted (EX-53). Same-SKU comparison: McCalpin ISC23 555 read/700 Triad; Na (9468) 588; note the Triad gap (HPC-09/10). Link the uncore-clock/power paragraph to saturation (EX-56). The Little's law estimate from §3.5.4 is folded in here: own latencies, 33 lines/core measured, 58 needed for 1 TB/s at 209 ns > L2 queue 48 (EX-52, HPC-16). Note that DDR saturates at ≈28 cores (HPC-20). |
| 3.4.2 NUMA/capacity | C→260, F | State the non-additivity explicitly: 42/14 split = 1,187 vs 56/0 = 1,164 GB/s (+2%), with the power/uncore hypothesis flagged as a hypothesis (EX-55). Name the read kernel for remote HBM 46.5 GB/s. Give the derived UPI capacity as context, without adding new remote figures unless sourced (HPC-11). |
| 3.4.3 Cache working set | C→140 | Keep. Quote ≈85% hit at 16 GiB (HPC-14). |
| 3.5 projection Rooflines | C→240, F | "Register-only AMX tile ceiling" in the text and caption; oneDNN reaches 35%/31% at M=4096 (HPC-15). Do not re-derive AI/ridge. |
| 3.6 Implications (03b rebuilt) | C→650, F | Single ridge/ceiling set (measured, nominal in brackets): merge `tab:nominal-ridge` and `tab:token-bounds` into one table (EX-48, HPC-07/08). Fits-where: cite `eq:kv-live-payload` and fix 4-bit sizes per the D7 note. Closing synthesis table of measured platform limits: HBM/DDR GB/s, idle/loaded ns, ridges, local/remote, two-socket, Cache hit vs working set (EX-58). Delete NOTE INT-4. `utilization` → `utilisation`. |

## 5. Decisions for the author

| ID | Question | Recommendation |
|---|---|---|
| D1 | SNC4: Ch.3 spends ≈490 words on SNC4, but every node measured is Quadrant. Will an SNC4 node be requested? | If not planned: condense to ≈150 words (mechanism + the Ibeid/Na finding) and state that SNC4 is outside the measured configurations. |
| D2 | Which per-socket HBM figure is "the ceiling"? Oct counted 553 (s0, 8 GiB), Nov single-socket 571 (s0) / 587 (s1), two-socket 1,159–1,164. | Keep 553 as the reference, because the ridges and Rooflines use counted bytes from the same campaign. State the 542–587 spread and its sources. |
| D3 | AVX-512 BF16 rate: thesis `02-xeon:147-149` says 64 op/cycle citing Intel Arch Day 2021; hw-bench `theory.toml@3865c21` uses 32 (uops.info + chain sweep). | Use 32 for `vdpbf16ps`; 64 is the AVX-512 FP32 FMA rate. Re-check the Intel slide in A4. |
| D4 | Dissolve §2.4 "Inference engines" as a section (content merged into §2.2/§2.3; the engine chapter will own engine design). | Yes. |
| D5 | Reorder Ch.3 so implications follow measurements, and merge §3.3 node into §3.4 cluster. | Yes. |
| D6 | §2.8 metrics: condense in place (≈250 words), or move to a future methodology chapter? | Condense in place now. Revisit once Workstream B's plan is accepted. |
| D7 | Model payload table: the 4-bit row says 4.9 GB (arithmetic gives 4.82 at 4.8 bpw), and the INT8 row omits scales. | Name the formats (Q8_0 8.5 bpw; Q4_K_M with its bpw from the pinned llama.cpp source) and recompute. An editor flags any figure it cannot source, and it stays as-is until A4. |

## 6. Citation fixes applied during A2 (from `docs/literature/parts/existing-citations-audit.md`)

Editors fix attribution in their own files. They add no new keys; new or updated keys come in A4.

| File:line | Fix |
|---|---|
| `00-introduction:19` | `na2024llmcpu` supports AMX/BF16, core count, batch and memory/clustering modes only. Narrow the sentence (E1). |
| `01-cpu-memory-systems:40` | HBM-vs-DDR latency claim: cite `ibeid2025aurora`, not `intelmaxoverview` (E3). |
| `04-performance-background:262` | `na2024llmcpu` supports only the qualitative prefill/decode split. The m FLOP/byte estimate is the thesis's own derivation (E3). |
| `05-inference-metrics:103` | `vllm2026` does not support the TPOT/ITL claim. Drop the vLLM remark (already in the map) (E3). |
| `02-xeon-max-processor:28,113,125,132` | "14 cores per tile" and "two channels per controller" rest on `nassif2022sapphire` and the observed EDAC/lscpu topology, not `intelmaxoverview`/`lp1738`. "Non-inclusive LLC": remove `intelmaxoverview`, flag for a source. "48 outstanding misses": source unverifiable (dead AnandTech URL). Keep 16 fill buffers, flag 48 for A4 (E4). |
| `03b-platform-llm:29` | Drop `na2024llmcpu` from the m FLOP/byte sentence (E6). |
| `02c-sd650-v3-node:11,22` | `lp1603` describes node power meters only. CRESCO8 restricting them is an own observation, so say so (E5). |
| `03-cresco8-cluster:10,52` | `cresco8doc` node counts are inconsistent within the source (760/17/15 vs 754/14/14). Report counts as "about" with the observed-date, or flag. Lustre 6.9 PB / 90% / `/lpor1` are not in the doc: in the appendix they become "observed on <date>" (from hw-bench platform records if present) or are dropped (E5). |
| `02b-memory-subsystem:293` | `lp1738` "doubled": say "about 2× in Lenovo's Flat/Quadrant measurement (relative scale)" (E4). |
| D7 | `llamacpp2026` quantize README gives Q4_K_M = 4.89 bpw. Use 4.89 for both rows: 8B ≈ 4.91 GB, 70B ≈ 43.1 GB, from the parameter counts already in the text. Recompute derived bounds accordingly (E6). |

Metadata-only fixes (`shen2023efficientcpu` author order, `intelmaxoverview` year/author, `peng2017` sixth author, `fang2025kvplacement` → IEEE CAL, `reguly2023xeonmax` → SC'23-W, `goto2026aurorahpl` v2 title) are done in A4 on `references.bib`.

## 7. Additional decisions raised by Workstream B (`docs/planning/future-chapters-plan.md` §6, §9)

| ID | Question | Recommendation |
|---|---|---|
| D8 | Number of Flat-mode nodes: the thesis says one (`03-cresco8-cluster:183-185`, `02b:269-270`), but the engine ledger and capacity study use two (hbm13, hbm14). | Use what the platform records show. E5 states "two Flat-mode nodes (hbm13, hbm14)" only if the hw-bench/engine records name both with probe dates. Otherwise keep "one" and flag. |
| D9 | Concurrency: the engine is single-request (the batched-decode gate failed, job 5875687). How should the thesis treat concurrency? | Not a Ch.1–3 edit. Decide before the experiments: (a) N independent processes per socket plus baselines, (b) single-stream for the engine with concurrency via baselines only, or (c) implement batched decode. The plan recommends (a). |
