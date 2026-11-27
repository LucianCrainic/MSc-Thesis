# Theme 4: LLM inference on CPUs and heterogeneous memory

Verified 27 November 2026. Verification levels: **full text** (read in the paper itself), **partial full text** (abstract plus the evaluation-setup section only), **abstract only**. Bibliographic metadata (authors, venue, pages, DOI) was checked on Crossref or the publisher/proceedings page for every entry unless stated. BibTeX is in `theme4-cpu-inference.bib`.

Key positioning finding: the only peer-reviewed study of LLM inference on Xeon Max HBM that I could confirm is Na et al. 2024 (already in the bib; Max **9468**, not 9480). No paper that I could find studies *weights-vs-KV placement across HBM and DDR* on Xeon Max. Fang et al. is the nearest conceptual work but is a GPU-class simulation. Searches did not rule out unindexed work, so state this as "to the best of my search" in the thesis.

## New entries

### song2024powerinfer
- Song, Mi, Xie, Chen. "PowerInfer: Fast Large Language Model Serving with a Consumer-grade GPU", SOSP '24, pp. 590-606. DOI 10.1145/3694715.3695964.
- Shows: exploits the skewed activation pattern of FFN neurons, keeping frequently-activated ("hot") neurons resident on the GPU and computing the rare ("cold") ones on the CPU from host memory, with neuron-aware predictors and sparse operators. Evaluated on consumer PCs (i9-13900K + RTX 4090, 192 GB DDR5; i7-12700K + RTX 2080 Ti, 64 GB); reports large speedups over llama.cpp. No HBM CPU used.
- Relevance: a canonical example of *static capacity-driven placement by access frequency* between two memory tiers. This thesis places by bandwidth tier (HBM vs DDR) on a single CPU, with no GPU and no sparsity predictor.
- Cite: positioning for future chapter: hybrid placement (related work, placement across tiers). Could also support a one-line mention in 00b-inference-engines.tex that llama.cpp is the baseline others compare against.
- Verification: partial full text (arXiv v2 HTML, abstract and section 8.1 hardware) https://arxiv.org/abs/2312.12456 ; metadata via Crossref https://doi.org/10.1145/3694715.3695964 (ACM DL returned 403).

### alizadeh2024flash
- Alizadeh, Mirzadeh, Belenko, Khatamifard, Cho, Del Mundo, Rastegari, Farajtabar. "LLM in a flash: Efficient Large Language Model Inference with Limited Memory", ACL 2024 (Long Papers), pp. 12562-12584. DOI 10.18653/v1/2024.acl-long.678.
- Shows: when weights exceed DRAM they are stored in flash and loaded on demand; a flash-aware cost model drives two techniques (reusing recently-activated neurons, "windowing", and bundling rows/columns for larger contiguous reads). Reports running models up to about twice DRAM size with large speedups over naive loading, on CPU and GPU. The abstract names no specific hardware.
- Relevance: another tiered-memory (DRAM/flash) placement study driven by tier characteristics. Different regime from HBM/DDR: here the slow tier is storage, there the slow tier (DDR) is still byte-addressable.
- Cite: positioning for future chapter: hybrid placement / related work (optional; lower priority).
- Verification: abstract only. https://aclanthology.org/2024.acl-long.678/

