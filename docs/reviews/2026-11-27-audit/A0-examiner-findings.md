# A0 Examiner findings: Chapters 1-3

Read-only audit of `thesis/chapters/00-introduction.tex`, `01-theoretical-background.tex` and `02-experimental-platform.tex` with their `\input` sections, against the four hard constraints in the brief.

Method and caveats.
- The `.tex` sources are authoritative. `thesis/thesis.pdf` is dated 11 October and was not used. No PDF tooling is installed, so I did not use the rendered pages.
- Word counts are prose words only. The script strips comments, markers, TikZ, tables, equations and figure environments. Page equivalents use roughly 420 prose words per page, 0.35-0.5 page per figure and about 0.3 page per table.
- I extracted the local PDFs of Na et al. and Ibeid et al. and checked the figures quoted in §3.2.1 and §3.2.4 against them. They hold: 588/233.8 GB/s on the 9468; 680-840/235-245 GB/s on the 9470C; idle latencies 134.9/112.9 ns; SNC4-Flat gives the highest STREAM figure; Na observes SNC4 degradation from remote accesses.
- I recomputed every derived number in §3.1.4, §3.5 and §3.6-3.7 (peaks, ridges, KV bytes, token bounds, Little's law lines, measured ridges). All are arithmetically correct except the 4-bit 8B weight size (EX-51).
- I did not re-derive the raw benchmark numbers in §3.6-3.7. Their only source is the HW Bench repository (`hwbench2026`).

Mapping from rendered section numbers to files. File numbering is not sequential; the chapter files fix the order.

| Rendered | File |
|---|---|
| 2.1 | `00-llm-inference-foundations` |
| 2.2 | `00a-model-weights` |
| 2.3 | `00c-autoregressive-kv` |
| 2.4 | `00b-inference-engines` |
| 2.5 | `01-cpu-memory-systems` |
| 2.6 and 2.7 | `04-performance-background`, split at line 99 |
| 2.8 | `05-inference-metrics` |
| 3.1 | `02-xeon-max-processor` |
| 3.2 | `02b-memory-subsystem` |
| 3.3 | `02c-sd650-v3-node` |
| 3.4 | `03-cresco8-cluster` |
| 3.5 | `03b-platform-llm` |
| 3.6 and 3.7 | `03c-hardware-measurements`, split at line 189 |

`01-hpc-and-clusters.tex` and `07-thesis-methodology.tex` exist but are not included. The methodology file is a natural home for several pieces of design material that currently sit in Ch.3.

---

## (a) Section map

Prose words exclude tables, figures, equations and markers. Verdict key: K = keep, C = condense, M = merge or move, D = drop.

| § | Title | File | Lines | Words | Role in the argument | Verdict |
|---|---|---|---|---|---|---|
| 1.1 | Motivation | 00-introduction | 4-79 | 504 | Causal motivation: decode is bandwidth-bound, HBM is fast but small, weights and KV compete | C and fix numbers (EX-01) |
| 1.2 | Objective and scope | 00-introduction | 80-111 | 112 | Objective paragraph plus RQ/contribution/scope placeholders | K placeholders; C objective |
| 1.3 | Thesis organisation | 00-introduction | 112-116 | 2 | Placeholder | K |
| 2 | Background (intro) | 01-theoretical-background | 1-10 | ~80 | Chapter roadmap | K |
| 2.1 | Transformer computation | 00-llm-inference-foundations | 2-84 | 312 | Defines tokens, KV state and the learned-versus-input-dependent split | C |
| 2.2 | Model weights | 00a-model-weights | 1-97 | 659 | Weights versus activations, loading, numeric formats | C |
| 2.2.1 | Parameters and activations | | 4-34 | 180 | Repeats the last paragraph of 2.1 | M into 2.1 |
| 2.2.2 | Files to runtime tensors | | 35-57 | 196 | mmap versus copy; packing; page locality | C |
| 2.2.3 | Repeated use, representation | | 58-97 | 275 | Why weights stream; FP/BF16/quantisation | C |
| 2.3 | Autoregressive inference and KV | 00c-autoregressive-kv | 1-130 | 826 | Prefill/decode; KV payload; GQA; paged storage | C |
| 2.3.1 | Prefill and decode | | 4-34 | 209 | Needed | C |
| 2.3.2 | What the cache retains | | 35-67 | 296 | Needed for the KV-size formula | K, trim |
| 2.3.3 | Logical history and physical storage | | 68-130 | 314 + fig | Four-term taxonomy, toy example, figure | C; drop figure |
| 2.4 | Inference engines and CPU execution | 00b-inference-engines | 1-100 | 571 | Concurrency versus batch; kernel and precision vocabulary | M into 2.3 and 2.7 |
| 2.5 | CPU memory systems | 01-cpu-memory-systems | 1-97 | 710 | Cache, residency, tiers, NUMA vocabulary | C |
| 2.5.1 | Caches, residency | | 4-31 | 247 | Generic, plus the RSS point | C |
| 2.5.2 | HBM, DDR and memory modes | | 32-57 | 204 | Duplicates 3.2 | C (EX-31) |
| 2.5.3 | Sockets, NUMA, locality | | 58-97 | 254 | Generic NUMA mechanism, first touch | K as the owner |
| 2.6 | Memory requirements | 04-performance-background | 1-98 | 388 + tab + 3 eq | Capacity formulas | C |
| 2.7 | Performance models | 04-performance-background | 99-326 | 867 + fig | Roofline, reuse, Little's law | C; drop figure |
| 2.7.1 | Reading a Roofline plot | | 129-266 | 342 | Defines I and the ridge | C |
| 2.7.2 | Reuse and access traffic | | 267-301 | 276 | Defines 2m/s_W | C |
| 2.7.3 | Bandwidth requires concurrency | | 302-326 | 140 | Little's law | K |
| 2.8 | Performance metrics | 05-inference-metrics | 5-132 | 270 + tab | TTFT/TPOT and so on | C or M to methodology |
| 3 | Hardware Characterisation (intro) | 02-experimental-platform | 1-33 | 122 | Chapter roadmap | K, fix |
| 3.1 | Xeon CPU Max 9480 | 02-xeon-max-processor | 5-237 | 942 + fig + tab | Nominal specs | K, C |
| 3.1.1 | Tiles, mesh, locality | | 19-116 | 204 + fig | Origin of NUMA domains | K |
| 3.1.2 | Cores and caches | | 117-137 | 174 | Fill buffers, LLC | K |
| 3.1.3 | Vector and matrix ISA | | 138-165 | 238 | AMX | C |
| 3.1.4 | Clocks, threads, nominal peaks | | 166-237 | 212 + tab | Nominal peaks | K, fix |
| 3.2 | Memory subsystem | 02b-memory-subsystem | 5-297 | 1669 + fig | HBM/DDR, modes, Cache, SNC | C by about 40% |
| 3.2.1 | Two tiers, three paths | | 20-54 | 249 | Tier trade-off, literature STREAM | C |
| 3.2.2 | HBM memory modes | | 55-191 | 307 + fig | Flat/Cache definition | K, C |
| 3.2.3 | Cache mode in detail | | 192-245 | 485 | Direct-mapped, mechanics | C |
| 3.2.4 | Clustering and NUMA | | 246-297 | 487 | Quad versus SNC4; Flat binding; cgroup | C; M part to methodology |
| 3.3 | SD650 V3 node | 02c-sd650-v3-node | 5-28 | 190 | Chassis, cooling, power telemetry | M into 3.4 |
| 3.4 | CRESCO8 | 03-cresco8-cluster | 5-203 | 892 + tab + fig | Cluster and observed config | C; M detail to appendix |
| 3.4.1 | Scheduler | | 25-46 | 184 | Partitions, QoS, cgroups | M to appendix |
| 3.4.2 | Storage and staging | | 47-67 | 180 | Lustre, NVMe, mmap rationale | C |
| 3.4.3 | Software | | 68-80 | 105 | Versions | M to appendix |
| 3.4.4 | Observed configuration | | 81-203 | 146 + tab + fig + 106 | Manifest table and Flat node | K table; fold Flat paragraph in |
| 3.5 | What the platform implies | 03b-platform-llm | 5-215 | 788 + 2 tab + eq | Nominal ridge, capacity, token bounds | Reorder and rebuild on measured numbers |
| 3.5.1 | Where inference sits on the Roofline | | 19-71 | 207 | Nominal ridges | M with 3.7 |
| 3.5.2 | What fits where | | 72-135 | 189 + tab | Weights and KV against HBM | K, fix |
| 3.5.3 | Upper bounds on decode throughput | | 136-195 | 165 + tab | Token-rate ceilings | Rebuild on measured |
| 3.5.4 | Concurrency to reach the bandwidth | | 196-215 | 183 | Little's law estimate | M into 3.6.1 |
| 3.6 | Measured memory performance | 03c-hardware-measurements | 5-188 | 795 + 2 fig + 2 tab | Core measured evidence | K, C, add synthesis |
| 3.6.1 | Local Flat bandwidth and latency | | 33-97 | 256 | | K |
| 3.6.2 | NUMA locality and capacity trade-off | | 98-161 | 224 | | K, reframe |
| 3.6.3 | Cache working-set sensitivity | | 162-188 | 140 | | K |
| 3.7 | Measured projection Rooflines | | 189-238 | 322 + fig | Compute-bound versus memory-bound evidence | K |

---

## (b) Findings table

Severity: critical = breaks a hard constraint or the central argument; major = needs fixing before submission or costs more than 100 words; minor = polish. Savings are approximate prose words. Items whose action is "fix" save nothing.

### Chapter 1

| ID | file:lines | § | Sev | Cat | Finding | Action | Words saved |
|---|---|---|---|---|---|---|---|
| EX-01 | 00-intro:39-47 | 1.1 | critical | flow, unsupported-claim | The core tension is stated with nominal figures: 1 TB/s HBM against 307.2 GB/s DDR5, "ratio about 3.3", cited to `tab:token-bounds`. That table has no ratio; the ratio is only implied in 03b:156-157. Ch.3 measures 553 GB/s HBM and 261 GB/s DDR (counted, 56 cores, 8 GiB) and a ratio of 2.1 (03c:36-43, tab at 03c:82). HBM reaches 55% of nominal (03c:40-42) and DDR 85% (my arithmetic: 261/307.2). A decode-shaped oneDNN M=1 projection gains only 1.43x (BF16) and 1.51x (INT8) from HBM (03c:216-220). The paragraph then says the question "is not settled by nominal figures" (l.49-50), which undercuts its own premise. | Rewrite the tension on the measured ceilings: "about 2x streaming bandwidth (553 against 261 GB/s) for one eighth of the capacity", cited to §3.6.1. Keep nominal figures only in a parenthesis. Fix the citation to point at `tab:flat-memory-references` and `tab:xeon-max-peaks`. | 0 (rewrite) |
| EX-02 | 00-intro:59-62 | 1.1 | minor | presupposes-results | "How the hardware modes and the software placement ... affect inference latency and throughput ... is the question this thesis addresses" is the research question in prose. The RQ section is a deliberate TODO, so the same content should not be fixed here. | Reword as a gap ("This leaves open ...") and drop "the question this thesis addresses". Any "no prior study" claim needs a source. | 0 |
| EX-03 | 00-intro:49-58 | 1.1 | major | unsupported-claim | The related-work claims rest on abstract-only checks (admitted in the INT-2 note, l.73-77). `fang2025kvplacement` is a simulation study (bib note) and the text does not say so. The `na2024llmcpu` check was on an abstract. | Full-text check of the five sources. Add "simulation-based" for Fang. Then delete the INT-2 note. | 0 |
| EX-04 | 00-intro:14-16 | 1.1 | minor | unsupported-claim | "CPUs ... support larger memory sizes than most GPUs" has no citation. "Dedicated matrix accelerators" has no citation. | Cite a spec (Intel, Ch.3) or drop. Point to §3.1.3 for AMX. | 15 |
| EX-05 | 00-intro:43-47 | 1.1 | minor | presupposes-results | The worked example (70B at 4-bit plus sixteen 8k contexts) fixes a model and workload before D6 (models) is decided. It rests on the GGUF 4.8 bits/weight figure (EX-23). It is a computation, not a result. | Keep but label "for example, Llama 3.1 70B at 4.8 bits/weight". Do not let it migrate into the scope. | 0 |
| EX-06 | 00-intro:6-12 and 83-95 | 1.1, 1.2 | minor | earns-place | The weights-versus-KV distinction is told three times: motivation l.6-12, objective l.87-92 and Background §2.1-2.3. The objective paragraph (112 words) also previews scope variables ("prompt length ... batching"). | Cut the objective paragraph to about 50 words, or fold it into the motivation closing. Do not add scope content. | 60 |
| EX-07 | 00-intro:1-116 | 1 | minor | flow | The chapter is about 1.5 pages. The 3-4 page target is met only after the placeholders are written. No cut is needed. After 1.1 is repaired the author must add problem framing, the engine-neutral RQ and contributions. | Do not shorten Ch.1 to hit the page budget. | 0 |

### Chapter 2

| ID | file:lines | § | Sev | Cat | Finding | Action | Words saved |
|---|---|---|---|---|---|---|---|
| EX-10 | 01-theor:4-10, 12-18 | 2 | major | flow | The chapter's reading order delays any memory content until §2.5. 2.1-2.4 total about 2,370 words (about 6 pages incl. figures) before HBM, bandwidth or the Roofline appear. The Intro promises a memory-centred argument. | Compress 2.1-2.4 to about 1,300 words (EX-11 to EX-17). Add one sentence to the chapter intro naming the thread: payload, then traffic, then tier. | see below |
| EX-11 | 00-found:64-73 and 00a:6-33 | 2.1, 2.2.1 | major | overlap | The paragraph "W matrices persistent, X,Q,K,V,A input-dependent" (00-found:68-73) is repeated by §2.2.1 and its `Y=XW` equation, including "W_K, W_V are weights; K, V are computed". Same point, same notation, two places. | Delete 00-found:68-73 and keep §2.2.1, or merge 2.2.1 into 2.1 and delete the subsection. | 110 |
| EX-12 | 00-found:5-26 | 2.1 | minor | earns-place | Tokeniser and token-count discussion (l.5-12), normalisation and residual (l.17-20) is textbook for an HPC Master's reader. | Condense to about 150 words and keep the figure. | 80 |
| EX-13 | 00a:35-57 | 2.2.2 | minor | earns-place | mmap versus copy is needed (3.4.2 relies on it). The two-sentence "pack" and "peak loader memory" detail is not used later. | Condense to about 120 words. | 70 |
| EX-14 | 00a:75-85 | 2.2.3 | minor | earns-place | FP32/FP16/BF16 byte sizes and the generic quantisation primer are known to this reader. The one needed fact is that 4-bit formats cost about 4.8 bits/weight with metadata, which is stated in 3.5.2. | Condense to about 130 words. Move the "4.8 bits/weight" definition here as the single owner. | 100 |
| EX-15 | 00c:6-33 | 2.3.1 | minor | earns-place | The autoregressive factorisation equation (l.8-13, never referenced elsewhere) and the sampling paragraph add nothing for the memory argument. | Drop the equation and shorten to the prefill/decode and O-1 point. | 70 |
| EX-16 | 00c:80-113 | 2.3.3 | major | earns-place | The four-term taxonomy (populated, occupied, reserved, resident) is useful. The 17-position, 100-block example and the full figure `fig:inference-memory-lifetimes` (six-slot toy pool, about 0.35 page) repeat it visually. The figure's caption itself says it is schematic. | Drop the example and the figure, or the example and keep the figure. Keep the taxonomy and the residency definition (cited at 01-cpu:26). | 120 + 0.35 page |
| EX-17 | 00b:1-100 | 2.4 | major | earns-place | The whole section is generic: engine definition (l.4-11), SIMD and threads (l.58-66), "phase timers do not reveal kernels" (l.74-80). The two items later chapters use are (i) concurrency versus execution batch (l.28-46) and (ii) precision decoupling (l.68-72). A from-scratch C engine chapter will redefine the rest. | Merge (i) into §2.3 as "Concurrency and batching" and (ii) into §2.2.3. Reduce the engine definition to 2 sentences. Delete 2.4 as a section. | 320 |
| EX-18 | 00b:13-20 | 2.4 | minor | presupposes-results | "the from-scratch C engine developed for this thesis" claims a contribution that does not yet exist. Consistent with decision D2 but premature in the Background. | Say "the engines used in this thesis" until the engine chapter exists. | 0 |
| EX-19 | 01-cpu:4-31 | 2.5.1 | minor | earns-place | The first two paragraphs are standard architecture (virtual address, cache hit, writeback). The unique content is l.23-30 (file size, VM, allocation and RSS are different quantities). | Condense to about 140 words. | 100 |
| EX-20 | 01-cpu:42-48 and 04:115-127 | 2.5.2, 2.7 | minor | overlap | Bandwidth, latency and capacity are defined at 01-cpu:42-48. Compute throughput versus tokens/s is defined at 04:115-120. These are one family of definitions in two sections. | Move the compute-throughput definition next to the bandwidth definitions, or merge both into 2.7's opening. | 40 |
| EX-21 | 04:9-39 | 2.6 | minor | overlap | `tab:inference-data` (6 rows) restates 2.2, 2.3 and 2.6. Rows Origin, Modification and Sharing duplicate 2.2.1/2.3.3 prose. Only Lifetime, Size drivers and Access carry new information. | Cut rows to three. | 90 + 0.1 page |
| EX-22 | 04:41-97 | 2.6 | minor | earns-place | Three numbered equations are never referenced elsewhere (`eq:weight-payload`, `eq:kv-live-payload`, `eq:inference-allocation-budget`). §3.5.2 re-derives 2·L·n_KV·d_h·s bytes in words rather than citing Eq. 2.x. | Reference `eq:kv-live-payload` in §3.5.2. Merge the budget equation into one sentence (it adds only the term list). | 80 |
| EX-23 | 04:99-113 | 2.7 | minor | marker | Rendered NOTE (BG-3) is a changelog of renumbered sections. | Delete (see markers table). | 110 (marker) |
| EX-24 | 04:132-243 | 2.7.1 | major | earns-place, overlap | The Roofline is explained from scratch with an illustrative full-width TikZ plot (ceilings 100 GB/s / 1,000 GFLOP/s, "not a measurement of the thesis platform"). A Master's HPC reader knows the model. §3.5.1 (nominal ridges), §3.7 (measured Roofline figure with the same definitions, 03c:199-204) and Fig. `fig:measured-projection-rooflines` already teach it with real data. | Drop the conceptual figure and its worked numbers (l.168-251). Keep the arithmetic-intensity and Roofline equations, the ridge definition and the "gap does not identify the cause" caveat (about 170 words in total). | 170 + 0.45 page |
| EX-25 | 04:267-300 | 2.7.2 | minor | unsupported-claim | The last paragraph (l.291-300) states design guidance with no support: "a single bandwidth ceiling cannot simply be applied to the sum of tiers' capacities", "a benefit must cover these costs". These are plausible but are decisions for the experimental design. | Condense to about 150 words total; keep the 2m/s_W derivation. | 100 |
| EX-26 | 05:5-132 | 2.8 | major | earns-place, flow | Metrics are defined in Background but used only by later chapters that do not exist. The table (8 rows) and the TPOT equation take about 0.55 page. "Model loading time" and the three throughput rows describe measurements of the thesis's own engine and presuppose the methodology. | Condense to a 5-row table (TTFT, TPOT/ITL, E2E, prefill throughput, decode/output throughput) of about 150 words, or move to `07-thesis-methodology` §Metrics (the unbuilt file already has a "Metrics and explanatory measurements" subsection). | 120 + 0.2 page |
| EX-27 | 05:10 and 13-20 | 2.8 | major | unsupported-claim | The whole table is cited to `agrawal2025evaluating`. The REVIEW box concedes that paper defines TTFT, TPOT and TBT only, not model loading time or the throughput rows. A reader will take every row as sourced. | Move the citation to the rows it supports; mark the rest "defined here". Rename ITL/TBT consistently (see markers). | 0 |
| EX-28 | 00-found:36-49 | 2.1 | minor | unsupported-claim | The pre-norm layer figure (Fig. `fig:transformer-overview` panel b) is cited to a source file (`metallamamodel2026`), not a paper. | See marker BG-1d. | 0 |

### Chapter 3

| ID | file:lines | § | Sev | Cat | Finding | Action | Words saved |
|---|---|---|---|---|---|---|---|
| EX-30 | 02-exp:7-8 and 02b:51-56 | 3 | major | presupposes-results | Several sentences presuppose the experimental design and scope, which are placeholders: "Flat and Cache configurations used in the experiments" (02-exp:7-8); "This thesis uses only the HBM nodes" (03:13); "one reason the experiments stay within one node" (03:22-23); "Every measurement in this thesis uses an exclusive allocation" (03:41); "Models are therefore staged ... recorded with each result" (03:62-66); "Flat-mode placement experiments run on this node" (03:191); "energy per token is outside the scope of the measurements" (02c:26-28); "does not arise for the experiments" (02b:288-289); "a valid Flat experiment reads numactl" (02b:280-283); "weights of any model studied here" (02-xeon:127-129). | Reword each as a property of the platform ("on CRESCO8 the HBM nodes can be allocated exclusively"). Move protocol statements (exclusive allocation, staging, numactl recipe, `--no-mmap`) to `07-thesis-methodology` or the appendix. | 150 |
| EX-31 | 02-xeon:188-189, 02b:52-53, 02b:217-218, 02b:243-244 | 3.1.4, 3.2 | minor | flow | Four stale cross-references say "the next chapter" for measurements that are now in §3.6-3.7 of the same chapter. | Replace with `\secref{sec:measured-memory}`. | 0 |
| EX-32 | 02-xeon:169-173 and 183-186; 03c:192-198 | 3.1.4, 3.7 | major | unsupported-claim | The text says dense AVX-512/AMX code runs below base frequency and that peaks at the base frequency are "an upper bound ... not a prediction"; `tab:xeon-max-peaks` says its rates "are upper bounds". Neither claim has a citation. §3.7 then reports native AMX BF16 of 112.95 TFLOP/s (above the 108.9 table value) at 1.99 GHz, above the 1.9 GHz base. | Define the table as "reference peak at 1.9 GHz base", not an upper bound. State the measured sustained AMX clock and cite Intel for AVX-512 licence behaviour or delete the claim. | 20 |
| EX-33 | 02-xeon:154-164 | 3.1.3 | major | unsupported-claim | "oneDNN, PyTorch and the CPU backends of llama.cpp and vLLM dispatch BF16 and INT8 GEMMs to [AMX]" and "the inference runtimes make the request themselves" have no citation. They also pre-empt the baseline engines' configuration (llama.cpp's AMX path covers specific quantisation formats only). | Cite oneDNN and runtime docs, or soften to "oneDNN dispatches to AMX". Move `arch_prctl` details to the engine chapter. | 60 |
| EX-34 | 02-xeon:185-186 | 3.1.4 | minor | unsupported-claim | "Intel does not publish a channel-level HBM figure" is a negative claim with a single manual as source. | Delete or cite the exact page. | 12 |
| EX-35 | 02-exp:5-6 | 3 | minor | earns-place | "has also been studied on Aurora [ibeid, goto]" is filler; `goto2026aurorahpl` is cited nowhere else, and Ibeid is cited in the Intro. | Delete the sentence. | 20 |
| EX-36 | 02b:8-18 | 3.2 | minor | unsupported-claim | "What is new for inference is that the tier is attached to cores with AMX" is a novelty claim with no source. The Knights Landing aside adds no argument. | Drop both sentences. | 55 |
| EX-37 | 02b:42-53 | 3.2.1 | minor | earns-place | The paragraph on published STREAM figures (9468/9470C) is placed before the thesis's own numbers and ends on a forward pointer. It is calibration, not tier description. The 588 GB/s and 680-840 GB/s figures show that 553 GB/s on the 9480 is below both. | Move to §3.6.1 as a one-line comparison against the measured 542-553 GB/s. | 20 |
| EX-38 | 02b:31-44 | 3.2.1 | minor | earns-place | The three-path bullet list ("every result must name the access path") is protocol language and a rule for later chapters. | Condense to one sentence. | 70 |
| EX-39 | 02b:185-190 | 3.2.2 | minor | presupposes-results | "For comparing the two tiers, Flat mode is the strongest design ... A Flat-versus-Cache comparison answers a different question" is experimental-design argument in the platform chapter. | Move to methodology or delete. | 60 |
| EX-40 | 02b:168-176 vs 277-289 | 3.2.2, 3.2.4 | major | overlap | "Flat mode needs numactl/libnuma/mbind and verified residency" appears at 02b:171-174 and again at 02b:277-283. The DAX conversion is also in the appendix (`app:flat-mode-setup`). Four places cover first touch and binding: 02b:171-174, 02b:277-289, 03:58-66 and 01-cpu:70-80. | 2.5.3 owns the mechanism. 3.2.2 keeps one definition line. Move 02b:277-289 to methodology or appendix. | 170 |
| EX-41 | 02b:228-236 | 3.2.3 | major | presupposes-results | "After warm-up, decode can stream those weights from the HBM cache" is a prediction. Ch.3's own measurement shows 92% hit at 8 GiB and large conflict variance (03c:165-187). The paragraph also fixes a model (8B BF16) and an experiment ("the same program run with a footprint below and above 64 GB"). | Delete the paragraph, or state only what Cache mode cannot do (no pinning, no DDR-only run on the same node). | 110 |
| EX-42 | 02b:238-244 | 3.2.3 | minor | overlap | The `perf_event_paranoid` paragraph repeats the "Counters and energy" row of `tab:cresco8-manifest` (03:160-164) and 02c:21-28. Three statements of one fact. | Keep once, in 3.4.4's table, and refer to it. | 95 |
| EX-43 | 02b:246-297 | 3.2.4 | major | earns-place | About 490 words cover SNC4, the six configurations and Flat binding. The platform has only Quadrant nodes; SNC4 and HBM-only "would each require a separate configuration" (l.272-273), and Ch.3 measures neither. The brief lists Quad/SNC clustering among the studied axes, but no measurement can address SNC4. The text also repeats `cpuset.mems.effective = 0-1` (l.284-289), which appears again at 03:44-45 and in the manifest table. | Author decision needed: if SNC4 will not be obtained, condense to about 200 words (what SNC4 would change, the Ibeid/Na disagreement) and state that SNC4 is out of reach. If it will be requested, keep and add a TODO. Delete the cpuset duplicate. | 230 |
| EX-44 | 02c:5-28 | 3.3 | major | earns-place, overlap | A 190-word section on chassis and cooling. The telemetry paragraph (l.21-28) duplicates the manifest's last-but-one row and 3.2.3's counter paragraph. | Merge into 3.4 (one paragraph, about 100 words); drop the section heading. | 90 |
| EX-45 | 03:25-46, 47-80 | 3.4.1-3.4.3 | major | earns-place | Partition names and node ranges, QoS limit, 24-hour limit, Slurm version, Lustre 6.9 PB / 90% occupied, 960 GB NVMe, `/tmp` free space, `/dev/shm`, the module list (GCC 12/14/15.1, oneAPI 2025, 2025.3, 2026.1) and hwloc version are reproducibility facts, not argument. Several have no date or source (6.9 PB, 90%, 104 GB, 60 s). | Move all numbers to the appendix and the platform record. Keep in the body three facts that change interpretation: shared nodes without `--exclusive`, mmap-on-Lustre, and `mitigations=off` plus `intel_pstate=disable`. | 330 |
| EX-46 | 03:8-23 | 3.4 | minor | unsupported-claim | "NDR200, 25 GB/s each direction" and "about a fortieth of one socket's nominal HBM bandwidth" have no citation (nominal 1 TB/s / 25 GB/s = 40: arithmetic correct). The network aside exists only to justify a scope decision. | Cite `cresco8doc` or the observed `ibstat`; shorten to one sentence. | 40 |
| EX-47 | 03:81-203 | 3.4.4 | major | overlap | The manifest table (10 rows), the `lstopo` screenshot and the "Flat-mode node" paragraph repeat topology already stated in 3.1.1, 3.2.3 (cache attributes) and 3.2.4 (Quadrant and the Flat topology). The 29 September earlier allocation (l.89-91) is noise. | Keep the manifest (single owner). Make the Flat node a second column of the table. Delete the 29 September sentence. Move the `lstopo` figure to the appendix. | 90 + 0.3 page |
| EX-48 | 03b:5-215 | 3.5 | critical | flow | The section orders the argument backwards. §3.5.1 (nominal ridges 109/355 FLOP/byte) and §3.5.3 (token bounds 62/19 tokens/s for 8B BF16) are built on nominal 1 TB/s and 307.2 GB/s. §3.6-3.7 then measure 553/261 GB/s and ridges 204/432. The nominal bounds overstate HBM by about 1.8x and DDR by about 1.2x. Using the counted rates, the 8B BF16 bound is 553/16.1 = 34 tokens/s on HBM and 261/16.1 = 16 tokens/s on DDR (my arithmetic). The first tables a reader meets are therefore superseded. | Move 3.5 after 3.7. Rebuild `tab:nominal-ridge` and `tab:token-bounds` as one table with measured ceilings, nominal values in brackets. Merge 3.5.1 into §3.7's ridge text. | 400 + 0.25 page |
| EX-49 | 03b:19-30 | 3.5.1 | minor | unsupported-claim | `na2024llmcpu` is attached to the sentence defining m FLOP/byte for BF16 and 2m for INT8. Na et al. discuss prefill versus decode qualitatively, not this derivation. | Cite §2.7.2 (the derivation) only. | 0 |
| EX-50 | 03b:60-70 | 3.5.1 | minor | flow | "Prefill of a few hundred positions ... can approach or cross the nominal AMX ridge" is refined by §3.7: BF16 first crosses the HBM ridge at M=512, and at M=4096 only 35% of tile rate is reached with a 7% HBM gain (03c:216-228). | Replace with the measured statement in the rebuilt section. | 60 |
| EX-51 | 03b:92-122 | 3.5.2 | minor | other | "4-bit (4.8 bits/weight) 4.9 GB": 8.03e9 x 4.8/8 = 4.82 GB, not 4.9. The caption cites `llamacpp2026` (a pinned repository audit) for "common 4-bit GGUF formats" without a table. The 8B 4-bit token bound (203 tokens/s) inherits the 4.9. | Recompute (4.8 GB or the exact bpw of the named format) and name the quantisation format. | 0 |
| EX-52 | 03b:196-215 | 3.5.4 | major | overlap | Little's law is derived three times (2.7.3, 3.1.2 and 3.5.4) and measured once more in 3.6.1 (03c:66-69). §3.5.4 uses another CPU's latencies (9470C: 134.9/112.9 ns) with nominal bandwidth, while §3.6.1 has the 9480's own: 139/116 ns idle, 209/373 ns loaded. | Delete §3.5.4. Add the nominal-versus-measured concurrency line (38 lines/core at nominal against 33 measured under load) to 3.6.1. | 180 |
| EX-53 | 03c:33-43 | 3.6.1 | minor | other | The "2.1x" ratio holds for the counted rates (553/261 = 2.12). For the useful rates quoted in the same paragraph it is 542/268 = 2.02. | State which rates. | 0 |
| EX-54 | 03c:36-39, 101-108, 147 | 3.6.1, 3.6.2 | major | other | Two HBM ceilings coexist. Single-socket 8 GiB read gives 542 GB/s useful and 553 counted. The November 56/0 split gives 1,164 GB/s for two sockets, or 582 per socket, 5-7% higher. The text does not reconcile them. The Roofline ridges (204/432) are built on the 553 figure, while §3.6.2 and any future use will cite 1,159 or 1,164. Pool size (8 GiB against 112 GiB) and date differ. | State which number is "the HBM ceiling", and explain the difference (buffer size, run date, reader kernel). | 0 |
| EX-55 | 03c:110-120, `tab:flat-node-placement` | 3.6.2 | major | flow | The result is under-sold. 42 HBM + 14 DDR cores per socket reach 1,187 GB/s against 1,164 GB/s for 56 HBM cores: about +2%. The DDR cores add almost nothing to the aggregate, although DDR alone streams 261-268 GB/s per socket. The text says only "using both tiers can increase aggregate throughput or expand the working set". For a thesis premise built on splitting weights and KV across tiers, the tiers being non-additive is the key finding. | State it explicitly with the two numbers and a hypothesis (shared uncore/power limit; see the 2.50 to 1.54 GHz result in 03c:54-59). | 0 |
| EX-56 | 03c:54-59 | 3.6.1 | minor | other | The uncore-clock and power-clipping paragraph has no table or figure and no link to the result it should explain (HBM saturates at 55% of nominal). | Add the link; cite the run record. | 0 |
| EX-57 | 03c:5-19 | 3.6 | minor | unsupported-claim | The only source for every number in §3.6-3.7 is `hwbench2026`, whose bib entry carries `urldate` 2026-10-11 and no commit hash. The November results (lines 2-3 of 03c) postdate it, and the revision hash lives only in a comment (03c:1). Terms "useful", "counted", "controller", "lookup rate" are used before being defined as a set. | Put the revision in the bib entry. Add a four-line definition list. Add a data-availability sentence. | 0 |
| EX-58 | 03c:189-238 | 3.7 | minor | flow | The chapter ends with a pointer to a "companion atlas" and no synthesis. It does not close on "measured platform limits". Examples of what is missing: M=1 BF16 reaches 0.327 TFLOP/s at 1.01 FLOP/byte (about 324 GB/s, 59% of 553) on HBM but 0.229 (about 227 GB/s, 87% of 261) on DDR (my arithmetic). The shortfall on HBM is the same concurrency limit 3.5.4 predicted, but nothing connects them. | Add a 100-word closing paragraph and a compact table of measured ceilings (HBM/DDR GB/s, idle and loaded ns, ridges, local/remote ratio). It becomes the single reference for later chapters and the Intro. | -100 |
| EX-59 | 02b:176, 03:86 | 3.2.2, 3.4.4 | major | other | `\appref{app:flat-mode-setup}` and `\appref{app:reproducibility}` point into an appendix that is commented out (`thesis.tex:216-217`), so both render as unresolved references. | Enable the appendix, or defer references. | 0 |
| EX-60 | 03:12, 02b:13-14, 03c | 3.2, 3.4 | minor | other | Capacities labelled "GB" are binary: 64 GB DIMMs and 64 GB HBM per socket are 64 GiB (the manifest says "64 GiB", "503 GB"). §2.6 defines GB as 10^9. So "512 GB DDR5" and "8:1" are really 512 GiB, and the "503 GB" NUMA size is GiB. | Use GiB for hardware capacities consistently; keep GB for weights. | 0 |
| EX-61 | 02b:20-23 | 3.2.1 | minor | unsupported-claim | "DDR5 ... has a lower unloaded latency" is supported by Ibeid (9470C) and the measured 116 against 139 ns, but is stated before either. | Cite Ibeid or §3.6.1. | 0 |

