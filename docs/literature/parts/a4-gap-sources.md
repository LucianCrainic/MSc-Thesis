# A4: gap sources (Task A) and Task B notes

Verified 2026-11-28. Levels: FT = full text read, ABS = abstract/listing page, DOC = official doc page, META = official metadata/API, SNIP = search snippet only (page not opened).

## Task A

### 1. Pre-normalisation with RMSNorm in Llama-family layers
- Touvron et al. 2023, https://arxiv.org/abs/2302.13971 (key `touvron2023llama`). Level: FT via ar5iv HTML (https://ar5iv.labs.arxiv.org/html/2302.13971), Sec. 2.2 "Pre-normalization [GPT3]". Says: to improve training stability, the input of each transformer sub-layer is normalised instead of the output, and the RMSNorm function is used (credited to Zhang and Sennrich 2019). Verdict: supports.
- Zhang and Sennrich 2019, https://arxiv.org/abs/1910.07467; NeurIPS 32 page https://proceedings.neurips.cc/paper_files/paper/2019/hash/1e8a19426224ca89e83cef47f1e7f53b-Abstract.html (key `zhang2019rmsnorm`). Level: ABS (arXiv + NeurIPS proceedings page; PDF not readable). Says: RMSNorm drops LayerNorm's re-centring and normalises by root mean square, keeping re-scaling invariance, at 7-64% lower running time. Verdict: supports the definition of RMSNorm; it does NOT concern pre-norm placement. Cite Touvron for the pre-norm placement and Zhang for RMSNorm itself.