### kamahori2025fiddler
- Kamahori, Tang, Gu, Zhu, Kasikci. "Fiddler: CPU-GPU Orchestration for Fast Inference of Mixture-of-Experts Models", ICLR 2025. URL https://proceedings.iclr.cc/paper_files/paper/2025/hash/8cd1ce03ea58b3d7dfd809e4d42f08ea-Abstract-Conference.html (no DOI, no page numbers; preprint arXiv:2402.07033).
- Shows: for MoE models too large for GPU memory, executes expert layers on the CPU instead of copying weights to the GPU, choosing CPU or GPU per expert by token count. Published-version gains: about 1.26x (single batch), 1.30x (long prefill), 11.57x (beam search). Hardware (arXiv v3 table): Quadro RTX 6000 + Xeon Gold 6126 (48 cores) and RTX 6000 Ada + Xeon Platinum 8480+ (112 cores); DRAM size not stated, no HBM.
- Relevance: motivates compute-where-the-weights-live on CPUs; KTransformers builds on it. Not a memory-tier study.
- Cite: positioning for future chapter: hybrid placement (related work).
- Verification: partial full text (abstract on proceedings page; hardware from arXiv v3 HTML https://arxiv.org/html/2402.07033v3).

### cao2025moelightning
- Cao, Liu, Griggs, Schafhalter, Liu, Sheng, Gonzalez, Zaharia, Stoica. "MoE-Lightning: High-Throughput MoE Inference on Memory-constrained GPUs", ASPLOS '25 (vol. 1), pp. 715-730. DOI 10.1145/3669940.3707267.
- Shows: CPU-GPU-I/O pipelined batch inference for MoE models with paged weights, guided by a performance model (HRM) that extends the roofline model across a memory hierarchy. Reports up to 10.3x throughput over offloading baselines for Mixtral 8x7B on one 16 GB T4. Hardware: NVIDIA T4 GPUs (single and multi-GPU); CPU/DRAM details not checked.
- Relevance: its *hierarchical roofline* idea is the closest methodological relative of the thesis's roofline treatment of HBM versus DDR, though applied to GPU/CPU/PCIe tiers. Good to cite where the thesis extends rooflines to a two-tier memory.
- Cite: ch. 3 or platform/roofline discussion (03b-platform-llm.tex) as a related use of hierarchical roofline; positioning for future chapter: hybrid placement.
- Verification: abstract only (arXiv https://arxiv.org/abs/2411.11217); metadata via Crossref (https://doi.org/10.1145/3669940.3707267).

### jiang2025neo
- Jiang, Zhou, Cao, Stoica, Yu. "NEO: Saving GPU Memory Crisis with CPU Offloading for Online LLM Inference", MLSys 2025 (PMLR-style MLSys proceedings vol. 7). URL https://proceedings.mlsys.org/paper_files/paper/2025/hash/66a026c0d17040889b50f0dfa650e5e0-Abstract-Conference.html (no DOI).
- Shows: moves part of attention computation and the KV cache from GPU to host CPU so the GPU can batch more, using asymmetric pipelining and load-aware scheduling. Gains up to 7.5x on T4, 26% on A10G, 14% on H100 at similar latency; a stronger CPU raises the A10G gain to 79.3%. GPUs T4/A10G/H100; CPU models not confirmed; no HBM CPU.
- Relevance: evidence that CPU-side attention over a host-resident KV cache is competitive, i.e. the CPU memory system is the place where KV cache bandwidth matters. The thesis characterises exactly that CPU memory system.
- Cite: positioning for future chapter: hybrid placement (KV on CPU).
- Verification: abstract only (proceedings page).

### aminabadi2022deepspeed
- Aminabadi, Rajbhandari, Awan, Li, Li, Zheng, Ruwase, Smith, Zhang, Rasley, He. "DeepSpeed-Inference: Enabling Efficient Inference of Transformer Models at Unprecedented Scale", SC22, pp. 1-15. DOI 10.1109/SC41404.2022.00051.
- Shows: a multi-GPU inference path for models that fit in aggregate GPU memory plus a heterogeneous path using CPU memory and NVMe for larger models. Reports latency and throughput gains against the then state of the art (up to 7.3x latency). GPU-centric.
- Relevance: the classical reference for CPU/NVMe offloading in inference ("ZeRO-Inference" is the heterogeneous part; there is no standalone paper for that name, so cite this one). Background only.
- Cite: positioning for future chapter: hybrid placement (background list with FlexGen already in bib).
- Verification: abstract only (arXiv https://arxiv.org/abs/2207.00032, whose title is "DeepSpeed Inference" without hyphen); metadata via Crossref.

### rajbhandari2021zeroinfinity
- Rajbhandari, Ruwase, Rasley, Smith, He. "ZeRO-Infinity: Breaking the GPU Memory Wall for Extreme Scale Deep Learning", SC '21, pp. 1-14. DOI 10.1145/3458817.3476205.
- Shows: spreads model state across GPU, CPU and NVMe memory to train and fine-tune models far larger than GPU memory. It is a training system, not an inference system.
- Relevance: marginal. Only cite if the thesis wants the historical lineage of tiered offloading; otherwise prefer FlexGen (already in bib).
- Cite: optional; positioning for future chapter: hybrid placement.
- Verification: abstract only (arXiv https://arxiv.org/abs/2104.07857); metadata via Crossref.

### he2024inferenceopt
- He, Zhou, Huang, Li, Wang, Guo, Meng, Gui, Yu, Xie (Intel). "Inference Performance Optimization for Large Language Models on CPUs", ICML 2024 Workshop on Foundation Models in the Wild; arXiv:2407.07304 (no archival version found, so cited as a workshop preprint).
- Shows: describes the xFasterTransformer optimisations: block-wise "SlimAttention", an INT8 KV cache with per-token, per-head scales, and oneCCL-based distributed inference across sockets. Hardware: Intel Xeon 8563C, 2 sockets x 52 cores; HBM not mentioned.
- Relevance: the Intel-side AMX-era CPU inference engine; shows INT8 KV cache on CPUs as a capacity/bandwidth lever. The thesis's engine is dependency-free C and studies placement rather than numerics.
- Cite: 00b-inference-engines.tex (CPU engine landscape) and positioning for future chapter: engine design. Pairs with he2024distributedcpu (already in bib).
- Verification: partial (arXiv HTML read via a summarising fetch tool, plus PDF text) https://arxiv.org/abs/2407.07304

### gerogiannis2025deca
- Gerogiannis, Eyerman, Georganas, Heirman, Torrellas. "DECA: A Near-Core LLM Decompression Accelerator Grounded on a 3D Roofline Model", MICRO '25, pp. 184-200. DOI 10.1145/3725843.3756073. (The arXiv v2 preprint 2505.19349 has a different title: "...Supporting Out-of-Order Invocation".)
- Shows: proposes a near-core decompression engine and a "3D roofline" (memory, vector unit, matrix engine) for compressed GeMM on Sapphire Rapids-class cores. Evaluated in a *simulated* 56-core Xeon with HBM, not measured on hardware. Reports 1.6-2.6x lower next-token time for Llama2-70B and OPT-66B.
- Relevance: one of few papers that explicitly considers HBM-equipped Xeon for LLM decode, and argues that with HBM the software decompression path, not bandwidth, becomes the limit. Supports the thesis claim that HBM changes where the bottleneck sits (and that weight format interacts with HBM). It is simulation and architecture, not placement.
- Cite: 03b-platform-llm.tex (roofline / bandwidth versus compute on HBM Xeon); positioning for future chapter: experiments / conclusion.
- Verification: abstract only (arXiv https://arxiv.org/abs/2505.19349); metadata via Crossref.

### tang2024cxlkv
- Tang, Cheng, Zhou, Liu, Liu, Tang, Bae, Chen, Xiang, Shi. "Exploring CXL-based KV Cache Storage for LLM Serving", NeurIPS 2024 Workshop on Machine Learning for Systems (workshop paper, no DOI). URL https://mlforsystems.org/assets/papers/neurips2024/paper17.pdf
- Shows: measures CXL-attached memory as a KV-cache (prefix cache) store for GPU serving and finds CXL-GPU transfer latency and bandwidth comparable to CPU-GPU transfer, giving about 30% larger batch than full KV recomputation under the same SLO; ROI model suggests large GPU savings. Hardware: single-socket Intel Xeon Platinum, 1 TB DDR5-4800, H100 (96 GB HBM), 256 GB CXL expansion card.
- Relevance: tiered memory for KV cache in serving; here the tier is CXL behind a GPU. The thesis tiers HBM/DDR inside one CPU package.
- Cite: positioning for future chapter: hybrid placement / conclusion (future work on CXL tier). Complements jang2026itme and jang2026hymcache already in bib.
- Verification: full text (PDF text extracted locally; hardware paragraph read).

### zhao2023intelllama2 (vendor material)
- Zhao et al. (Intel). "Accelerate Llama 2 with Intel AI Hardware and Software Optimizations", Intel Developer article, last updated 15 Nov 2023 (benchmarks July 2023). https://www.intel.com/content/www/us/en/developer/articles/news/llama2.html
- Shows: Llama 2 7B/13B token latency on Gaudi2, 4th Gen Xeon (AMX), Xeon CPU Max, and Data Center GPU Max; says Xeon Max lowers latency versus 4th Gen Xeon because of HBM2e, with figures given only in charts. This is the only Intel statement I found of Llama on Xeon Max.
- Relevance: vendor evidence that HBM helps bandwidth-bound decode on Xeon Max. Not peer-reviewed; use as a pointer, not as a primary result, and prefer Na et al.
- Cite: 03b-platform-llm.tex or introduction motivation, flagged as vendor source.
- Verification: full text of the web page (summarised by fetch tool; chart values not extracted). 

### xfastertransformer2026 (software)
- Intel Corporation. xFasterTransformer repository, https://github.com/intel/xFasterTransformer, accessed 27 Nov 2026. Archived/read-only; README says it requires AMX and AVX-512 and gives BibTeX for the two He et al. 2024 papers. No HBM/Xeon Max mention. No commit pinned (add one before citing).
- Relevance: the Intel AMX CPU inference library; potential additional baseline to mention, though the thesis baselines are llama.cpp and vLLM CPU.
- Cite: 00b-inference-engines.tex.
- Verification: repository README only.

## Dropped leads
- **ZeRO-Inference**: no standalone paper; it is the heterogeneous part of DeepSpeed-Inference (kept as aminabadi2022deepspeed). Also, Microsoft blog posts are not citable research.
- **ggml / llama.cpp paper**: none exists. The README gives no citation and mentions the ggml library only; the repo is already in the bib twice (see below).
- **"LLM KV Cache Storage Using CXL Memory" (IEEE CAL listing)**: found only as a title in a listing; authors, volume and DOI not confirmed. Dropped.
- **Beluga (arXiv 2511.20172), CXL-SpecKV (2512.11920), TraCT (2512.18194), PNM CXL KV (2511.00321), Samsung CMM-D white paper**: seen only in search snippets, arXiv preprints or vendor reports; not verified on their pages. Candidates if the CXL discussion is expanded.
- **IPEX (Intel Extension for PyTorch)**: no dedicated paper confirmed; only repository material. Not added.
- **Any paper on weight-vs-KV placement across HBM and DDR on Xeon Max**: searched, none found.

## Already in bib (do not re-add)
- `na2024llmcpu`: correct. Title, six authors, IISWC 2024, pp. 169-180, DOI confirmed on Crossref. **Hardware note (full text, local PDF)**: it used Xeon Max **9468** (48 cores/socket, 2 sockets, 128 GB HBM, 512 GB DDR5; HBM 588 GB/s and DDR5 233.8 GB/s as measured/listed in its Table I), compared to Ice Lake 8352Y and A100/H100. Found Flat + Quadrant best; AMX helps prefill, HBM helps decode. Not the 9480, so state the difference when comparing. Cite in 03b-platform-llm.tex and positioning (experiments).
- `shen2023efficientcpu`: correct (arXiv 2311.00502; NeurIPS 2023 ENLSP workshop per arXiv comments; authors Shen, Chang, Dong, Luo, Meng, order matches). The abstract names no hardware. Cite in 00b-inference-engines.tex.
- `fang2025kvplacement`: **update metadata**. It is published as IEEE Computer Architecture Letters, vol. 24, pp. 337-340, DOI 10.1109/LCA.2025.3622724 (Crossref; issue date shown as 2025-07, which looks inconsistent with a late-2025 DOI, so check the issue on IEEE Xplore). The bib's arXiv-only `@misc` can become `@article`. Content confirmed: simulated GH200-like system (HBM 24 GB at 4.9 TB/s; 480 GB off-package DRAM at 500 GB/s; Llama-3.1-8B; 30k-token context), formulation plus theoretical upper bound (up to 5.87x over static placement), no implemented policy, not a CPU/Xeon Max study. Authors list matches arXiv; not re-checked against the journal page.
- `sheng2023flexgen`: PMLR URL and pages 31094-31116 not re-checked here (outside what I fetched); FlexGen is GPU-centric with CPU/disk offload.
- `chen2025ktransformers`: correct, but **add pages 1014-1029** (Crossref). Hardware (full text, PDF): dual-socket Xeon Platinum 8452Y (36 cores/socket, 1 TB DDR5 each; 220 GB/s intra-, 125 GB/s cross-socket via MLC) with A100-40GB or RTX 4080; AMX kernels for prefill, AVX-512 for decode, NUMA-aware tensor placement. No HBM. Useful as the AMX/NUMA reference; cite in 03b-platform-llm.tex and positioning (engine design).
- `he2024distributedcpu`: title, authors and workshop (PML4LRS at ICLR 2024) confirmed; used 5th Gen Xeon Scalable (no HBM).
- `llamacpp2026` and `llamacppproject2026`: **duplicates of the same repository** (one pinned to a commit, one to the project page). Consider keeping only the pinned one for the audit and one general citation, and cite consistently. Neither has an associated paper.
- `vllm2026`: documentation citation; the PagedAttention paper (`kwon2023pagedattention`) is the peer-reviewed counterpart.
- `jang2026itme`, `jang2026hymcache`, `zhang2026cacheresident`, `lu2026thinfer`, `reguly2023xeonmax`: not rechecked by me (outside this theme's verification scope).