### Cross-cutting

| ID | file:lines | § | Sev | Cat | Finding | Action | Words saved |
|---|---|---|---|---|---|---|---|
| EX-70 | all markers | 1-3 | major | marker | The build has 19 boxes: 11 NOTE, 2 REVIEW and 6 TODO. Four TODOs are the RQ, contribution, scope and organisation placeholders, so 15 boxes need disposition. The NOTE boxes are changelogs (what was removed) that belong in `docs/reviews/cleanup-log.md`. They occupy about two pages of the 37 and will vanish at submission. | See the marker disposition table. | about 1.1 page |
| EX-71 | chapter-wide | 2-3 | major | overlap | Hardware concepts are taught twice (2.5.2 and 3.2.2; 2.5.3 and 3.2.4), Roofline three times (2.7.1, 3.5.1, 3.7), Little's law four times, and the "first touch, binding, mmap" mechanism four times (EX-40). | See overlap verdicts. | see (c) |
| EX-72 | chapter-wide | 3 | minor | flow | Chapter 3's order is specs (3.1-3.2), administration (3.3-3.4), implications on nominal numbers (3.5), measurements (3.6-3.7). Administrative material interrupts the path from "memory subsystem" to "measured limits". | Order: 3.1 processor, 3.2 memory, 3.3 platform configuration (merged 3.3 + 3.4.4, short), 3.4 measured memory, 3.5 measured Roofline, 3.6 implications for inference. | 0 |

