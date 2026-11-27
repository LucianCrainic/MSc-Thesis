# Theme 3: LLM inference systems and performance

Verification levels below are honest: pages were read through a fetch tool that summarises the page, so "abstract only" means title/authors/venue/pages/abstract were confirmed from the official page, not the body text. Round 2 added full-text checks for the three entries marked "full text". Bib file: `theme3-llm-systems.bib` (18 new entries, none colliding with existing keys).

## New entries

### agrawal2024sarathi
- Agrawal, Kedia, Panwar, Mohan, Kwatra, Gulavani, Tumanov, Ramjee. "Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve." OSDI 2024, pp. 117-134. https://www.usenix.org/conference/osdi24/presentation/agrawal (no DOI on page; ISBN 978-1-939133-40-3)
- Shows: prefill is compute-heavy and decode is bandwidth-heavy, and mixing them in one batch hurts either throughput or latency. Sarathi-Serve splits prefills into near-equal chunks so new requests can join without stalling decodes, and reports higher capacity under tail-latency limits than vLLM on GPUs.
- Relevance: this is the source of the "chunked prefill" strategy; it supports the claim that logical phases can be scheduled differently without changing the dependency.
- Cite: `00c-autoregressive-kv.tex` l.32 ("Chunked prompt processing and other execution strategies...") currently has no citation; also `00b-inference-engines.tex` ~l.39-45 beside Orca/vLLM. Positioning for engine design (whether the C engine chunks prefill).
- Verification: abstract only; https://www.usenix.org/conference/osdi24/presentation/agrawal

### zhong2024distserve
- Zhong, Liu, Chen, Hu, Zhu, Liu, Jin, Zhang. "DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving." OSDI 2024, pp. 193-210. https://www.usenix.org/conference/osdi24/presentation/zhong-yinmin
- Shows: running prefill and decode on separate GPUs removes their mutual interference, with per-phase resource and parallelism choices driven by TTFT and TPOT targets.
- Relevance: motivates treating prefill and decode as distinct regimes (compute- vs memory-bound) and defining TTFT/TPOT; disaggregation itself is out of scope on a single node, so cite as positioning.
- Cite: `00c-autoregressive-kv.tex` ~l.22-33 (phases); `05-inference-metrics.tex` TTFT/TPOT definitions (~l.100-115); future-work/conclusion.
- Verification: abstract only; URL above.

