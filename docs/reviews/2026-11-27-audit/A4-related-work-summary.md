# A4: Related work section summary

File: `thesis/chapters/sections/06-related-work.tex` (input added after `05-inference-metrics` in `thesis/chapters/01-theoretical-background.tex`). About 1,150 words of prose (macros and citations stripped), 57 distinct citation keys, all present in `bibliography/references.bib`. Build with tectonic succeeds; no undefined citations or references, no overfull boxes, no warnings attributable to the new file.

## Citations used

Levels are from `docs/literature/literature-review.md` (ABS = abstract only; FT = full text; SLIDES = companion slides plus metadata; DOC = documentation page).

| Key | Claim made | Level |
|---|---|---|
| sodani2016knights | KNL: 16 GB MCDRAM beside DDR4; cache, flat, hybrid | FT |
| peng2017hybridmemory | Compared KNL memory modes (hybrid-memory study) | audit: FT-web |
| doerfler2016roofline | Measured Roofline per mode; lowest sustained MCDRAM bandwidth in Cache mode | partial FT (abstract, method, Table 1) |
| allen2017knl | Lower STREAM in Cache mode; run-to-run variability from direct-mapped cache | FT |
| ramos2017capability | Capability models; Cache eases allocation but loses bandwidth, Flat needs placement decisions | FT |
| intelmaxoverview, intelmaxtuning, lp1738 | Vendor documentation of the modes and tuning | DOC / FT-web |
| mccalpin2023slides | 9480, Flat/Quadrant, all-read HBM about 575-590 GB/s vs 1,638.4 GB/s peak; 48 outstanding L2 misses | FT of slides (a4-gap-sources) |
| mccalpin2023bandwidth | Same study (paper); no numbers quoted | SLIDES + metadata |
| wang2023memorybandwidth | HBM-only vs DDR5-only nodes; benefit tracks bandwidth-boundness | SLIDES + metadata |
| siegmann2024sapphire | Xeon Max 9468, HBM preferred; large gains for some codes, none for others | FT |
| sanca2023postmoore | Per-NUMA-region bandwidth scaling; AMX and HBM locality | FT |
| reguly2023xeonmax | Bandwidth-bound applications, HBM-only mode | ABS (audit) |
| ibeid2025aurora | Memory and clustering modes on Aurora | FT-local |
| asiminakis2026shambles | Transparent page migration between HBM and DDR nodes on a 9468 for HPC applications | FT via summarising fetch |
| qureshi2012alloy | DRAM-cache design trade-off between hit latency and tag storage (Alloy) | partial FT |
| yu2017banshee | In-package DRAM caches waste bandwidth on tag/replacement/fill traffic | partial FT |
| yan2019nimble, raybuck2021hemem, maruf2023tpp | Page promotion/demotion tiering systems | ABS / FT / FT |
| vuppalapati2024colloid | Balance loaded latency of tiers | ABS/slides |
| liu2025soaralto | Object-level placement by performance contribution (MLP-aware) | FT |
| dulloor2016xmem | Placement per data structure | partial FT |
| agarwal2015bwaware | Bandwidth-proportional page placement, simulated GPU system | FT |
| chou2017batman | Simulation; too many accesses to fast memory wastes bandwidth; cache and flat | FT |
| sun2023cxl, sehgal2024micronweighted, liu2026camp | Share of pages on CXL memory tuned/weighted; Camp model of ratio | FT |
| pope2023efficient | KV cache must stay in memory during decoding | FT-web |
| kwon2023pagedattention | Non-contiguous block allocation of KV | FT-web |
| zheng2024sglang, gao2024cachedattention | Cross-request KV reuse; CachedAttention keeps it in a memory/storage hierarchy | ABS |
| zhang2023h2o, liu2024kivi | KV retention policy; KV quantisation | ABS |
| frantar2023gptq, lin2024awq | Weight-only quantisation methods | ABS |
| sheng2023flexgen | Placement of weights/attention cache across GPU, CPU, disk | ABS |
| aminabadi2022deepspeed | Heterogeneous path using CPU memory and NVMe | ABS |
| lee2024infinigen | Prefetch predicted needed KV entries from host memory | ABS |
| jiang2025neo | Part of attention and KV moved to host CPU | ABS |
| song2024powerinfer | Neuron split between GPU and CPU by activation frequency | partial FT |
| tang2024cxlkv | CXL memory as KV store for GPU serving | FT |
| fang2025kvplacement | Formulates KV placement across HBM and off-package DRAM, derives upper bound; simulation of GPU-class system (HBM3/LPDDR5X) | FT-web |
| agrawal2024sarathi, zhong2024distserve, patel2024splitwise | Prefill compute-heavy / decode bandwidth-heavy; chunked prefill; disaggregation | ABS / ABS / FT |
| llamacppproject2026, vllm2026, xfastertransformer2026 | CPU runtimes | landing / DOC / README |
| he2024inferenceopt | xFasterTransformer authors: INT8 KV cache, attention kernel, Xeon 8563C | partial FT |
| shen2023efficientcpu | Weight-only quantisation with optimised kernels for CPU | ABS |
| kim2024amx | AMX part, GPU the rest | ABS |
| abouelhamayed2025sparamx | Sparse AMX kernels for decode | ABS |
| chen2025ktransformers | AMX prefill, AVX-512 decode, NUMA-aware placement, dual-socket Xeon plus GPU | FT |
| gerogiannis2025deca | Decompression engine for simulated Xeon with HBM | ABS |
| na2024llmcpu | AMX/BF16, cores, batch, modes on Xeon Max 9468; Flat+Quadrant best; AMX helps prefill, HBM decode | FT-local |

## Claims dropped or softened

- Dropped all numbers from mccalpin2023bandwidth and all KNL/HPC speed-up figures (kept none except McCalpin slide figures).
- Not used because verification was missing: `jang2026itme`, `jang2026hymcache`, `lu2026thinfer`, `zhang2026cacheresident` (recorded in the notes as "not rechecked"). `lu2026thinfer` (bandwidth-aware heterogeneous LLM inference by title) is possibly relevant to the position paragraph and should be read before the final text, since it may weaken the gap statement.
- Cut for length, available if wanted: jevdjic2014unison, lee2023memtis, kim2021autotiering, hooper2024kvquant, xiao2024streamingllm, dettmers2022llmint8, xiao2023smoothquant, alizadeh2024flash, wei2025tmac, he2024distributedcpu, kamahori2025fiddler, zhao2023intelllama2, gholami2024memorywall.
- Not asserted: that oneDNN dispatches matmul to AMX; AMX peak-rate numbers; that Intel's HBM cache follows the Alloy design.

## Flags

- Na et al. statement "Flat with Quadrant best; AMX helps prefill, HBM helps decode" comes from the Theme 4 full-text note, not from a number; the remark that the 9468 has fewer cores than the 9480 is general platform knowledge (48 vs 56 cores per socket, per the notes).
- The LLM.int8()/SmoothQuant citations were removed; the weight quantisation sentence now names GPTQ and AWQ only.
- Closing sentence of the position subsection says what the thesis "examines" without questions or results, as instructed; please check it against the final scope.
- Statement that `reguly2023xeonmax`-type studies never run an LLM is an absence claim limited to the cited studies; phrased as such.