---

## (c) Overlap verdicts

| Suspected overlap | Verdict | Locations | Owner and action |
|---|---|---|---|
| §2.5.2 HBM/DDR/memory modes against §3.2.2-3.2.3 | **Confirmed** | 01-cpu:32-57 against 02b:55-191, 192-245 | Ch.3 §3.2 owns the tier description and the Flat/Cache definition (platform-specific, cited, figure). §2.5.2 keeps only the generic vocabulary (bandwidth, latency, capacity, one sentence on concurrent misses): about 70 of its 204 words. The Flat/Cache sentences (01-cpu:50-56) and the DDR/HBM definition (34-40) are deleted. Saves about 130 words. |
| §2.5.3 sockets/NUMA against §3.2.4 clustering/NUMA | **Partial** | 01-cpu:58-97 against 02b:246-297 (and 03:58-66, 00a:49-56) | §2.5.3 owns the platform-independent mechanism (initiator/target, first touch, affinity versus policy, placement/traffic/migration). §3.2.4 owns SNC4 and the Quadrant/Flat topology. The overlapping binding-and-verification recipe (02b:277-289) and the cpuset sentence (284-289) move to methodology or the appendix. 2.5.3 stays at about 250 words; 3.2.4 drops from 487 to about 200 (see EX-43). |
| §2.6 memory requirements against §3.5.2 what fits where | **Partial** | 04:1-98 against 03b:72-135 | Split is sound: formulas in 2.6, numbers in 3.5.2. Real duplication is smaller: `tab:inference-data` repeats 2.2/2.3 (EX-21), the three equations are unreferenced (EX-22), and 3.5.2 recomputes the per-token KV bytes in prose instead of citing the equation. Keep both; trim 2.6 by about 170 words and have 3.5.2 cite `eq:kv-live-payload`. |
| §2.7 performance models/Roofline against §3.5.1, §3.5.3-3.5.4 and §3.7 | **Confirmed** | 04:99-326 against 03b:19-71, 136-215 and 03c:189-238 | 2.7 owns definitions only: I, ridge, 2m/s_W, Little's law, in about 450 words, with the conceptual figure dropped (EX-24). §3.5.1 and §3.5.3 are rebuilt on measured ceilings after §3.7 (EX-48). §3.5.4 is deleted into §3.6.1 (EX-52). Net saving about 950 words plus 0.7 page of figure and table. |
| §2.2-2.4 generic LLM/engine material at textbook length | **Confirmed** | 00-found, 00a, 00c, 00b: 2,370 words | The memory argument needs: learned versus input-dependent (once), KV payload formula and GQA, prefill versus decode, concurrency versus batch, a mmap/copy note, quantisation overhead. Everything else is textbook for this reader. Target about 1,300 words, saving about 1,050 words plus the lifetimes figure (0.35 page) (EX-11 to EX-17). |
| §3.4 cluster details (scheduler, storage, software) against the reproducibility appendix | **Confirmed**, with one exception | 03:25-80 (about 470 words) | Move partition names, QoS, time limits, Slurm version, filesystem sizes, NVMe/tmp/shm numbers, module and compiler versions to `a-reproducibility-checklist.tex` (it already has the probe and platform-record tables; add one "CRESCO8 site facts" table). Keep in the body only: shared nodes without `--exclusive` can disturb bandwidth; mmap on Lustre makes placement uncontrolled; kernel settings that change performance (`mitigations=off`, `intel_pstate=disable`). Saves about 330 words. The appendix is currently disabled in `thesis.tex` (EX-59). |