### patel2024splitwise
- Patel, Choukse, Zhang, Shah, Goiri, Maleki, Bianchini. "Splitwise: Efficient Generative LLM Inference Using Phase Splitting." ISCA 2024, pp. 118-132, doi:10.1109/ISCA59077.2024.00019.
- Shows: the prompt phase is compute-intensive while token generation is memory-intensive, so the phases can run on different machines/hardware with KV state transferred between them; reports throughput/cost gains.
- Relevance: hardware-level framing of the two phases and of KV transfer cost; useful for an HBM-vs-DDR heterogeneity argument.
- Cite: `04-performance-background.tex` ~l.260 ("Prefill's weight reuse and low-batch decode's smaller reuse motivate separate phase analysis" is cited only to na2024llmcpu); positioning for conclusion.
- Verification: full text (Sections I, II-B, III-C, III-E, III-F, III-G, V-A and Table I of https://arxiv.org/html/2311.18677v2) for the claims below; metadata from the ISCA PDF footer (https://www.cs.cmu.edu/~18742/papers/Patel2024.pdf) and the Microsoft Research page. IEEE Xplore page returned nothing.
- Paper's own statements (arXiv v2): Section I describes the prompt phase as computationally intensive and the token-generation phase as limited by memory bandwidth and capacity; Section III-C attributes near-linear TTFT growth to the prompt phase being compute-bound; Section III-E (Insight V) says batching in the prompt phase is compute-bound while the token phase is limited by memory capacity; Section III-F calls the token phase memory-bound. Hardware: BLOOM-176B and Llama-70B on vLLM on an 8x H100 machine (Section III); phase comparisons on DGX-A100 and DGX-H100 (Section III-G, Table I); the evaluation prototype ran on two DGX-A100 and two DGX-H100 Azure VMs (Section V-A). All measurements are GPU; none are CPU.

### dao2022flashattention
- Dao, Fu, Ermon, Rudra, Re. "FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness." NeurIPS 35, 2022, doi:10.52202/068431-1189. (Page range not confirmed, omitted.)
- Shows: exact attention can be reorganised to cut traffic between slow large memory and small fast memory, with proven lower memory-access counts than the standard implementation.
- Relevance: canonical example that attention is limited by data movement rather than FLOPs; justifies tiling/fused attention in the thesis engine and in baselines.
- Cite: `00c-autoregressive-kv.tex` attention discussion; `04-performance-background.tex` "Temporary buffers can contribute significant traffic when intermediate results are materialised" (~l.289), currently uncited.
- Verification: abstract only; https://proceedings.neurips.cc/paper_files/paper/2022/hash/67d57c32e20fd0a7a302cb81d36e40d5-Abstract-Conference.html and https://arxiv.org/abs/2205.14135

### dao2024flashattention2
- Dao. "FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning." ICLR 2024. https://arxiv.org/abs/2307.08691
- Shows: improves FlashAttention's GPU utilisation by fewer non-matmul operations and better work partitioning across thread blocks and warps; roughly twice as fast.
- Relevance: secondary to FA1 (GPU-specific); cite only if the thesis discusses fused attention kernels.
- Cite: same place as FA1, optional.
- Verification: abstract only; arXiv page and ICLR poster listing https://iclr.cc/virtual/2024/poster/17889 (venue). OpenReview was blocked, so the bib uses the arXiv URL.

### liu2024kivi
- Liu, Yuan, Jin, Zhong, Xu, Braverman, Chen, Hu. "KIVI: A Tuning-Free Asymmetric 2bit Quantization for KV Cache." ICML 2024, PMLR 235:32332-32344. https://proceedings.mlr.press/v235/liu24bz.html
- Shows: keys are best quantised per channel and values per token; this gives a tuning-free 2-bit KV scheme with lower peak memory and larger batches at small quality loss.
- Relevance: shows KV precision is an independent knob from weight precision, supports the capacity/traffic model for KV types.
- Cite: `00b-inference-engines.tex` l.~66-70 ("Quantised weights can coexist with BF16 activations and a different KV type") currently uncited; `04-performance-background.tex` l.76.
- Verification: abstract only; PMLR page and https://arxiv.org/abs/2402.02750

### hooper2024kvquant
- Hooper, Kim, Mohammadzadeh, Mahoney, Shao, Keutzer, Gholami. "KVQuant: Towards 10 Million Context Length LLM Inference with KV Cache Quantization." NeurIPS 37, 2024, doi:10.52202/079017-0040.
- Shows: low-bit KV quantisation methods (title and abstract focus on long contexts) can keep accuracy while shrinking the KV cache.
- Relevance: same as KIVI; second independent source for KV quantisation.
- Cite: same as KIVI.
- Verification: abstract/metadata only (venue page https://proceedings.neurips.cc/paper_files/paper/2024/hash/028fcbcf85435d39a40c4d61b42c99a4-Abstract-Conference.html). I did not read the method description, so the summary is limited to what the title and metadata state.

### dettmers2022llmint8
- Dettmers, Lewis, Belkada, Zettlemoyer. "GPT3.int8(): 8-bit Matrix Multiplication for Transformers at Scale" (arXiv and common name: LLM.int8()). NeurIPS 35, 2022, doi:10.52202/068431-2198.
- Shows: a two-part 8-bit scheme for transformer matrix multiplications at large scale (the proceedings abstract describes it as LLM.int8()).
- Relevance: INT8 weight reference; thesis's INT8 runs should be positioned against it, noting that the thesis's INT8 format (engine-dependent) may differ.
- Cite: `00a-model-weights.tex` l.~75-85 (quantisation paragraph) currently uncited.
- Verification: abstract only; https://proceedings.neurips.cc/paper_files/paper/2022/hash/c3ba4962c05c49636d4c6206a97e9c8a-Abstract-Conference.html. Title discrepancy flagged: NeurIPS page title is "GPT3.int8()".

### frantar2023gptq
- Frantar, Ashkboos, Hoefler, Alistarh. ICLR 2023. Title as listed on the ICLR page: "OPTQ: Accurate Quantization for Generative Pre-trained Transformers" (https://iclr.cc/virtual/2023/poster/10855, read directly). The arXiv preprint (2210.17323, "Accepted at ICLR 2023" in its comments) and the literature use "GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers". The bib uses the venue title with a note giving the arXiv title; in running text call the method GPTQ. OpenReview and the proceedings page were not reachable.
- What it shows: one-shot weight-only post-training quantisation using approximate second-order information; reaches 3-4 bits per weight with little accuracy loss and quantises 175B-parameter models in about four GPU hours. It reports end-to-end generation speedups of about 3.25x (A100) and 4.5x (A6000) over FP16 (GPU results).
- Relevance: standard INT4 weight-quantisation reference.
- Cite: `00a-model-weights.tex` l.~75-85; `04-performance-background.tex` l.49.
- Verification: abstract only; ICLR page (title/venue) and https://arxiv.org/abs/2210.17323 (abstract).

### lin2024awq
- Lin, Tang, Tang, Yang, Chen, Wang, Xiao, Dang, Gan, Han. "AWQ: Activation-aware Weight Quantization for On-Device LLM Compression and Acceleration." MLSys 6, 2024. https://proceedings.mlsys.org/paper_files/paper/2024/hash/42a452cbafa9dd64e9ba4aa95cc1ef21-Abstract-Conference.html (pages not listed). arXiv title differs slightly ("...for LLM Compression and Acceleration").
- What it shows: a low-bit, weight-only quantisation method built on the observation that a small fraction of weight channels (about 1 %) matter far more than the rest, identified from activation statistics rather than weight magnitudes. Instead of keeping those channels in higher precision, it scales them up before quantisation (an equivalent transformation), reducing error without backpropagation or reconstruction. The authors also present TinyChat, a 4-bit inference framework, reported at over 3x faster than Hugging Face FP16 on GPUs.
- Relevance: INT4 weight-only reference alongside GPTQ; its speed results are GPU-only, so say nothing about CPU speed.
- Cite: `00a-model-weights.tex` l.~75-85 (quantisation paragraph).
- Verification: abstract only. Abstract read on the arXiv page https://arxiv.org/abs/2306.00978 (which also notes a Best Paper Award at MLSys 2024); title/authors/venue from the MLSys proceedings page. The MLSys page itself did not yield an abstract.

### xiao2023smoothquant
- Xiao, Lin, Seznec, Wu, Demouth, Han. "SmoothQuant: Accurate and Efficient Post-Training Quantization for Large Language Models." ICML 2023, PMLR 202:38087-38099. https://proceedings.mlr.press/v202/xiao23c.html
- What it shows: a training-free scheme that quantises both weights and activations to 8-bit integers. Because activations contain outliers that make them hard to quantise while weights are easy, it rescales channels offline to move part of that difficulty from activations to weights, in a mathematically equivalent way applied to every matrix multiplication. Across several model families (OPT, BLOOM, GLM, MT-NLG, LLaMA) it reports up to about 1.56x speedup, roughly half the memory, and small accuracy loss.
- Relevance: INT8 weight-and-activation reference; relevant only if the thesis INT8 path quantises activations (e.g. VNNI/AMX INT8). The reported speedups are GPU results.
- Cite: `00a-model-weights.tex` l.~75-85.
- Verification: abstract only; PMLR page.

### lee2024infinigen
- Lee, Lee, Seo, Sim. "InfiniGen: Efficient Generative Inference of Large Language Models with Dynamic KV Cache Management." OSDI 2024, pp. 155-172. https://www.usenix.org/conference/osdi24/presentation/lee
- Shows: for offloading-based inference, predicts which KV entries the next layer needs and prefetches only those from host memory, cutting transfer cost.
- Relevance: closest published analogue to tiered KV placement (fast vs slow memory); positions the HBM/DDR placement experiments.
- Cite: positioning for experiments/related work on KV placement (alongside existing `fang2025kvplacement`, `sheng2023flexgen`).
- Verification: abstract only; URL above.

### gao2024cachedattention
- Gao, He, Sharma, Kang, Jevdjic, Deng, Yang, Yu, Zuo. "Cost-Efficient Large Language Model Serving for Multi-turn Conversations with CachedAttention." USENIX ATC 2024, pp. 111-126. https://www.usenix.org/conference/atc24/presentation/gao-bin-cost
- Shows: saves KV state of earlier turns in a tiered memory/storage hierarchy and reuses it, with layer-wise prefetch and scheduler hints to hide lower-tier latency.
- Relevance: tiered placement of KV state with prefetch is the same design question as HBM vs DDR placement.
- Cite: `00c-autoregressive-kv.tex` l.~118 (prefix reuse, currently only a vLLM doc); positioning for related work.
- Verification: abstract only; URL above.

### zheng2024sglang
- Zheng, Yin, Xie, Sun, Huang, Yu, Cao, Kozyrakis, Stoica, Gonzalez, Barrett, Sheng. "SGLang: Efficient Execution of Structured Language Model Programs." NeurIPS 37, 2024. https://proceedings.neurips.cc/paper_files/paper/2024/hash/724be4472168f31ba1c9ac630f15dec8-Abstract-Conference.html
- Shows: a frontend language plus runtime; its RadixAttention reuses KV cache across calls that share prefixes.
- Relevance: peer-reviewed source for prefix KV reuse, which `00c` l.118 supports only with vLLM documentation.
- Cite: `00c-autoregressive-kv.tex` ~l.118 together with `vllmprefix2026`.
- Verification: abstract only; NeurIPS page and https://arxiv.org/abs/2312.07104

### gholami2024memorywall
- Gholami, Yao, Kim, Hooper, Mahoney, Keutzer. "AI and Memory Wall." IEEE Micro 44(3):33-39, 2024, doi:10.1109/MM.2024.3373763.
- Shows: peak compute has grown much faster than memory and interconnect bandwidth, and bandwidth can dominate decoder-model performance.
- Relevance: general motivation for the thesis's focus on memory bandwidth (HBM vs DDR) for decode.
- Cite: introduction / `04-performance-background.tex` ~l.245-250 (bandwidth-bound region) as motivation.
- Verification: abstract only; arXiv https://arxiv.org/abs/2403.14123 (abstract); volume/pages/DOI from a search result quoting the IEEE Xplore listing; the IEEE page did not load, so confirm before submission.

### recasens2025memorygap
- Recasens, Agullo, Zhu, Wang, Lee, Tardieu, Torres, Berral. "Mind the Memory Gap: Unveiling GPU Bottlenecks in Large-Batch LLM Inference." arXiv:2503.08311 (comments: accepted at IEEE CLOUD 2025). https://arxiv.org/abs/2503.08311
- Shows: large-batch decode on GPUs remains memory-bound with DRAM bandwidth saturation, rather than turning compute-bound.
- Relevance: supports the claim that raising batch size does not automatically reach the compute roof; GPU evidence only.
- Cite: `04-performance-background.tex` ~l.260-262 and `00b-inference-engines.tex` ~l.45 ("An execution batch can increase weight reuse"). Weaker evidence; replace by the CLOUD proceedings entry if the author wants a peer-reviewed version.
- Verification: abstract only; arXiv page. Proceedings entry not checked.

### zhang2023h2o
- Zhang, Sheng, Zhou, Chen, Zheng, Cai, Song, Tian, Re, Barrett, Wang, Chen. "H2O: Heavy-Hitter Oracle for Efficient Generative Inference of Large Language Models." NeurIPS 36, 2023, doi:10.52202/075280-1506.
- What it shows: a small set of "heavy hitter" tokens accounts for most of the attention value; a KV-cache eviction policy that keeps recent tokens plus heavy hitters shrinks the cache. It reports up to about 29x throughput over DeepSpeed Zero-Inference and Hugging Face Accelerate and up to 3x over FlexGen on OPT models (GPU).
- Relevance: example of reducing KV state size by lossy retention; useful to state that the thesis keeps the full KV cache and varies placement, not retention.
- Cite: `00c-autoregressive-kv.tex` KV-size discussion (alternatives to full retention); positioning for related work.
- Verification: abstract only; NeurIPS page https://proceedings.neurips.cc/paper_files/paper/2023/hash/6ceefa7b15572587b78ecfcebb2827f8-Abstract-Conference.html and https://arxiv.org/abs/2306.14048.

### xiao2024streamingllm
- Xiao, Tian, Chen, Han, Lewis. "Efficient Streaming Language Models with Attention Sinks." ICLR 2024 (venue per arXiv comments; ICLR page not located). https://arxiv.org/abs/2309.17453
- What it shows: keeping only a sliding window of recent KV entries fails once text exceeds the cache, but also keeping the first few tokens ("attention sinks") restores performance, allowing models to stream very long inputs with bounded KV memory without fine-tuning; up to 22.2x speedup over sliding-window recomputation.
- Relevance: bounded-history KV retention, as mentioned at `04-performance-background.tex` l.76 ("bounded histories").
- Cite: `04-performance-background.tex` l.76; `00c` KV-size discussion.
- Verification: abstract only; arXiv abs page.

## Dropped leads
- Sarathi (arXiv 2308.16369, predecessor to Sarathi-Serve): not fetched; superseded by the OSDI version.
- "Data Movement Is All You Need" (MLSys 2021): the guessed MLSys URL returned 404; not verified.
- "Full Stack Optimization of Transformer Inference: a Survey" (arXiv 2302.14017): only a workshop (ASSYST at ISCA 2023) venue listed; dropped as lower quality.
- FlashDecoding, Mooncake: skipped by instruction.
- Roofline analyses beyond those already in the bib: no further peer-reviewed CPU-specific ones found.

## Already in bib
- `vaswani2017attention`: cite at `00-llm-inference-foundations.tex` l.11. OK.
- `pope2023efficient`: `00c` l.43. Bib has 10 authors including Levskaya, matching arXiv 2211.05102; the MLSys page lists only 9 (omits Levskaya). Pages not listed on the MLSys page, so none is expected. Also states multiquery attention shrinks memory needs and int8 weights (useful for `00a`/`00c`).
- `kwon2023pagedattention`: `00b` l.44, `00c` l.75. Not re-checked.
- `yu2022orca`: `00b` l.43. Pages 521-538 and ISBN confirmed against the USENIX page.
- `shazeer2019mqa`: `00c` l.59. Not re-checked.
- `ainslie2023gqa`: `00c` l.61. Verification: full text (arXiv HTML 2305.13245, Sections 2.1, 2.2, 3.1-3.3, Table 1). GQA divides the query heads into G groups that each share one key head and one value head, interpolating between multi-head (G = number of heads) and multi-query (G = 1). A multi-head checkpoint is converted by mean-pooling the key and value projections within each group, then uptrained for a small fraction of the original steps (5 %). In the T5-XXL results GQA-8 scores close to multi-head quality (avg 47.1 vs 47.2) with time per sample 0.28 s vs 1.51 s for multi-head XXL and 0.24 s for multi-query XXL (quality 46.6); these are the authors' TPU timings. Bib metadata (EMNLP 2023, pp. 4895-4901, DOI) was not re-checked here.
- `grattafiori2024llama3`: arXiv 2407.21783 shows 559 authors, so "and others" is appropriate; the abstract names only the 405B model, so the 8B/70B facts must be cited from the paper body.
- `yuan2024roofline`: roofline survey; unchanged; its own note says author list needs checking against the PDF (not done here).
- `sheng2023flexgen`: PMLR 202:31094-31116 not re-checked.