### 2. Exact parameter counts, Llama 3 / 3.1 8B and 70B
- Model cards state only rounded sizes ("8B, 70B and 405B"; https://huggingface.co/meta-llama/Llama-3.1-8B). Level: DOC. No exact count on the card.
- Hugging Face Hub API metadata (official meta-llama repos), META level: `meta-llama/Llama-3.1-8B` safetensors.total = 8,030,261,248 (BF16); `meta-llama/Meta-Llama-3-8B` identical; `meta-llama/Llama-3.1-70B` and `meta-llama/Meta-Llama-3-70B` safetensors.total = 70,553,706,496. URLs: https://huggingface.co/api/models/meta-llama/Llama-3.1-8B and .../Llama-3.1-70B. Matches thesis 8.03e9 and 70.55e9 (8.0303e9 and 70.554e9).
- Cross-check by derivation (config of the official repo is gated, HTTP 401; fields read from the identical unsloth mirror https://huggingface.co/unsloth/Meta-Llama-3.1-8B/raw/main/config.json): hidden 4096, intermediate 14336, 32 layers, 32 heads, 8 KV heads, vocab 128256, untied embeddings. My computation gives 8,030,261,248, an exact match to the API figure.
- Verdict: supports (as derived/metadata, not as card text). Cite the Hub metadata entries; state that the count is the safetensors total. Keys `meta2024llama31eightb`, `meta2024llama31seventyb`. Llama 3 and 3.1 share these totals.

### 3. oneDNN dispatching to AMX
- https://uxlfoundation.github.io/oneDNN/dev_guide_cpu_dispatcher_control.html (key `onednn2026dispatcher`). Level: DOC. Says: `ONEDNN_MAX_CPU_ISA` caps the ISA used; value `AVX512_CORE_AMX` (alias of `AVX10_1_512_AMX`) = AVX-512 plus Intel AMX with 8-bit integer and bfloat16 support.
- Verdict: partial. The page documents the ISA ceiling control and that AMX covers int8/bf16; it does not itself say matmul/GEMM primitives are dispatched to AMX. That narrower claim should be worded as "oneDNN can use AMX (int8/bf16) on supporting CPUs; the ISA ceiling is controlled by ..." or backed by a oneDNN matmul/AMX page (not checked).

### 4. Golden Cove / SPR core MLP: 16 L1D fill buffers, 48 outstanding L2 misses
- Best source: McCalpin IXPUG slides, https://www.ixpug.org/images/docs/ISC23/McCalpin_SPR_BW_limits_2023-05-24_final.pdf (key `mccalpin2023slides`). Level: FT of the slide text (slide 13, "What about Xeon Max 9480/HBM?"). Says: single-core resources are up to 16 L1 data-cache misses and up to 48 L2 misses (more than 16 requires L2 hardware prefetch); with 130 ns latency, 48 x 64 B / 130 ns = 23.6 GB/s. Verdict: supports, on the exact chip.
- Intel Optimization Reference Manual (Vol. 1, e.g. https://cdrdv2-public.intel.com/814198/248966-Optimization-Reference-Manual-V1-049.pdf): PDF too large/unreadable for the fetch tool. Level: SNIP only. Search extracts show the Golden Cove list "increase in outstanding misses to 16 fill buffers" and "32 to 48 deeper MLC miss queues" (and a Redwood Cove "48 to 64" change). Not opened, so not citable as verified; check the Golden Cove section manually.
- AnandTech (dead): original URL now redirects to the forum root. Wayback availability API lists a snapshot http://web.archive.org/web/20250704083257/https://www.anandtech.com/show/16881/a-deep-dive-into-intels-alder-lake-microarchitectures/3 but my tooling could not open web.archive.org, so unverified. Recommend dropping AnandTech and citing the McCalpin slides (and, after manual check, the Intel manual).
- Verdict: supports (via McCalpin slides).

### 5. Intel Architecture Day 2021, AMX ops per cycle
- https://edc.intel.com/content/www/us/en/products/performance/benchmarks/architecture-day-2021/ (`intelarchday2021`). Level: DOC. Says: with AMX, 2048 int8 and 1024 bfloat16 operations per cycle per core, versus 256 int8 (the page ties this to VNNI) and 64 bfloat16 "without AMX". Footnote: peak architectural capability of multiply-accumulate operations per cycle per core, 100% utilisation, as of August 2021; a separate note gives AMX 8x the 8-bit multiply-add capability of the SPR AVX-512 VNNI block.
- Finding: the 64 baseline is labelled "bfloat16 without AMX"; the label "FP32" does not appear in the fetched page text. The thesis should say "64 BF16 operations per cycle without AMX (AVX-512)" or avoid "FP32".
- Verdict: partial (numbers supported; the FP32 label is not).

### 6. McCalpin, ISC 2023 workshops
- Metadata (Crossref, https://api.crossref.org/works/10.1007%2F978-3-031-40843-4_30; Springer page itself needs login redirect): single author John D. McCalpin; LNCS, "High Performance Computing"; pages 403-413; Springer Nature Switzerland, Cham; online 25 Aug 2023; DOI 10.1007/978-3-031-40843-4_30. Editors, volume number and abstract were not returned, so editors in the theme1 entry are UNVERIFIED (omitted in the fix). Level: META.
- Numbers: the slides (FT of text; chart slides are images and unreadable here) state Xeon Max 9480, mostly flat/quadrant, peak HBM 1638.4 GB/s; all-read bandwidth maximum measured about 590 GB/s (slide 14); 56-core measurement about 575 GB/s (slide 19); SNC4 MLC all-read about 707 GB/s (slide 22). HBM sustained is 2.5x-3.5x DDR5 (summary). "555 GB/s read" and "700 GB/s Triad" were NOT found in the readable text; the chart slides may contain them but I could not read images. The full paper (Springer) was not accessible.
- Verdict: metadata supports; 555/700 not confirmed. Slides give about 575-590 GB/s read in flat/quadrant; if the thesis quotes 555/700, tie them to the thesis's own measurement or re-check the charts manually.

## Task B (verification summary; entries in a4-fixes.bib)
- shen2023efficientcpu: arXiv lists Shen, Chang, Dong, Luo, Meng (order was Meng before Luo). ABS. REPLACE.
- intelmaxoverview: official page byline David Mulnix, dated 8/4/2022, doc ID 766083; year 2023 is wrong. DOC. REPLACE.
- peng2017hybridmemory: Crossref (IEEE version) has six authors: Peng, Gioiosa, Kestor, Cicotti, Laure, Markidis; pages 683-692, May 2017, DOI 10.1109/IPDPSW.2017.115. The arXiv page lists only five (no Cicotti). Cicotti is fourth, not sixth. META. REPLACE.
- fang2025kvplacement: Crossref confirms IEEE CAL vol. 24, issue 2, pp. 337-340, issued 2025-07, DOI 10.1109/LCA.2025.3622724; year 2025 is right. IEEE Xplore page returned no content. META. REPLACE (now @article).
- reguly2023xeonmax: Crossref confirms ACM, SC '23 Workshops, pp. 1236-1244, 12 Nov 2023, DOI 10.1145/3624062.3624195; author is Istvan (arXiv: "István") Z. Reguly. META. REPLACE.
- goto2026aurorahpl: arXiv v2 (23 Sep 2026) title is "HPL and HPL-MxP at Exascale on Aurora: Performance Engineering and Characterization". ABS. REPLACE.
- vllm2026: https://docs.vllm.ai/en/latest/design/metrics/ exists ("Metrics", V1 design): TTFT, ITL, TPOT, e2e latency histograms; no dedicated throughput metric, only token counters. DOC. REPLACE (title changed to "Metrics").
- agrawal2025evaluating: the entry already contains all eight authors in the text I received, in the same order as arXiv (v1 11 Jul 2025); no missing author field found. If your copy lacks it, the replacement entry has it. ABS.
- anandtech2021goldencove: dead; recommend removal (see item 4).