---

### Rendered markers (all except the RQ, contribution, scope, organisation and abstract placeholders)

| Marker | Location | Disposition |
|---|---|---|
| NOTE INT-2 | 00-intro:64-78 | Check the five citations against full texts (EX-03), then delete. Move the "removed sentences" record to the cleanup log. About 190 words. |
| NOTE INT-4 | 02-exp:16-19 | Delete. Content is a changelog. The chapter list is not fixed, which is the correct state; no further action. |
| NOTE INT-4 | 03b:14-17 | Delete, same reason. |
| TODO INT-4 | 03:94-98 | Resolve: add the date and the probe from the Flat node's platform record in `hwbench2026`, fold the Flat node into the manifest table as a second column (EX-47), and confirm with the author that this node is the one the experiments use. Then delete. |
| REVIEW BG-1d | 00-found:28-34 | Cite Touvron et al. 2023 (LLaMA) for pre-normalisation with RMSNorm and Zhang and Sennrich 2019 for RMSNorm itself. Both describe it, which the Llama 3 paper does not. Drop `metallamamodel2026`. Delete the box. |
| NOTE BG-6 | 00-found:75-83 | Delete. The renaming is complete. Then `eq:scaled-dot-product-attention` has no reference, which is fine. |
| NOTE BG-1f | 00a:87-91 | Resolve OQ-3: keep one llama.cpp entry. `llamacpp2026` is a commit-pinned audit; `llamacppproject2026` is the generic repository. Use the pinned one wherever a version matters and the project one otherwise, and state the rule in the bib. Delete the box. |
| NOTE BG-2 | 00c:125-130 | Delete. Put the one open point (add "attention and sharing assumptions" to the methodology) in the review log. |
| TODO BG-2 | 00b:22-24 | Keep until the engine chapter exists. It is a legitimate forward reference. Move it next to the sentence it refers to if the engine paragraph is cut (EX-18). |
| NOTE BG-1b | 00b:82-86 | Delete. The fixed-overhead sentence is reasoning and is marked as such. If the author knows a source, cite it; otherwise leave unsourced. |
| NOTE BG-2 | 00b:88-100 | Delete. All four items are covered or recorded in the plan. |
| NOTE BG-2 | 01-cpu:93-97 | Delete. |
| NOTE BG-3 | 04:102-113 | Delete. |
| REVIEW BG-1e | 05:13-20 | Use "time between tokens (TBT)" as the primary name and give ITL as the common alias, or keep ITL and say Agrawal calls it TBT. Cite Agrawal for TTFT, TPOT and TBT only. Drop the vLLM streaming remark in the TPOT paragraph, or cite a version-pinned vLLM metrics page. Delete the box. |
| NOTE BG-2 | 05:118-132 | Delete. |

---

### Exact measured numbers in Ch.3, for repairing the Introduction

| Quantity | Value | Location |
|---|---|---|
| HBM read, socket 0, 8 GiB, 28 to 56 cores | 387 to 542 GB/s | 03c:36-39, `fig:flat-read-scaling` |
| DDR read, same, at 28 cores and at 56 | 268 GB/s, about flat | 03c:36-38 |
| Ratio HBM/DDR, useful | "about 2.1" | 03c:38-39 |
| Counted HBM / DDR at 56 cores | 553 / 261 GB/s (55% / 85% of nominal) | 03c:40-42; `tab:flat-memory-references` |
| Idle dependent load, HBM / DDR | 139 / 116 ns | 03c:61-62; table |
| Loaded dependent load (55 streaming cores) | 209 / 373 ns | 03c:63-65; table |
| Outstanding lines per streaming core | about 33 | 03c:66-68 |
| Uncore clock, 14 to 56 HBM cores | 2.50 to 1.54 GHz; about 350 W | 03c:54-59 |
| Remote HBM, 56 cores | 539 to 46.5 GB/s | 03c:101-102 |
| Two sockets, 112 threads: local / interleaved | 1,159 / 254 GB/s | 03c:105-108; `tab:flat-node-placement` |
| Best hybrid, 42 HBM + 14 DDR | 1,187 GB/s (56/0: 1,164) | 03c:111-112; table |
| 256 GiB run: aggregate / shard bound | 1,015 / 817 GB/s | 03c:117-119; table |
| Cache mode lookup rate at 8 / 64 / 128 GiB | 546 / 134 / 82 GB/s (92 / 45 / 12% hit) | 03c:167-170 |
| Cache mode at 56 GiB | 531 against 149-153 GB/s | 03c:183-185 |
| AMX native BF16 / INT8 | 112.95 TFLOP/s / 225.92 Top/s (1.99 GHz) | 03c:192-194 |
| Measured ridges BF16 HBM / DDR; INT8 HBM / DDR | 204 / 432; 409 / 864 per byte | 03c:202-204 |
| M=1 oneDNN gain from HBM | 1.43x BF16, 1.51x INT8; 7% and 0.4% at M=4096 | 03c:217-221 |

---

### Page budget

| Chapter | Now (est.) | Target | Identified savings | Result |
|---|---|---|---|---|
| Ch.1 | about 2 | 3-4 | none; grows by 1.5-2 pages when placeholders are written | on target |
| Ch.2 | about 16-17 | 11-12 | prose about 1,640 words (3.7 pages) + figures and tables 0.9 + markers about 1.2 = about 5.8 | about 11 |
| Ch.3 | about 18 | 11-12 | prose about 2,000 words (4.5 pages) + `lstopo` figure, a table and markers about 0.9 = about 5.4 | about 12.5 |

Ch.3 reaches the target only if the author also (i) condenses SNC4 to 200 words (EX-43), (ii) moves `lstopo` to the appendix, and (iii) accepts a single measured-ceilings table in place of the two nominal tables. The estimate is rough because pages are not recompiled.

---

## (d) Overall assessment

The text is careful, well sourced and honest about uncertainty, and most of the arithmetic checks out. Its main weakness is structure, not content. The argument the Introduction promises is a causal chain: decode is bandwidth-bound, HBM offers more bandwidth for little capacity, weights and KV compete for it. The chain is built on nominal figures (1 TB/s against 307 GB/s, a ratio of 3.3). The thesis's own measurements say 553 against 261 GB/s (a ratio of 2.1), 55% of nominal for HBM, a 1.43x gain on a decode-shaped projection, and almost no extra aggregate bandwidth from adding DDR cores to a full HBM load. Chapter 3 also derives its first LLM-specific bounds from the nominal figures and only then measures, so the reader meets numbers that the chapter later supersedes, and the chapter ends without a synthesis of the limits it has measured. Beyond that, Chapter 2 spends about 2,400 words (6 pages) on textbook transformer, weights and engine material before memory appears, then teaches HBM modes, NUMA, the Roofline and Little's law that Chapter 3 teaches again with real data. Chapter 3 mixes platform fact with reproducibility detail and with sentences that presuppose scope, protocol and engine choices (exclusive allocations, staging, `--no-mmap`, "experiments stay within one node") that belong in a methodology that does not exist yet. The placeholders for title, abstract, RQs, contributions, scope and organisation are respected, and I found no invented numbers; the unsourced items are listed above (EX-04, EX-32 to EX-34, EX-36, EX-45, EX-46, EX-51). Two issues need the author: whether SNC4 will ever be measured (EX-43), and which HBM bandwidth is "the" ceiling (EX-54). Trimming to 26-28 pages is feasible by removing duplication, the conceptual Roofline and lifetimes figures, the changelog NOTE boxes and the appendix-grade cluster detail, without cutting measured evidence.
