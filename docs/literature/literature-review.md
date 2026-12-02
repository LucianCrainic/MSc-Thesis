# Literature review: candidate sources

**Date:** 2026-11-28

Concatenation of the four theme notes in `docs/literature/parts/` (`theme1-xeonmax-hbm.md` to `theme4-cpu-inference.md`). BibTeX for the same 59 candidate entries is in `docs/literature/references-candidates.bib`; the metadata check is in `docs/literature/A4-candidate-metadata-check.md`. Nothing here has been merged into `bibliography/references.bib`.

## Table of contents

Verification level states how much of the source body was read (see each entry for the URLs checked).

| Key | Theme | Verification level |
|---|---|---|
| `abouelhamayed2025sparamx` | Theme 1 | abstract only |
| `agarwal2015bwaware` | Theme 2 | full text |
| `agrawal2024sarathi` | Theme 3 | abstract only |
| `alizadeh2024flash` | Theme 4 | abstract only |
| `allen2017knl` | Theme 1 | full text |
| `aminabadi2022deepspeed` | Theme 4 | abstract only |
| `asiminakis2026shambles` | Theme 1 | full text (via summarising fetch; check numbers) |
| `cao2025moelightning` | Theme 4 | abstract only |
| `chou2017batman` | Theme 2 | full text |
| `dao2022flashattention` | Theme 3 | abstract only |
| `dao2024flashattention2` | Theme 3 | abstract only |
| `dettmers2022llmint8` | Theme 3 | abstract only |
| `doerfler2016roofline` | Theme 1 | partial full text |
| `dulloor2016xmem` | Theme 2 | partial full text |
| `frantar2023gptq` | Theme 3 | abstract only |
| `gao2024cachedattention` | Theme 3 | abstract only |
| `gerogiannis2025deca` | Theme 4 | abstract only |
| `gholami2024memorywall` | Theme 3 | abstract only |
| `he2024inferenceopt` | Theme 4 | partial full text |
| `hooper2024kvquant` | Theme 3 | abstract/metadata only |
| `jevdjic2014unison` | Theme 2 | full text |
| `jiang2025neo` | Theme 4 | abstract only |
| `kamahori2025fiddler` | Theme 4 | partial full text |
| `kim2021autotiering` | Theme 2 | full text |
| `kim2024amx` | Theme 1 | abstract only |
| `lee2023memtis` | Theme 2 | abstract only |
| `lee2024infinigen` | Theme 3 | abstract only |
| `lin2024awq` | Theme 3 | abstract only |
| `liu2024kivi` | Theme 3 | abstract only |
| `liu2025soaralto` | Theme 2 | full text |
| `liu2026camp` | Theme 2 | full text |
| `maruf2023tpp` | Theme 2 | full text |
| `mccalpin1995balance` | Theme 1 | abstract level (web copy) |
| `mccalpin2007stream` | Theme 1 | web page only |
| `mccalpin2023bandwidth` | Theme 1 | companion slides + registry metadata (paper body not read) |
| `patel2024splitwise` | Theme 3 | full text (sections read) |
| `qureshi2012alloy` | Theme 2 | partial full text |
| `rajbhandari2021zeroinfinity` | Theme 4 | abstract only |
| `ramos2017capability` | Theme 1 | full text |
| `raybuck2021hemem` | Theme 2 | full text |
| `recasens2025memorygap` | Theme 3 | abstract only |
| `sanca2023postmoore` | Theme 1 | full text |
| `sehgal2024micronweighted` | Theme 2 | full text |
| `siegmann2024sapphire` | Theme 1 | full text |
| `sodani2016knights` | Theme 1 | full text |
| `song2024powerinfer` | Theme 4 | partial full text |
| `sun2023cxl` | Theme 2 | full text |
| `tang2024cxlkv` | Theme 4 | full text |
| `vuppalapati2024colloid` | Theme 2 | abstract/slides only |
| `wang2023memorybandwidth` | Theme 1 | companion slides + registry metadata (paper body not read) |
| `xfastertransformer2026` | Theme 4 | repository README only |
| `xiao2023smoothquant` | Theme 3 | abstract only |
| `xiao2024streamingllm` | Theme 3 | abstract only |
| `yan2019nimble` | Theme 2 | abstract only |
| `yu2017banshee` | Theme 2 | partial full text |
| `zhang2023h2o` | Theme 3 | abstract only |
| `zhao2023intelllama2` | Theme 4 | vendor web article (charts not extracted) |
| `zheng2024sglang` | Theme 3 | abstract only |
| `zhong2024distserve` | Theme 3 | abstract only |

---

## Theme 1 – Xeon Max and on-package HBM

Scope: Sapphire Rapids / Xeon Max architecture, HBM Flat/Cache/HBM-only behaviour, AMX, the Knights Landing (MCDRAM) analogue, and foundational method references (Roofline, STREAM, Little's law).
Metadata for every entry was confirmed against the DOI registry record (Crossref API for the DOI), the publisher or proceedings page, or the arXiv page. "Verification" states what of the body I could actually read. PDFs were text-extracted locally. Where only the companion talk slides were read, I say so.

Verification tally for the 13 new entries: full text 7 (siegmann2024sapphire, sanca2023postmoore, sodani2016knights, ramos2017capability, doerfler2016roofline [abstract, method and Table 1 read; rest skimmed], allen2017knl, asiminakis2026shambles [HTML body, via summarising fetch]); companion talk slides read in full plus registry metadata, paper body not read 2 (mccalpin2023bandwidth, wang2023memorybandwidth); abstract only 2 (kim2024amx, abouelhamayed2025sparamx); web pages only, no formal paper text 2 (mccalpin1995balance, mccalpin2007stream).

---

#### mccalpin2023bandwidth
- **Reference:** John D. McCalpin. "Bandwidth Limits in the Intel Xeon Max (Sapphire Rapids with HBM) Processors." In *High Performance Computing: ISC High Performance 2023 International Workshops, Hamburg, Germany, May 21-25, 2023, Revised Selected Papers* (eds. A. Bienz, M. Weiland, M. Baboulin, C. Kruse), Lecture Notes in Computer Science, Springer, 2023, pp. 403-413. DOI: 10.1007/978-3-031-40843-4_30
- **What it shows:** The talk behind the paper measures a Xeon Max 9480 (Flat, Quadrant mostly) and finds that HBM gives about 3.5x the STREAM bandwidth and 2.3x the read bandwidth of DDR5, far below the 5.33x ratio of the peak figures (1638 vs 307 GB/s per socket). The shortfall is explained with Little's law (concurrency = latency x bandwidth): one core can keep about 48 L2 misses in flight, which at about 130 ns limits it to roughly 24 GB/s, and the 56-core socket reaches only about 575 GB/s because both the average concurrency (about 32 outstanding misses) and the loaded latency (about 199 ns) are worse than the idealised case. The slides add that the mesh links can carry only about half the read traffic the HBM stacks could supply, and that SNC4 raises sustained bandwidth but not to peak.
- **Relevance:** The single most useful external source for the thesis's own measured bandwidth and the "about 33 outstanding lines per streaming core" argument in Ch.3. It gives a documented, counter-based method (OFFCORE_REQUESTS_OUTSTANDING) and an independent explanation of why HBM is not 5x faster than DDR for decode.
- **Where to cite:** Ch.2 `04-performance-background.tex` (subsection "Bandwidth requires concurrency", next to `little1961proof`); Ch.3 `03c-hardware-measurements.tex` (loaded-latency / outstanding-lines paragraph, lines ~60-70, and the Flat bandwidth subsection); Ch.2 `02b-memory-subsystem.tex` for the HBM/DDR gap.
- **Verification:** Registry metadata (title, single author, book, pages 403-413) confirmed via Crossref (https://api.crossref.org/works/10.1007/978-3-031-40843-4_30). The Springer page was not readable (redirect to a cookie handshake), so the paper body was NOT read. Findings above come from the author's ISC 2023 IXPUG workshop slides, which present the same study (https://www.ixpug.org/images/docs/ISC23/McCalpin_SPR_BW_limits_2023-05-24_final.pdf), read in full. Level: slides of the same work + metadata (treat as "abstract only" for the paper). Before citing specific numbers from the text, check them against the chapter (the slides may differ in detail).

#### wang2023memorybandwidth
- **Reference:** Yinzhi Wang, John D. McCalpin, Junjie Li, Matthew Cawood, John Cazes, Hanning Chen, Lars Koesterke, Hang Liu, Chun-Yaung Lu, Robert McLay, Kent Milfeld, Amit Ruhela, Dave Semeraro, Wenyang Zhang. "Application Performance Analysis: A Report on the Impact of Memory Bandwidth." In *High Performance Computing: ISC High Performance 2023 International Workshops* (Revised Selected Papers), LNCS, Springer, 2023, pp. 339-352. DOI: 10.1007/978-3-031-40843-4_25
- **What it shows:** Dual-socket Xeon Max 9480 nodes with HBM only (DDR5 removed) are compared with DDR5-only SPR nodes and a Cascade Lake node. In the slides, STREAM reaches about 1.37 TB/s with HBM versus about 0.40 TB/s with DDR5 (roughly 42% and 62-65% of peak respectively), and application speedups from HBM follow the roofline expectation: large for bandwidth-bound codes, near zero for compute-bound ones (for instance +29% on SPECrate 2017 fp and +52% on SPEChpc tiny).
- **Relevance:** Peer-reviewed, application-level evidence that HBM benefit tracks arithmetic intensity, which supports the thesis's Roofline-based reading of decode (low intensity, HBM helps) versus prefill (high intensity, HBM matters less). Also a second independent STREAM fraction-of-peak data point (about 42% on HBM).
- **Where to cite:** Ch.2 `02b-memory-subsystem.tex` ("Published STREAM measurements", line ~46) and `01-cpu-memory-systems.tex` HBM/DDR subsection; positioning for future chapter: experiments (expected size of HBM gain).
- **Verification:** Registry metadata confirmed via Crossref (https://api.crossref.org/works/10.1007/978-3-031-40843-4_25). Paper body not read (Springer paywall/redirect). Findings are from the IXPUG ISC 2023 slides of the same study (https://www.ixpug.org/images/docs/ISC23/McCalpin_Apps_HBM_2023-05-24_final.pdf), read in full text extraction. Level: slides + metadata (abstract-only for the paper). The 2023 slides cover only 2-socket 9480 nodes with HBM-only/DDR-only, not Flat/Cache.

#### siegmann2024sapphire
- **Reference:** Eva Siegmann, Robert J. Harrison, David Carlson, Smeet Chheda, Anthony Curtis, Firat Coskun, Raul Gonzalez, Daniel Wood, Nikolay A. Simakov. "First Impressions of the Sapphire Rapids Processor with HBM for Scientific Workloads." *SN Computer Science* 5(5), article 623, 2024. DOI: 10.1007/s42979-024-02958-3 (open access)
- **What it shows:** Benchmarks a dual-socket Xeon Max 9468 (Flat mode, SNC4, `numactl --preferred-many` towards the HBM nodes) against A64FX, Milan and Skylake. STREAM Triad on HBM reaches 1360 GB/s, 3.5 times the DDR figure on the same node. Copy bandwidth scales almost linearly with threads on HBM but saturates early on DDR. HPCG gains 2.4x from HBM, ROMS about 2x, OpenFOAM 21-25% for larger cases, GROMACS essentially none. A oneDNN convolution case study shows AMX BF16 and INT8 speed-ups over fp32/AVX-512 of up to about 9x and 16x respectively, with HBM adding up to 2x for INT8 in some cases and nothing in others.
- **Relevance:** Closest peer-reviewed analogue to the CRESCO8 platform that also includes an AMX data point and the Flat+SNC4+preferred-HBM placement policy the thesis uses. It also shows that HBM only helps when the working set is large enough to be bandwidth-bound, matching the thesis's expectations for decode.
- **Where to cite:** Ch.2 `02-xeon-max-processor.tex` (AMX paragraph, lines ~138-165) and `02b-memory-subsystem.tex` (Flat mode and `numactl` placement); positioning for future chapter: experiments (HBM-preferred placement).
- **Verification:** Full text. Registry metadata via Crossref (https://api.crossref.org/works/10.1007/s42979-024-02958-3); body read from the Springer-hosted PDF (https://link.springer.com/article/10.1007/s42979-024-02958-3). Note the node is a 2x48-core 9468, not the 9480.

#### sanca2023postmoore
- **Reference:** Viktor Sanca, Anastasia Ailamaki. "Post-Moore's Law Fusion: High-Bandwidth Memory, Accelerators, and Native Half-Precision Processing for CPU-Local Analytics." In *Joint Proceedings of Workshops at the 49th International Conference on Very Large Data Bases (VLDB 2023)*, Workshop on Accelerating Analytics and Data Management Systems (ADMS'23), CEUR Workshop Proceedings Vol. 3462, 2023. URL: https://ceur-ws.org/Vol-3462/ADMS1.pdf (no DOI; no page numbers given)
- **What it shows:** A microbenchmark study of a dual-socket Xeon Max 9480 in SNC4: DDR5 saturates at about 60 GB/s per NUMA region while HBM keeps scaling (about 230 GB/s per region, near 1 TB/s per socket), and data type (FP16/BF16/FP32/FP64) matters until the workload becomes bandwidth-bound. For AMX, one thread using AMX roughly replaces six AVX-512 cores when data sit in local HBM, and only about three when the data are in a remote NUMA region.
- **Relevance:** Shows both the per-NUMA-region bandwidth structure that SNC4 exposes and the interplay of AMX with HBM locality, which is the combination the thesis studies. Useful as a source for "AMX does not remove the need for locality".
- **Where to cite:** Ch.2 `02-xeon-max-processor.tex` (AMX paragraph) and `02b-memory-subsystem.tex` (Clustering and NUMA subsection); Ch.3 `03c-hardware-measurements.tex` (NUMA locality subsection).
- **Verification:** Full text. Read from https://ceur-ws.org/Vol-3462/ADMS1.pdf; volume and authors confirmed on https://ceur-ws.org/Vol-3462/. This is a workshop paper; treat claims as microbenchmark-level.

#### kim2024amx
- **Reference:** Hyungyo Kim, Gaohan Ye, Nachuan Wang, Amir Yazdanbakhsh, Nam Sung Kim. "Exploiting Intel Advanced Matrix Extensions (AMX) for Large Language Model Inference." *IEEE Computer Architecture Letters* 23(1), 2024, pp. 117-120. DOI: 10.1109/LCA.2024.3397747
- **What it shows:** Proposes running part of an LLM on the AMX units of Sapphire Rapids and the rest on a GPU, with a layer-wise policy based on memory requirement and arithmetic intensity, so that parameters kept in host memory do not have to cross PCIe. For OPT-30B with the model held in CPU memory it reports large latency and throughput gains over GPU-only execution.
- **Relevance:** Peer-reviewed evidence that AMX makes SPR CPUs competitive for the compute-heavy parts of LLM inference, and that the placement decision follows arithmetic intensity, the same logic as the thesis's prefill/decode split. It is GPU-assisted, so cite carefully (not a CPU-only result).
- **Where to cite:** Ch.2 `02-xeon-max-processor.tex` (AMX motivation); positioning for future chapter: hybrid placement / conclusion.
- **Verification:** Abstract only. Metadata confirmed via Crossref (https://api.crossref.org/works/10.1109/lca.2024.3397747); abstract read via the Semantic Scholar record for the DOI. IEEE Xplore (https://ieeexplore.ieee.org/document/10538369/) was not retrievable here, so no body text and no page-level numbers were checked.

#### abouelhamayed2025sparamx
- **Reference:** Ahmed F. AbouElhamayed, Jordan Dotzel, Yash Akhauri, Chi-Chih Chang, Sameh Gobriel, J. Pablo Mu{\~n}oz, Vui Seng Chua, Nilesh Jain, Mohamed S. Abdelfattah. "SparAMX: Accelerating Compressed LLMs Token Generation on AMX-powered CPUs." arXiv:2502.12444 [cs.LG], February 2025. https://arxiv.org/abs/2502.12444
- **What it shows:** Builds unstructured-sparse kernels on top of AMX for linear layers and (for the first time, according to the authors) for attention during decode on Sapphire-Rapids-class CPUs, and reports a 1.42x end-to-end latency reduction against stock PyTorch for linear layers and a 1.14x gain for sparse attention.
- **Relevance:** A direct CPU-only decode result that uses AMX; it frames decode as memory-bound on CPUs and shows what software tuning can achieve. Marginal for HBM but useful for positioning the thesis's engine against AMX-aware work.
- **Where to cite:** Positioning for future chapter: engine design (AMX kernels) / related work.
- **Verification:** Abstract only (arXiv abstract page https://arxiv.org/abs/2502.12444). arXiv preprint; no venue version was visible on the page, so I could not confirm a peer-reviewed version.

#### asiminakis2026shambles
- **Reference:** Marios Asiminakis, Polydoros Petrakis, Manolis Marazakis. "Memory Profiling and Migration for Heterogeneous Memory Architectures." arXiv:2609.10554 [cs.DC], v1 July 2026, v2 October 2026. https://arxiv.org/abs/2609.10554
- **What it shows:** SHAMBLES, a kernel patch plus allocator that samples page accesses and migrates chunks between HBM and DDR NUMA nodes without application changes. On a dual-socket Xeon Max 9468 in SNC4, HPCG keeps about 92-94% of all-in-HBM performance with only about 40% of the problem in HBM, DGEMM keeps about 99% with a third of the footprint in HBM, and HBM-as-cache gives essentially the same HPCG rate as HBM-only (57.1 vs 57.2 GF/s on one socket).
- **Relevance:** The nearest HBM/DDR placement-policy study on Xeon Max found. It supports the thesis's hybrid-placement question (what must live in HBM, what can sit in DDR) and gives a second data point that Cache mode can match explicit placement when the working set is cache-friendly.
- **Where to cite:** Positioning for future chapter: hybrid placement / conclusion.
- **Verification:** Full text, via the arXiv HTML page (https://arxiv.org/html/2609.10554); the numbers above were obtained through a summarising page fetch, so check them against the PDF before quoting. arXiv preprint, no venue version found.

#### sodani2016knights
- **Reference:** Avinash Sodani, Roger Gramunt, Jesus Corbal, Ho-Seop Kim, Krishna Vinod, Sundaram Chinthamani, Steven Hutsell, Rajat Agarwal, Yen-Chen Liu. "Knights Landing: Second-Generation Intel Xeon Phi Product." *IEEE Micro* 36(2), 2016, pp. 34-46. DOI: 10.1109/MM.2016.25
- **What it shows:** Describes KNL's 16 GB on-package MCDRAM beside up to 384 GB of DDR4, with its three modes: Cache (MCDRAM as a direct-mapped memory-side cache for all of DDR, tags kept in the ECC bits, needs no software change), Flat (MCDRAM as a separate NUMA node, exposed through the normal NUMA mechanisms and a memkind allocator) and Hybrid (part cache, part flat). It also lists the cluster modes (all-to-all, quadrant, sub-NUMA), and states that Flat gives guaranteed bandwidth while Cache depends on hit rate.
- **Relevance:** The authoritative description of the previous Intel generation that had the same Flat/Cache/Hybrid and Quadrant/SNC choice. The thesis already invokes KNL as an analogue (`02b-memory-subsystem.tex`, line 16); this is the primary source for that statement and for the direct-mapped-cache design.
- **Where to cite:** Ch.2 `02b-memory-subsystem.tex` line ~16 (KNL offered the same Flat/Cache choice) and the "Cache mode in detail" subsection.
- **Verification:** Full text (read from the PDF at https://www.cs.utexas.edu/~pingali/CS395T-2017/papers/Knights-landing.pdf, the IEEE Micro article). Metadata via Crossref (https://api.crossref.org/works/10.1109/MM.2016.25).

#### ramos2017capability
- **Reference:** Sabela Ramos, Torsten Hoefler. "Capability Models for Manycore Memory Systems: A Case-Study with Xeon Phi KNL." *Proc. 2017 IEEE International Parallel and Distributed Processing Symposium (IPDPS)*, 2017, pp. 297-306. DOI: 10.1109/IPDPS.2017.30
- **What it shows:** Systematic microbenchmarks of all KNL memory and cluster configurations give latency and bandwidth tables (for instance, MCDRAM read latency about 160-175 ns versus 130-140 ns for DRAM in flat mode, and cache-mode latency of 158-178 ns). The authors turn these into capability models and use them to design communication algorithms and to explain why a bitonic sort does not benefit from MCDRAM. Their conclusion on modes is that Cache mode eases allocation but has higher latency and loses bandwidth to data that miss, while Flat mode requires deciding which data go where.
- **Relevance:** A rigorous precedent for the thesis's approach (measure the memory tiers first, then model), and a documented case where the high-bandwidth tier is not faster for a latency- or access-pattern-bound workload.
- **Where to cite:** Ch.2 `02b-memory-subsystem.tex` (KNL analogue, line ~16, and Cache mode discussion); Ch.3 `03c-hardware-measurements.tex` (motivating latency-versus-bandwidth measurement); positioning for future chapter: hybrid placement.
- **Verification:** Full text (PDF at https://htor.inf.ethz.ch/publications/img/ramos-hoefler-xeon-phi-knl-analysis.pdf, author copy). Metadata confirmed on the author's publication page (https://htor.inf.ethz.ch/publications/index.php?pub=270) and via Crossref (DOI 10.1109/ipdps.2017.30). Author copy may differ slightly from the IEEE version.

#### doerfler2016roofline
- **Reference:** Douglas Doerfler, Jack Deslippe, Samuel Williams, Leonid Oliker, Brandon Cook, Thorsten Kurth, Mathieu Lobet, Tareq Malas, Jean-Luc Vay, Henri Vincenti. "Applying the Roofline Performance Model to the Intel Xeon Phi Knights Landing Processor." In *High Performance Computing: ISC High Performance 2016 International Workshops*, LNCS 9945, Springer, 2016, pp. 339-353. DOI: 10.1007/978-3-319-46079-6_24
- **What it shows:** Builds a measured Roofline for KNL with the Empirical Roofline Toolkit, in four mode combinations. Floating-point ceilings are the same in all modes; sustained MCDRAM bandwidth is 345 GB/s in Quad-Cache, 372 GB/s in Quad-Flat, 381 in SNC2 and 415 in SNC4 (SNC4 about 20% above Quad-Cache), against 77 GB/s for DDR4. Application kernels are then placed on that Roofline.
- **Relevance:** The KNL precedent for the thesis's own measured-Roofline method (`03b/03c`): measured ceilings per memory tier and per mode, not nominal peaks, and Cache mode giving the lowest sustained bandwidth.
- **Where to cite:** Ch.2 `04-performance-background.tex` (Performance models / Roofline section: measured vs nominal ceilings); Ch.3 `03b-platform-llm.tex` and `03c-hardware-measurements.tex` (measured Rooflines).
- **Verification:** Full text for the abstract, method section and Table 1 (LBL eScholarship copy, https://escholarship.org/uc/item/1xv6g0v3); remaining application sections only skimmed. Metadata (incl. LNCS 9945) from the eScholarship record and Crossref (DOI 10.1007/978-3-319-46079-6_24).

#### allen2017knl
- **Reference:** Tyler Allen, Christopher S. Daley, Douglas Doerfler, Brian Austin, Nicholas J. Wright. "Performance and Energy Usage of Workloads on KNL and Haswell Architectures." In *High Performance Computing Systems: Performance Modeling, Benchmarking, and Simulation (PMBS 2017)*, LNCS, Springer, 2017/2018, pp. 236-249. DOI: 10.1007/978-3-319-72971-8_12
- **What it shows:** Evaluates NERSC-representative workloads on KNL. STREAM reaches 466 GiB/s with MCDRAM in Flat mode but 327 GiB/s in Cache mode, because streaming stores trigger an extra read of the direct-mapped cache; turning off streaming stores in Flat mode lowers it to 347 GiB/s. In Cache mode STREAM also varies from run to run (about 225 to 327 GiB/s over 48 trials) because of conflict misses in the direct-mapped cache, depending on which physical pages the job receives; a kernel module (Zonesort) only partly mitigates this. Cache mode improved every benchmark relative to DDR-only.
- **Relevance:** Best empirical KNL evidence of the Flat-versus-Cache gap and of Cache-mode run-to-run variability, which is what the thesis expects to check on Xeon Max (`03c`: working-set sensitivity in Cache mode; reproducibility).
- **Where to cite:** Ch.2 `02b-memory-subsystem.tex` (Cache mode in detail: conflict and variability); Ch.3 `03c-hardware-measurements.tex` (Working-set sensitivity in Cache mode); Ch.3 methodology / reproducibility (repetition counts).
- **Verification:** Full text (workshop PDF at https://www.dcs.warwick.ac.uk/pmbs/pmbs17/PMBS17/papers/paper6.pdf; read sections 1-5.2). Metadata via Crossref (DOI 10.1007/978-3-319-72971-8_12; "issued" 2017). The LNCS volume number was not confirmed, so none is given; check the Springer page for the volume and the final year (2017 or 2018) before the final build.

#### mccalpin1995balance
- **Reference:** John D. McCalpin. "Memory Bandwidth and Machine Balance in Current High Performance Computers." *IEEE Computer Society Technical Committee on Computer Architecture (TCCA) Newsletter*, December 1995. Author's web copy: https://www.cs.virginia.edu/~mccalpin/papers/balance/
- **What it shows:** Surveys sustained memory bandwidth against floating-point peak across many machines and introduces "machine balance" (the ratio of sustainable bandwidth to compute) as the quantity that predicts application performance better than SPEC scores. It is the reference that the STREAM benchmark asks to be cited with.
- **Relevance:** The conceptual predecessor of the thesis's Roofline reading: bandwidth, not peak FLOP/s, sets decode speed. Cite together with the STREAM entry below.
- **Where to cite:** Ch.2 `04-performance-background.tex` (Performance models); `02b-memory-subsystem.tex` where STREAM is first mentioned (line ~46).
- **Verification:** Abstract-level. The citation string was taken from the STREAM reference page (https://www.cs.virginia.edu/stream/ref.html); the content was checked on the author's web copy, whose title on the page is "A Survey of Memory Bandwidth and Machine Balance in Current High Performance Computers" and which carries no explicit venue or date, so the newsletter venue and the December 1995 date rest on the STREAM reference page alone. No DOI exists.

#### mccalpin2007stream
- **Reference:** John D. McCalpin. "STREAM: Sustainable Memory Bandwidth in High Performance Computers." Technical report / benchmark, University of Virginia, 1991-2007 (continuing). https://www.cs.virginia.edu/stream/
- **What it shows:** The benchmark's own page describes STREAM as a simple synthetic benchmark of sustainable memory bandwidth and the matching compute rate for simple vector kernels, with results reported in MB/s. The page also says to cite this report for published STREAM results.
- **Relevance:** The thesis uses STREAM figures (its own and published ones) as the bandwidth ceiling for Roofline. This is the correct citation for the benchmark itself.
- **Where to cite:** Ch.2 `02b-memory-subsystem.tex` line ~46 ("Published STREAM measurements"); Ch.3 `03c-hardware-measurements.tex` where STREAM Triad is first used.
- **Verification:** Web page only (https://www.cs.virginia.edu/stream/ and https://www.cs.virginia.edu/stream/ref.html); there is no formal publication or DOI. Kernel definitions are not on the pages I could fetch, so do not describe the four kernels from this source without checking the benchmark source code.

---

### Already in bib (cite these in the places listed)

- `williams2009roofline` (Roofline, CACM 2009): Ch.2 `04-performance-background.tex` Performance models; Ch.3 `03b-platform-llm.tex`. Pair with `doerfler2016roofline` for a measured-Roofline precedent.
- `little1961proof` (Little's law, Operations Research 9(3), 1961): `04-performance-background.tex` "Bandwidth requires concurrency". Pair with `mccalpin2023bandwidth`, which applies it to Xeon Max.
- `ibeid2025aurora` (ISC 2025): Aurora Xeon Max Flat/Cache/Quad/SNC4 study; already cited at `01-cpu-memory-systems.tex` line 40. Also cite in `02b-memory-subsystem.tex` HBM modes.
- `reguly2023xeonmax`: currently an arXiv `@misc`. A peer-reviewed version exists: Istvan Z. Reguly, "Comparative evaluation of bandwidth-bound applications on the Intel Xeon CPU MAX Series," *Proceedings of the SC '23 Workshops of the International Conference on High Performance Computing, Network, Storage, and Analysis*, ACM, 2023, pp. 1236-1244, DOI 10.1145/3624062.3624195 (metadata from Crossref https://api.crossref.org/works/10.1145/3624062.3624195). Recommend updating the existing entry rather than adding a second one (I did not edit references.bib). Body (ar5iv): benchmarks the 9480 in HBM-only mode with SNC4; BabelStream Triad reaches about 1446 GB/s (about 55% of peak) with standard flags and about 1643 GB/s (about 63%) with streaming-store flags; speedups of 2.0-4.3x over Ice Lake/Milan-X.
- `peng2017hybridmemory` (IPDPSW 2017): KNL MCDRAM Flat/Cache/Hybrid study; the existing citation at `02b-memory-subsystem.tex` line 17 is appropriate, now backed by `sodani2016knights` and `allen2017knl`.
- `nassif2022sapphire` (ISSCC 2022, pp. 44-46): author list in the existing entry ("and others") is consistent with Crossref (first four: Nassif, Munch, Molnar, Pasdast; DOI 10.1109/ISSCC42614.2022.9731107). Consider adding the DOI to that entry.
- `intelmaxoverview`, `intelmaxtuning`, `lp1738`, `na2024llmcpu`: already present; no changes proposed.

### Dropped leads

- Biswas, "Sapphire Rapids," Hot Chips 33, 2021 (DOI 10.1109/HCS52781.2021.9566865, pp. 1-22): registry record confirmed, but I could not read the slides or an abstract, so no content was verified. Not entered. The existing ISSCC entry and Intel manuals already cover the architecture.
- Sodani, "Knights Landing (KNL): 2nd Generation Intel Xeon Phi processor," Hot Chips 27, 2015 (DOI 10.1109/HotChips.2015.7477467): metadata only; the IEEE Micro article above supersedes it.
- Gianos, "Architecting for Flexibility and Value with Next Gen Intel Xeon Processors," Hot Chips 35, 2023 (DOI 10.1109/HCS59251.2023.10254694): surfaced by Crossref but not checked for Xeon Max content. Dropped.
- Shipman et al., "Early Performance Results on 4th Gen Intel Xeon Scalable Processors with DDR and ... Sapphire Rapids with HBM," LANL/OSTI report, 2022 (DOI 10.2172/1898330): a report, not peer-reviewed, and I did not read it. Dropped (the Siegmann paper summarises its headline result only second-hand).
- Laukemann, Hager, Wellein, "Microarchitectural comparison and in-core modeling ... Grace, Sapphire Rapids, and Genoa," SC24-W, pp. 1405-1412 (DOI 10.1109/SCW63240.2024.00181; arXiv 2409.08108): confirmed to exist, but its content is in-core instruction modelling (OSACA), not memory or AMX, so not relevant enough. Not entered.
- Afzal, Hager, Wellein, SPEChpc 2021 on Ice Lake and Sapphire Rapids, SC23 Workshops (DOI 10.1145/3624062.3624197): confirmed to exist, but concerns DDR5 SPR nodes and energy, not HBM. Not entered.
- Arslan, "HBM Contribution to Intel Sapphire Rapids for Geophysical Workloads," EAGE HPC Workshop 2023 (DOI 10.3997/2214-4609.2023630020): registry record found, content not accessible. Dropped.
- Intel AMX "7.8x faster than AVX-512 VNNI" and similar figures: vendor claims from Intel Architecture Day material only (already in the bib as `intelarchday2021`); no independent AMX microbenchmark paper (throughput/latency of TMUL against AVX-512) was found. Gap: the thesis's AMX peak values remain nominal, supported only by `siegmann2024sapphire` and `sanca2023postmoore` for measured behaviour.
- A dedicated Xeon Max Flat-vs-Cache-vs-HBM-only characterisation outside Aurora: none found beyond `ibeid2025aurora`, `reguly2023xeonmax` (HBM-only) and `asiminakis2026shambles` (cache vs HBM-only for HPCG). Wang et al. and McCalpin (2023) compare HBM-only against DDR-only nodes.
- No Aurora study other than `ibeid2025aurora` and `goto2026aurorahpl` (both already in the bib) was found that is specific to Xeon Max memory modes.


---

## Theme 2 – Memory tiering and bandwidth aggregation

Scope: hardware-managed DRAM caches vs software placement, OS/runtime tiering, and work that spreads traffic over heterogeneous tiers to add their bandwidths. Every entry was checked against a DOI/publisher record (Crossref DOI registry metadata, USENIX or arXiv pages) and, where marked "full text", against a PDF that was actually read. Paraphrases are mine. "Aggregates bandwidth" is used only where the source itself shows that traffic is deliberately split over both tiers to raise total throughput.

Key caveat for the thesis: none of the verified papers measures concurrent HBM+DDR use on Xeon Max in Flat mode. The closest evidence is (a) the BW-AWARE and BATMAN simulations of a 4-8x HBM/DDR-like bandwidth ratio, and (b) real-hardware DDR+CXL weighted interleaving (Caption, Camp, Micron). The thesis result would therefore be a new measurement, not a replication. Note also that the DDR5/HBM ratio on a Xeon Max 9480 socket (about 1:5 in peak terms per the existing hardware sources) is closer to BATMAN's 4x-8x case than to the 1:1-ish DDR/CXL cases.

---

#### agarwal2015bwaware
- Agarwal, N., Nellans, D., Stephenson, M., O'Connor, M., Keckler, S. W. "Page Placement Strategies for GPUs within Heterogeneous Memory Systems." ASPLOS '15, Istanbul, 14-18 March 2015, pp. 607-618. DOI 10.1145/2694344.2694381.
- What it shows: In a GPU system with a high-bandwidth and a high-capacity memory, the policy it calls BW-AWARE puts pages in the ratio of the memories' aggregate bandwidths, without knowing page hotness, so that both pools serve requests at once. Simulation (not real hardware) gives 35% and 18% average gains over the Linux INTERLEAVE and LOCAL policies. A profile-plus-annotation scheme then gets within about 90% of an oracle placement.
- Relevance: **Aggregates bandwidth** (explicitly, by construction). This is the earliest clean statement of the principle the hybrid HBM+DDR experiment tests: under bandwidth-bound access, the optimal split follows the bandwidth ratio, not "everything in the fast tier". Caveats: simulated GPU, uniform-access derivation, derivation assumes enough memory-level parallelism to saturate both pools.
- Where to cite: positioning for future chapter: hybrid placement / experiments (static mixed fraction vs bandwidth ratio); also related-work paragraph in the Ch.3 methodology rationale (`07-thesis-methodology.tex`, where mixed fractions are motivated).
- Verification: full text; whole paper read (https://research.nvidia.com/sites/default/files/pubs/2015-03_Page-Placement-Strategies/agarwal.asplos2015.pdf; DOI metadata via Crossref).

#### chou2017batman
- Chou, C., Jaleel, A., Qureshi, M. "BATMAN: Techniques for Maximizing System Bandwidth of Memory Systems with Stacked-DRAM." MEMSYS '17 (International Symposium on Memory Systems), Alexandria VA, 2-5 October 2017, pp. 268-280. DOI 10.1145/3132402.3132404.
- What it shows: When commodity DRAM supplies a meaningful share of total bandwidth, steering as many accesses as possible to the stacked DRAM wastes bandwidth. BATMAN keeps the fraction of accesses served by the fast memory near a "target access rate" equal to its share of total bandwidth, by blocking promotion into, or proactively evicting from, the fast memory once it is over target. It is shown for both a hardware-managed cache mode and an OS-managed flat mode; average gains are 11% (cache) and 10% (flat) on a simulated 4 GB fast + 32 GB slow system (fast tier 4x the bandwidth of the slow one, modelled after a KNL-like configuration).
- Relevance: **Aggregates bandwidth** in both Cache and Flat configurations; this is the direct architectural precedent for the thesis question and the only verified paper that states the "cache mode vs flat mode" bandwidth-balancing trade-off. Simulation only, runs a single bandwidth ratio of 4x in the main results.
- Where to cite: positioning for future chapter: hybrid placement / experiments (why best split ~ bandwidth share) and Cache-vs-Flat discussion (`02b-memory-subsystem.tex` "Cache mode in detail" could carry one sentence that hardware Cache mode cannot throttle fast-tier hit rate).
- Verification: full text (https://fast.cc.gatech.edu/papers/MEMSYS_2017_1.pdf, authors' copy; title/pages matched to Crossref).

#### sun2023cxl
- Sun, Y., Yuan, Y., Yu, Z., Kuper, R., Song, C., Huang, J., Ji, H., Agarwal, S., Lou, J., Jeong, I., Wang, R., Ahn, J. H., Xu, T., Kim, N. S. "Demystifying CXL Memory with Genuine CXL-Ready Systems and Devices." MICRO '23 (56th IEEE/ACM Int. Symp. on Microarchitecture), Toronto, 28 October-1 November 2023, pp. 105-121. DOI 10.1145/3613424.3614256.
- What it shows: First evaluation on real CXL devices attached to Sapphire Rapids, showing where emulated (remote-NUMA) CXL misleads. It proposes Caption, an OS-level policy that keeps tuning the percentage of newly allocated pages sent to CXL memory from bandwidth capability, co-runner memory intensity and measured average access latency. Caption outperforms the better of the static 100% DDR and 50% DDR allocations by up to about 24% on SPEC/Redis/DLRM mixes, at a steady state of roughly 29-41% of pages on CXL.
- Relevance: **Aggregates bandwidth**: the CXL device is used explicitly as a bandwidth expander next to DDR, and the best split is neither 0% nor "hot-only". Same CPU generation as Xeon Max (Sapphire Rapids). Caution: the slow tier here is added capacity-oriented memory with its own link, not a faster tier; the sign of the benefit (slow tier helps only when DDR saturates) is the point of transfer.
- Where to cite: positioning for future chapter: hybrid placement (dynamic ratio tuning as engine-design option) and experiments (static split baseline); related work on bandwidth expansion.
- Verification: full text (arXiv v4 of the paper, https://arxiv.org/abs/2303.15375; the arXiv front matter points to the MICRO 2023 DOI; metadata checked via Crossref).

#### liu2026camp
- Liu, J., Xu, H., Berger, D. S., Aguilera, M. K., Li, H. "Performance Predictability in Heterogeneous Memory." ASPLOS '26 (31st ACM Int. Conf. on Architectural Support for Programming Languages and Operating Systems, Volume 2), Pittsburgh, 22-26 March 2026, pp. 1413-1429. DOI 10.1145/3779212.3790201.
- What it shows: A counter-based framework (Camp) that predicts slowdown on DRAM+CXL/NUMA, together with a closed-form model of software weighted interleaving across DRAM-CXL ratios. A derived "Best-shot" interleaving policy chooses the ratio analytically; on 265 workloads and three CXL devices the paper reports 91-97% prediction accuracy (within 10% error) and up to 21% gain over existing tiering/interleaving policies.
- Relevance: **Aggregates bandwidth** (weighted interleave) and is the strongest recent model for choosing the split. Also states that latency-bound workloads are hurt by aggressive interleaving, which is relevant to the decode (bandwidth-bound) versus prefill/short-context distinction. Tier pair is DRAM/CXL, not HBM/DDR.
- Where to cite: positioning for future chapter: hybrid placement / experiments (model to predict best fraction; compare thesis measured optimum to model) and conclusion (future work).
- Verification: full text (PDF at https://people.cs.vt.edu/~jinshu/docs/papers/Camp_ASPLOS.pdf, authors' copy; page range from Crossref).

#### sehgal2024micronweighted
- Sehgal, R., Tanna, V., Petrucci, V., Godbole, A. "Optimizing System Memory Bandwidth with Micron CXL Memory Expansion Modules on Intel Xeon 6 Processors." arXiv:2412.12491 [cs.OS], 17 December 2024. DOI 10.48550/arXiv.2412.12491. (Vendor-authored preprint; no peer-reviewed version found.)
- What it shows: Eight Micron CXL modules plus 12 DDR5 channels on a Xeon 6900P, exposed as NUMA nodes and page-interleaved with Linux 6.9+ weighted interleaving. Reported bandwidth gains over DDR-only are 24% for read-only traffic and up to 39% for mixed read/write; the best weights shift with load (the paper shows ratios near 9:1 at low load moving to about 3:1 under high load) and the geometric-mean speed-up across their HPC/AI set is 24%.
- Relevance: **Aggregates bandwidth** on real hardware using the exact Linux mechanism (weighted interleave) available on a Xeon Max system for HBM/DDR nodes, provided the kernel is new enough. It is the practical "how" for a static HBM:DDR ratio sweep. Weakness: vendor study, CXL not HBM.
- Where to cite: positioning for future chapter: experiments (use of `MPOL_WEIGHTED_INTERLEAVE`-style policy as the static-fraction baseline, with caveat that the CRESCO8 kernel must support it; check before citing as available) and a footnote beside the existing `linuxnumapolicy2026`.
- Verification: full text (https://arxiv.org/pdf/2412.12491; abstract page https://arxiv.org/abs/2412.12491).

#### vuppalapati2024colloid
- Vuppalapati, M., Agarwal, R. "Tiered Memory Management: Access Latency is the Key!" SOSP '24 (ACM SIGOPS 30th Symposium on Operating Systems Principles), Austin, 4-6 November 2024, pp. 79-94. DOI 10.1145/3694715.3695968.
- What it shows (as stated in the authors' SOSP slides): hotness-based systems such as HeMem, TPP and MEMTIS implicitly assume the default tier always has lower access latency; once the default tier's memory controller queues up, loaded latency there can exceed that of the alternate tier, and packing the hottest pages into it stops being optimal. The principle, called Colloid, is to adapt page placement until the loaded access latencies of the tiers are balanced; it is integrated into HeMem, TPP and MEMTIS, and the slides report a 1.31x gap between HeMem and a manually found best placement on a motivating example.
- Relevance: **Aggregates bandwidth in effect** (moves hot pages to the slower tier when the fast tier is congested), but the control variable is loaded latency rather than bandwidth share. A later paper (Soar/Alto, below) reports that Colloid helps when the fast tier saturates and can hurt otherwise. Evaluated with a remote-socket NUMA emulation rather than real CXL/HBM.
- Where to cite: positioning for future chapter: hybrid placement (latency-balance as an alternative to bandwidth-ratio balancing) and engine design (adaptive allocator).
- Verification: **abstract/slides only**: the ACM page returned 403 and the full paper PDF was not obtained; content taken from the authors' slides (https://cs.cornell.edu/~midhul/slides/colloid-slides-sosp24.pdf) and a description in the Soar/Alto paper; title, authors, pages and DOI from Crossref. Re-check the paper body before making a stronger claim.

#### maruf2023tpp
- Maruf, H. A., Wang, H., Dhanotia, A., Weiner, J., Agarwal, N., Bhattacharya, P., Petersen, C., Chowdhury, M., Kanaujia, S., Chauhan, P. "TPP: Transparent Page Placement for CXL-Enabled Tiered-Memory." ASPLOS '23 (Volume 3), 25-29 March 2023, pp. 742-755. DOI 10.1145/3582016.3582063.
- What it shows: A Linux mechanism, developed by authors at Meta and NVIDIA with Michigan, that promotes hot pages to local DRAM and demotes cold pages to CXL memory with lightweight reclaim and sampling-based promotion. It is built around the idea of keeping hot data in the fast tier.
- Relevance: **Fast-tier-first** policy; this is the baseline that "bandwidth-aware" work argues against. The paper itself remarks, in its discussion section, that for bandwidth-bound applications the CXL link adds bandwidth and a proper policy should place bandwidth-heavy, latency-insensitive pages there, and leaves this open.
- Where to cite: positioning for future chapter: hybrid placement (what the default Linux tiering would do on Xeon Max if HBM were treated as a CPU-less top tier; contrast with Flat-mode splits) and related work on OS tiering.
- Verification: full text (arXiv v2 https://arxiv.org/abs/2206.02878; DOI metadata via Crossref).

#### raybuck2021hemem
- Raybuck, A., Stamler, T., Zhang, W., Erez, M., Peter, S. "HeMem: Scalable Tiered Memory Management for Big Data Applications and Real NVM." SOSP '21, 26-29 October 2021, pp. 392-407. DOI 10.1145/3477132.3483550.
- What it shows: A user-level tiered-memory manager for DRAM plus Optane NVM that samples accesses through CPU event sampling (PEBS), migrates asynchronously by DMA, keeps small or write-heavy structures in DRAM, and uses spare bandwidth for background migration. It is evaluated against hardware-managed (Memory-mode) tiering on real Optane hardware.
- Relevance: **Fast-tier-first** (hot pages to DRAM); NVM is a capacity tier, not a bandwidth contributor, so no aggregation. Useful as the canonical user-space runtime and as a comparison between hardware-managed and software-managed placement on a real two-tier machine, which parallels Cache vs Flat on Xeon Max.
- Where to cite: positioning for future chapter: hybrid placement / related work on runtime tiering.
- Verification: full text (accepted manuscript https://par.nsf.gov/servlets/purl/10337601; title/subtitle/pages checked against Crossref).

#### lee2023memtis
- Lee, T., Monga, S. K., Min, C., Eom, Y. I. "MEMTIS: Efficient Memory Tiering with Dynamic Page Classification and Page Size Determination." SOSP '23, 23-26 October 2023, pp. 17-34. DOI 10.1145/3600006.3613167.
- What it shows: Replaces fixed hotness thresholds by using the distribution of page access counts to size the hot set to the fast-tier capacity, and decides dynamically whether to keep or split huge pages. Reports up to 169% improvement over prior tiering systems (up to 33.6% over the best of them).
- Relevance: **Fast-tier-first** (hot set sized to the fast-tier capacity); no bandwidth aggregation. Included because it is the current strongest "classic" tiering baseline and a huge-page-aware one, which matters for 2 MB/1 GB weight mappings.
- Where to cite: positioning for future chapter: related work on OS tiering (single sentence).
- Verification: **abstract only** (abstract from the publisher record via Semantic Scholar; ACM page not reachable; metadata from Crossref).

#### yan2019nimble
- Yan, Z., Lustig, D., Nellans, D., Bhattacharjee, A. "Nimble Page Management for Tiered Memory Systems." ASPLOS '19, Providence, 13-17 April 2019, pp. 331-345. DOI 10.1145/3297858.3304024.
- What it shows: OS support in Linux that reuses existing page-tracking structures, adds transparent huge page migration, multi-threaded and concurrent migration and page exchange, raising raw migration throughput by more than 15x and application performance by about 40% on a multi-level disaggregated memory.
- Relevance: **Fast-tier-first** with an emphasis on migration cost. For this thesis it is the argument for avoiding migration in the decode loop: weights are static, so a one-time static split sidesteps the migration problem entirely.
- Where to cite: positioning for future chapter: hybrid placement (why static placement is attractive for weights); related work on OS tiering.
- Verification: **abstract only** (publisher abstract via Semantic Scholar; metadata via Crossref).

#### kim2021autotiering
- Kim, J., Choe, W., Ahn, J. "Exploring the Design Space of Page Management for Multi-Tiered Memory Systems" (system name: AutoTiering). 2021 USENIX Annual Technical Conference (ATC '21), 14-16 July 2021, pp. 715-728. URL https://www.usenix.org/conference/atc21/presentation/kim-jonghyeon.
- What it shows: Linux page management treats memory as locality domains only; on DRAM+Optane nodes performance also depends on which tier a page sits in. The paper explores placement and migration alternatives (including placing and migrating across tiers rather than only to the local node) and reports significant gains over stock Linux with AutoNUMA-style balancing.
- Relevance: **Fast-tier-first**; its value is the baseline description of how AutoNUMA-era Linux behaves when tiers differ in speed. Not about bandwidth aggregation.
- Where to cite: positioning for future chapter: related work on OS tiering; baseline description when explaining why Flat mode needs explicit `numactl`/policy (`02b-memory-subsystem.tex` Flat mode item).
- Verification: full text (https://www.usenix.org/system/files/atc21-kim-jonghyeon.pdf; USENIX page checked for pages and venue).

#### liu2025soaralto
- Liu, J., Hadian, H., Xu, H., Li, H. "Tiered Memory Management Beyond Hotness." 19th USENIX Symposium on Operating Systems Design and Implementation (OSDI '25), Boston, July 2025, pp. 731-747. URL https://www.usenix.org/conference/osdi25/presentation/liu.
- What it shows: Hotness is not the same as performance impact. The paper defines amortized offcore latency (AOL), which accounts for both latency and memory-level parallelism, and builds Soar (profile-guided object allocation by performance contribution) and Alto (throttling of unnecessary page migrations). Reports up to 12.4x over four tiering systems, losing at most 3% in a few cases. It includes experiments under bandwidth contention on the fast tier.
- Relevance: **Neither pure fast-tier-first nor explicit aggregation**: placement is object-level and driven by MLP-aware cost, which is closer to the thesis idea of treating weights and KV cache as different objects with different access behaviour. Not an HBM/DDR bandwidth-sum study.
- Where to cite: positioning for future chapter: hybrid placement (object-level placement of weights vs KV cache); engine design.
- Verification: full text (https://people.cs.vt.edu/jinshu/docs/papers/SoarAlto_OSDI.pdf; pages and venue from the USENIX page).

#### yu2017banshee
- Yu, X., Hughes, C. J., Satish, N., Mutlu, O., Devadas, S. "Banshee: Bandwidth-Efficient DRAM Caching via Software/Hardware Cooperation." MICRO-50, Cambridge MA, 14-18 October 2017, pp. 1-14. DOI 10.1145/3123939.3124555.
- What it shows: In-package DRAM used as a cache has high bandwidth but similar latency to off-package DRAM, so prior caches that optimised hit latency waste in- and off-package bandwidth on tag, replacement and fill traffic. Banshee tracks page placement through page-table/TLB bits with lazy coherence and uses a frequency-based, bandwidth-aware replacement policy to cut that traffic.
- Relevance: **Caching** (hardware-managed DRAM cache). It does not combine the bandwidth of the two tiers; its point is that Cache mode spends bandwidth on bookkeeping and fills. This is the architectural argument for expecting Cache mode on Xeon Max to lose to an explicit Flat-mode design when working sets exceed the cache.
- Where to cite: `02b-memory-subsystem.tex` "Cache mode in detail" (bandwidth overhead of DRAM caches); positioning for future chapter: experiments (Cache vs Flat comparison).
- Verification: full text (arXiv https://arxiv.org/abs/1704.02677, abstract and design sections read; DOI metadata via Crossref).

#### jevdjic2014unison
- Jevdjic, D., Loh, G. H., Kaynak, C., Falsafi, B. "Unison Cache: A Scalable and Effective Die-Stacked DRAM Cache." MICRO-47, Cambridge UK, 13-17 December 2014, pp. 25-37. DOI 10.1109/MICRO.2014.51.
- What it shows: A page-granularity die-stacked DRAM cache that stores tags in the stacked DRAM (as Alloy Cache does) while predicting which blocks within a page will be used, to keep hit rate high without tens of MB of SRAM tags and without wasting off-chip bandwidth on untouched blocks.
- Relevance: **Caching**. Background for the design space behind HBM-as-cache and why granularity and tag placement matter, not a bandwidth-aggregation result.
- Where to cite: `02b-memory-subsystem.tex` "Cache mode in detail" (one sentence of design-space context); related work.
- Verification: full text (author copy via EPFL Infoscience, https://infoscience.epfl.ch/; DOI metadata via Crossref).

#### qureshi2012alloy
- Qureshi, M. K., Loh, G. H. "Fundamental Latency Trade-off in Architecting DRAM Caches: Outperforming Impractical SRAM-Tags with a Simple and Practical Design." MICRO-45, Vancouver, 1-5 December 2012, pp. 235-246. DOI 10.1109/MICRO.2012.30. (The authors' copy prints "Trade-offs"; the IEEE/Crossref title is singular, which the bib follows.)
- What it shows: Optimise a large DRAM cache for hit latency first and hit rate second. The Alloy Cache puts tag and data in one burst (direct-mapped) and adds a small Memory Access Predictor to start the miss path early, outperforming a serialised-tag design and an impractical SRAM-tag design.
- Relevance: **Caching**. Defines the direct-mapped-with-tag-in-DRAM pattern that is a reasonable reference point for how a memory-side HBM cache behaves; not about aggregating bandwidth. I did not verify which organisation Intel's Xeon Max memory-side cache actually uses; do not claim it follows Alloy without an Intel source.
- Where to cite: `02b-memory-subsystem.tex` "Cache mode in detail" (only as background on DRAM-cache design trade-offs).
- Verification: full text (authors' copy https://fast.cc.gatech.edu/papers/MICRO_2012_1.pdf, abstract and introduction read).

#### dulloor2016xmem
- Dulloor, S. R., Roy, A., Zhao, Z., Sundaram, N., Satish, N., Sankaran, R., Jackson, J., Schwan, K. "Data Tiering in Heterogeneous Memory Systems." EuroSys '16, London, 18-21 April 2016, pp. 1-16. DOI 10.1145/2901318.2901344.
- What it shows: Studies key-value store, in-memory database and graph workloads on an emulated mix of fast DRAM and slower NVM, and presents X-Mem, an allocation-time interface plus profiling tools that place data structures. With guided placement and DRAM at 6-25% of the footprint, slowdown against all-DRAM is 13-40% compared with much larger slowdowns for unguided placement.
- Relevance: **Fast-tier-first, by data structure**: the first widely cited argument that placement should be decided per data structure (what the thesis calls weights vs KV cache), from the structure's access pattern, rather than per page. It does not aggregate bandwidth.
- Where to cite: positioning for future chapter: hybrid placement / engine design (per-object placement of weights, KV cache and activations).
- Verification: abstract and introduction only of the full paper (copy at https://courses.grainger.illinois.edu/ECE598MS/fa2021/papers/paper121.pdf; metadata via Crossref).

---

### Dropped leads

- Goglin, B. "Exposing the Locality of Heterogeneous Memory Architectures to HPC Applications", MEMSYS '16, pp. 30-39, DOI 10.1145/2989081.2989115 (hwloc heterogeneous-memory interface): DOI/metadata confirmed via Crossref, but the HAL copy was blocked and no abstract could be read. Re-verify via the HAL or ACM page before citing; would belong in `03-cresco8-cluster.tex` / `02b-memory-subsystem.tex` next to hwloc.
- Meswani et al., "Heterogeneous Memory Architectures: A HW/SW Approach for Mixing Die-Stacked and Off-Package Memories", HPCA 2015, pp. 126-136, DOI 10.1109/HPCA.2015.7056027: metadata confirmed via Crossref; abstract/full text not reachable, so content unverified.
- Ramos and Hoefler, "Capability Models for Manycore Memory Systems: A Case-Study with Xeon Phi KNL", IPDPS 2017, pp. 297-306, DOI 10.1109/IPDPS.2017.30: metadata confirmed, content unverified (KNL MCDRAM flat vs cache models).
- Dashti et al., "Traffic Management: A Holistic Approach to Memory Placement on NUMA Systems" (Carrefour), ASPLOS '13, pp. 381-394, DOI 10.1145/2451116.2451157: metadata confirmed, content unverified; also its focus is NUMA contention, not heterogeneous tiers.
- Liu et al., "Dissecting CXL Memory Performance at Scale" (arXiv:2409.14317, SupMario): content checked, but it is a preprint whose results appear in the peer-reviewed Camp (ASPLOS '26) and Soar/Alto (OSDI '25) papers; cite those instead.
- Yang et al., "Architectural and System Implications of CXL-enabled Tiered Memory" (arXiv:2503.17864): only the title page was read, not enough to characterise.
- Lebedev et al., "Demystifying CXL Memory Bandwidth Expansion for Analytical Workloads" (ADMS 2025) and Huang et al., "Hash Joins Meet CXL" (CIDR 2026): seen only as citations in Camp; not located.
- Pond (ASPLOS '23), Kleio, MemStrata (OSDI '24): not checked; Pond and MemStrata are about CXL pooling/colocation, not directly relevant.
- McCalpin, ISC 2023 IXPUG slides on Sapphire Rapids bandwidth limits (https://www.ixpug.org/images/docs/ISC23/McCalpin_SPR_BW_limits_2023-05-24_final.pdf): only seen in a search snippet, non-peer-reviewed; the snippet indicates that per-core concurrency limits the bandwidth a Xeon Max core set can pull from HBM, which matters for how much DDR can add. Read it before relying on this.
- AutoNUMA, memkind, hwloc memory attributes: no peer-reviewed paper identified; cite the Linux documentation (already `linuxnumapolicy2026`) and the hwloc/memkind project pages if needed.
- No paper was found that measures simultaneous HBM and DDR bandwidth on Xeon Max in Flat mode. The Aurora study (already in the bib as `ibeid2025aurora`, arXiv:2504.03632) was searched for interleaved HBM+DDR runs; its text discusses HBM and DDR as separate Flat-mode NUMA nodes and I found no combined-use result.

### Already in bib

- `peng2017hybridmemory` (hybrid memory on KNL, flat vs cache): cite in `02b-memory-subsystem.tex` when contrasting Flat and Cache mode and in future related work as the KNL precedent.
- `reguly2023xeonmax` and `ibeid2025aurora`: Xeon Max HBM vs DDR evaluations; cite as the measured-platform context for the hybrid experiment (neither tests a combined split as far as checked).
- `fang2025kvplacement`, `jang2026itme`, `lu2026thinfer`, `jang2026hymcache`: LLM-specific tiering or placement; pair with `agarwal2015bwaware`/`chou2017batman` to say that the bandwidth-balancing idea is not yet shown for CPU LLM inference.
- `linuxnumapolicy2026`: kernel NUMA policy documentation; check that the version cited lists weighted interleave before using it as the reference for that feature.
- `lp1738`, `intelmaxtuning`, `intelmax`, `intelmaxoverview`: Intel/Lenovo Flat/Cache mode documentation for the hardware part of the argument.


---

## Theme 3 – LLM inference systems

Verification levels below are honest: pages were read through a fetch tool that summarises the page, so "abstract only" means title/authors/venue/pages/abstract were confirmed from the official page, not the body text. Round 2 added full-text checks for the three entries marked "full text". Bib file: `theme3-llm-systems.bib` (18 new entries, none colliding with existing keys).

### New entries

#### agrawal2024sarathi
- Agrawal, Kedia, Panwar, Mohan, Kwatra, Gulavani, Tumanov, Ramjee. "Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve." OSDI 2024, pp. 117-134. https://www.usenix.org/conference/osdi24/presentation/agrawal (no DOI on page; ISBN 978-1-939133-40-3)
- Shows: prefill is compute-heavy and decode is bandwidth-heavy, and mixing them in one batch hurts either throughput or latency. Sarathi-Serve splits prefills into near-equal chunks so new requests can join without stalling decodes, and reports higher capacity under tail-latency limits than vLLM on GPUs.
- Relevance: this is the source of the "chunked prefill" strategy; it supports the claim that logical phases can be scheduled differently without changing the dependency.
- Cite: `00c-autoregressive-kv.tex` l.32 ("Chunked prompt processing and other execution strategies...") currently has no citation; also `00b-inference-engines.tex` ~l.39-45 beside Orca/vLLM. Positioning for engine design (whether the C engine chunks prefill).
- Verification: abstract only; https://www.usenix.org/conference/osdi24/presentation/agrawal

#### zhong2024distserve
- Zhong, Liu, Chen, Hu, Zhu, Liu, Jin, Zhang. "DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving." OSDI 2024, pp. 193-210. https://www.usenix.org/conference/osdi24/presentation/zhong-yinmin
- Shows: running prefill and decode on separate GPUs removes their mutual interference, with per-phase resource and parallelism choices driven by TTFT and TPOT targets.
- Relevance: motivates treating prefill and decode as distinct regimes (compute- vs memory-bound) and defining TTFT/TPOT; disaggregation itself is out of scope on a single node, so cite as positioning.
- Cite: `00c-autoregressive-kv.tex` ~l.22-33 (phases); `05-inference-metrics.tex` TTFT/TPOT definitions (~l.100-115); future-work/conclusion.
- Verification: abstract only; URL above.

#### patel2024splitwise
- Patel, Choukse, Zhang, Shah, Goiri, Maleki, Bianchini. "Splitwise: Efficient Generative LLM Inference Using Phase Splitting." ISCA 2024, pp. 118-132, doi:10.1109/ISCA59077.2024.00019.
- Shows: the prompt phase is compute-intensive while token generation is memory-intensive, so the phases can run on different machines/hardware with KV state transferred between them; reports throughput/cost gains.
- Relevance: hardware-level framing of the two phases and of KV transfer cost; useful for an HBM-vs-DDR heterogeneity argument.
- Cite: `04-performance-background.tex` ~l.260 ("Prefill's weight reuse and low-batch decode's smaller reuse motivate separate phase analysis" is cited only to na2024llmcpu); positioning for conclusion.
- Verification: full text (Sections I, II-B, III-C, III-E, III-F, III-G, V-A and Table I of https://arxiv.org/html/2311.18677v2) for the claims below; metadata from the ISCA PDF footer (https://www.cs.cmu.edu/~18742/papers/Patel2024.pdf) and the Microsoft Research page. IEEE Xplore page returned nothing.
- Paper's own statements (arXiv v2): Section I describes the prompt phase as computationally intensive and the token-generation phase as limited by memory bandwidth and capacity; Section III-C attributes near-linear TTFT growth to the prompt phase being compute-bound; Section III-E (Insight V) says batching in the prompt phase is compute-bound while the token phase is limited by memory capacity; Section III-F calls the token phase memory-bound. Hardware: BLOOM-176B and Llama-70B on vLLM on an 8x H100 machine (Section III); phase comparisons on DGX-A100 and DGX-H100 (Section III-G, Table I); the evaluation prototype ran on two DGX-A100 and two DGX-H100 Azure VMs (Section V-A). All measurements are GPU; none are CPU.

#### dao2022flashattention
- Dao, Fu, Ermon, Rudra, Re. "FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness." NeurIPS 35, 2022, doi:10.52202/068431-1189. (Page range not confirmed, omitted.)
- Shows: exact attention can be reorganised to cut traffic between slow large memory and small fast memory, with proven lower memory-access counts than the standard implementation.
- Relevance: canonical example that attention is limited by data movement rather than FLOPs; justifies tiling/fused attention in the thesis engine and in baselines.
- Cite: `00c-autoregressive-kv.tex` attention discussion; `04-performance-background.tex` "Temporary buffers can contribute significant traffic when intermediate results are materialised" (~l.289), currently uncited.
- Verification: abstract only; https://proceedings.neurips.cc/paper_files/paper/2022/hash/67d57c32e20fd0a7a302cb81d36e40d5-Abstract-Conference.html and https://arxiv.org/abs/2205.14135

#### dao2024flashattention2
- Dao. "FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning." ICLR 2024. https://arxiv.org/abs/2307.08691
- Shows: improves FlashAttention's GPU utilisation by fewer non-matmul operations and better work partitioning across thread blocks and warps; roughly twice as fast.
- Relevance: secondary to FA1 (GPU-specific); cite only if the thesis discusses fused attention kernels.
- Cite: same place as FA1, optional.
- Verification: abstract only; arXiv page and ICLR poster listing https://iclr.cc/virtual/2024/poster/17889 (venue). OpenReview was blocked, so the bib uses the arXiv URL.

#### liu2024kivi
- Liu, Yuan, Jin, Zhong, Xu, Braverman, Chen, Hu. "KIVI: A Tuning-Free Asymmetric 2bit Quantization for KV Cache." ICML 2024, PMLR 235:32332-32344. https://proceedings.mlr.press/v235/liu24bz.html
- Shows: keys are best quantised per channel and values per token; this gives a tuning-free 2-bit KV scheme with lower peak memory and larger batches at small quality loss.
- Relevance: shows KV precision is an independent knob from weight precision, supports the capacity/traffic model for KV types.
- Cite: `00b-inference-engines.tex` l.~66-70 ("Quantised weights can coexist with BF16 activations and a different KV type") currently uncited; `04-performance-background.tex` l.76.
- Verification: abstract only; PMLR page and https://arxiv.org/abs/2402.02750

#### hooper2024kvquant
- Hooper, Kim, Mohammadzadeh, Mahoney, Shao, Keutzer, Gholami. "KVQuant: Towards 10 Million Context Length LLM Inference with KV Cache Quantization." NeurIPS 37, 2024, doi:10.52202/079017-0040.
- Shows: low-bit KV quantisation methods (title and abstract focus on long contexts) can keep accuracy while shrinking the KV cache.
- Relevance: same as KIVI; second independent source for KV quantisation.
- Cite: same as KIVI.
- Verification: abstract/metadata only (venue page https://proceedings.neurips.cc/paper_files/paper/2024/hash/028fcbcf85435d39a40c4d61b42c99a4-Abstract-Conference.html). I did not read the method description, so the summary is limited to what the title and metadata state.

#### dettmers2022llmint8
- Dettmers, Lewis, Belkada, Zettlemoyer. "GPT3.int8(): 8-bit Matrix Multiplication for Transformers at Scale" (arXiv and common name: LLM.int8()). NeurIPS 35, 2022, doi:10.52202/068431-2198.
- Shows: a two-part 8-bit scheme for transformer matrix multiplications at large scale (the proceedings abstract describes it as LLM.int8()).
- Relevance: INT8 weight reference; thesis's INT8 runs should be positioned against it, noting that the thesis's INT8 format (engine-dependent) may differ.
- Cite: `00a-model-weights.tex` l.~75-85 (quantisation paragraph) currently uncited.
- Verification: abstract only; https://proceedings.neurips.cc/paper_files/paper/2022/hash/c3ba4962c05c49636d4c6206a97e9c8a-Abstract-Conference.html. Title discrepancy flagged: NeurIPS page title is "GPT3.int8()".

#### frantar2023gptq
- Frantar, Ashkboos, Hoefler, Alistarh. ICLR 2023. Title as listed on the ICLR page: "OPTQ: Accurate Quantization for Generative Pre-trained Transformers" (https://iclr.cc/virtual/2023/poster/10855, read directly). The arXiv preprint (2210.17323, "Accepted at ICLR 2023" in its comments) and the literature use "GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers". The bib uses the venue title with a note giving the arXiv title; in running text call the method GPTQ. OpenReview and the proceedings page were not reachable.
- What it shows: one-shot weight-only post-training quantisation using approximate second-order information; reaches 3-4 bits per weight with little accuracy loss and quantises 175B-parameter models in about four GPU hours. It reports end-to-end generation speedups of about 3.25x (A100) and 4.5x (A6000) over FP16 (GPU results).
- Relevance: standard INT4 weight-quantisation reference.
- Cite: `00a-model-weights.tex` l.~75-85; `04-performance-background.tex` l.49.
- Verification: abstract only; ICLR page (title/venue) and https://arxiv.org/abs/2210.17323 (abstract).

#### lin2024awq
- Lin, Tang, Tang, Yang, Chen, Wang, Xiao, Dang, Gan, Han. "AWQ: Activation-aware Weight Quantization for On-Device LLM Compression and Acceleration." MLSys 6, 2024. https://proceedings.mlsys.org/paper_files/paper/2024/hash/42a452cbafa9dd64e9ba4aa95cc1ef21-Abstract-Conference.html (pages not listed). arXiv title differs slightly ("...for LLM Compression and Acceleration").
- What it shows: a low-bit, weight-only quantisation method built on the observation that a small fraction of weight channels (about 1 %) matter far more than the rest, identified from activation statistics rather than weight magnitudes. Instead of keeping those channels in higher precision, it scales them up before quantisation (an equivalent transformation), reducing error without backpropagation or reconstruction. The authors also present TinyChat, a 4-bit inference framework, reported at over 3x faster than Hugging Face FP16 on GPUs.
- Relevance: INT4 weight-only reference alongside GPTQ; its speed results are GPU-only, so say nothing about CPU speed.
- Cite: `00a-model-weights.tex` l.~75-85 (quantisation paragraph).
- Verification: abstract only. Abstract read on the arXiv page https://arxiv.org/abs/2306.00978 (which also notes a Best Paper Award at MLSys 2024); title/authors/venue from the MLSys proceedings page. The MLSys page itself did not yield an abstract.

#### xiao2023smoothquant
- Xiao, Lin, Seznec, Wu, Demouth, Han. "SmoothQuant: Accurate and Efficient Post-Training Quantization for Large Language Models." ICML 2023, PMLR 202:38087-38099. https://proceedings.mlr.press/v202/xiao23c.html
- What it shows: a training-free scheme that quantises both weights and activations to 8-bit integers. Because activations contain outliers that make them hard to quantise while weights are easy, it rescales channels offline to move part of that difficulty from activations to weights, in a mathematically equivalent way applied to every matrix multiplication. Across several model families (OPT, BLOOM, GLM, MT-NLG, LLaMA) it reports up to about 1.56x speedup, roughly half the memory, and small accuracy loss.
- Relevance: INT8 weight-and-activation reference; relevant only if the thesis INT8 path quantises activations (e.g. VNNI/AMX INT8). The reported speedups are GPU results.
- Cite: `00a-model-weights.tex` l.~75-85.
- Verification: abstract only; PMLR page.

#### lee2024infinigen
- Lee, Lee, Seo, Sim. "InfiniGen: Efficient Generative Inference of Large Language Models with Dynamic KV Cache Management." OSDI 2024, pp. 155-172. https://www.usenix.org/conference/osdi24/presentation/lee
- Shows: for offloading-based inference, predicts which KV entries the next layer needs and prefetches only those from host memory, cutting transfer cost.
- Relevance: closest published analogue to tiered KV placement (fast vs slow memory); positions the HBM/DDR placement experiments.
- Cite: positioning for experiments/related work on KV placement (alongside existing `fang2025kvplacement`, `sheng2023flexgen`).
- Verification: abstract only; URL above.

#### gao2024cachedattention
- Gao, He, Sharma, Kang, Jevdjic, Deng, Yang, Yu, Zuo. "Cost-Efficient Large Language Model Serving for Multi-turn Conversations with CachedAttention." USENIX ATC 2024, pp. 111-126. https://www.usenix.org/conference/atc24/presentation/gao-bin-cost
- Shows: saves KV state of earlier turns in a tiered memory/storage hierarchy and reuses it, with layer-wise prefetch and scheduler hints to hide lower-tier latency.
- Relevance: tiered placement of KV state with prefetch is the same design question as HBM vs DDR placement.
- Cite: `00c-autoregressive-kv.tex` l.~118 (prefix reuse, currently only a vLLM doc); positioning for related work.
- Verification: abstract only; URL above.

#### zheng2024sglang
- Zheng, Yin, Xie, Sun, Huang, Yu, Cao, Kozyrakis, Stoica, Gonzalez, Barrett, Sheng. "SGLang: Efficient Execution of Structured Language Model Programs." NeurIPS 37, 2024. https://proceedings.neurips.cc/paper_files/paper/2024/hash/724be4472168f31ba1c9ac630f15dec8-Abstract-Conference.html
- Shows: a frontend language plus runtime; its RadixAttention reuses KV cache across calls that share prefixes.
- Relevance: peer-reviewed source for prefix KV reuse, which `00c` l.118 supports only with vLLM documentation.
- Cite: `00c-autoregressive-kv.tex` ~l.118 together with `vllmprefix2026`.
- Verification: abstract only; NeurIPS page and https://arxiv.org/abs/2312.07104

#### gholami2024memorywall
- Gholami, Yao, Kim, Hooper, Mahoney, Keutzer. "AI and Memory Wall." IEEE Micro 44(3):33-39, 2024, doi:10.1109/MM.2024.3373763.
- Shows: peak compute has grown much faster than memory and interconnect bandwidth, and bandwidth can dominate decoder-model performance.
- Relevance: general motivation for the thesis's focus on memory bandwidth (HBM vs DDR) for decode.
- Cite: introduction / `04-performance-background.tex` ~l.245-250 (bandwidth-bound region) as motivation.
- Verification: abstract only; arXiv https://arxiv.org/abs/2403.14123 (abstract); volume/pages/DOI from a search result quoting the IEEE Xplore listing; the IEEE page did not load, so confirm before submission.

#### recasens2025memorygap
- Recasens, Agullo, Zhu, Wang, Lee, Tardieu, Torres, Berral. "Mind the Memory Gap: Unveiling GPU Bottlenecks in Large-Batch LLM Inference." arXiv:2503.08311 (comments: accepted at IEEE CLOUD 2025). https://arxiv.org/abs/2503.08311
- Shows: large-batch decode on GPUs remains memory-bound with DRAM bandwidth saturation, rather than turning compute-bound.
- Relevance: supports the claim that raising batch size does not automatically reach the compute roof; GPU evidence only.
- Cite: `04-performance-background.tex` ~l.260-262 and `00b-inference-engines.tex` ~l.45 ("An execution batch can increase weight reuse"). Weaker evidence; replace by the CLOUD proceedings entry if the author wants a peer-reviewed version.
- Verification: abstract only; arXiv page. Proceedings entry not checked.

#### zhang2023h2o
- Zhang, Sheng, Zhou, Chen, Zheng, Cai, Song, Tian, Re, Barrett, Wang, Chen. "H2O: Heavy-Hitter Oracle for Efficient Generative Inference of Large Language Models." NeurIPS 36, 2023, doi:10.52202/075280-1506.
- What it shows: a small set of "heavy hitter" tokens accounts for most of the attention value; a KV-cache eviction policy that keeps recent tokens plus heavy hitters shrinks the cache. It reports up to about 29x throughput over DeepSpeed Zero-Inference and Hugging Face Accelerate and up to 3x over FlexGen on OPT models (GPU).
- Relevance: example of reducing KV state size by lossy retention; useful to state that the thesis keeps the full KV cache and varies placement, not retention.
- Cite: `00c-autoregressive-kv.tex` KV-size discussion (alternatives to full retention); positioning for related work.
- Verification: abstract only; NeurIPS page https://proceedings.neurips.cc/paper_files/paper/2023/hash/6ceefa7b15572587b78ecfcebb2827f8-Abstract-Conference.html and https://arxiv.org/abs/2306.14048.

#### xiao2024streamingllm
- Xiao, Tian, Chen, Han, Lewis. "Efficient Streaming Language Models with Attention Sinks." ICLR 2024 (venue per arXiv comments; ICLR page not located). https://arxiv.org/abs/2309.17453
- What it shows: keeping only a sliding window of recent KV entries fails once text exceeds the cache, but also keeping the first few tokens ("attention sinks") restores performance, allowing models to stream very long inputs with bounded KV memory without fine-tuning; up to 22.2x speedup over sliding-window recomputation.
- Relevance: bounded-history KV retention, as mentioned at `04-performance-background.tex` l.76 ("bounded histories").
- Cite: `04-performance-background.tex` l.76; `00c` KV-size discussion.
- Verification: abstract only; arXiv abs page.

### Dropped leads
- Sarathi (arXiv 2308.16369, predecessor to Sarathi-Serve): not fetched; superseded by the OSDI version.
- "Data Movement Is All You Need" (MLSys 2021): the guessed MLSys URL returned 404; not verified.
- "Full Stack Optimization of Transformer Inference: a Survey" (arXiv 2302.14017): only a workshop (ASSYST at ISCA 2023) venue listed; dropped as lower quality.
- FlashDecoding, Mooncake: skipped by instruction.
- Roofline analyses beyond those already in the bib: no further peer-reviewed CPU-specific ones found.

### Already in bib
- `vaswani2017attention`: cite at `00-llm-inference-foundations.tex` l.11. OK.
- `pope2023efficient`: `00c` l.43. Bib has 10 authors including Levskaya, matching arXiv 2211.05102; the MLSys page lists only 9 (omits Levskaya). Pages not listed on the MLSys page, so none is expected. Also states multiquery attention shrinks memory needs and int8 weights (useful for `00a`/`00c`).
- `kwon2023pagedattention`: `00b` l.44, `00c` l.75. Not re-checked.
- `yu2022orca`: `00b` l.43. Pages 521-538 and ISBN confirmed against the USENIX page.
- `shazeer2019mqa`: `00c` l.59. Not re-checked.
- `ainslie2023gqa`: `00c` l.61. Verification: full text (arXiv HTML 2305.13245, Sections 2.1, 2.2, 3.1-3.3, Table 1). GQA divides the query heads into G groups that each share one key head and one value head, interpolating between multi-head (G = number of heads) and multi-query (G = 1). A multi-head checkpoint is converted by mean-pooling the key and value projections within each group, then uptrained for a small fraction of the original steps (5 %). In the T5-XXL results GQA-8 scores close to multi-head quality (avg 47.1 vs 47.2) with time per sample 0.28 s vs 1.51 s for multi-head XXL and 0.24 s for multi-query XXL (quality 46.6); these are the authors' TPU timings. Bib metadata (EMNLP 2023, pp. 4895-4901, DOI) was not re-checked here.
- `grattafiori2024llama3`: arXiv 2407.21783 shows 559 authors, so "and others" is appropriate; the abstract names only the 405B model, so the 8B/70B facts must be cited from the paper body.
- `yuan2024roofline`: roofline survey; unchanged; its own note says author list needs checking against the PDF (not done here).
- `sheng2023flexgen`: PMLR 202:31094-31116 not re-checked.


---

## Theme 4 – LLM inference on CPUs and heterogeneous memory

Verified 27 November 2026. Verification levels: **full text** (read in the paper itself), **partial full text** (abstract plus the evaluation-setup section only), **abstract only**. Bibliographic metadata (authors, venue, pages, DOI) was checked on Crossref or the publisher/proceedings page for every entry unless stated. BibTeX is in `theme4-cpu-inference.bib`.

Key positioning finding: the only peer-reviewed study of LLM inference on Xeon Max HBM that I could confirm is Na et al. 2024 (already in the bib; Max **9468**, not 9480). No paper that I could find studies *weights-vs-KV placement across HBM and DDR* on Xeon Max. Fang et al. is the nearest conceptual work but is a GPU-class simulation. Searches did not rule out unindexed work, so state this as "to the best of my search" in the thesis.

### New entries

#### song2024powerinfer
- Song, Mi, Xie, Chen. "PowerInfer: Fast Large Language Model Serving with a Consumer-grade GPU", SOSP '24, pp. 590-606. DOI 10.1145/3694715.3695964.
- Shows: exploits the skewed activation pattern of FFN neurons, keeping frequently-activated ("hot") neurons resident on the GPU and computing the rare ("cold") ones on the CPU from host memory, with neuron-aware predictors and sparse operators. Evaluated on consumer PCs (i9-13900K + RTX 4090, 192 GB DDR5; i7-12700K + RTX 2080 Ti, 64 GB); reports large speedups over llama.cpp. No HBM CPU used.
- Relevance: a canonical example of *static capacity-driven placement by access frequency* between two memory tiers. This thesis places by bandwidth tier (HBM vs DDR) on a single CPU, with no GPU and no sparsity predictor.
- Cite: positioning for future chapter: hybrid placement (related work, placement across tiers). Could also support a one-line mention in 00b-inference-engines.tex that llama.cpp is the baseline others compare against.
- Verification: partial full text (arXiv v2 HTML, abstract and section 8.1 hardware) https://arxiv.org/abs/2312.12456 ; metadata via Crossref https://doi.org/10.1145/3694715.3695964 (ACM DL returned 403).

#### alizadeh2024flash
- Alizadeh, Mirzadeh, Belenko, Khatamifard, Cho, Del Mundo, Rastegari, Farajtabar. "LLM in a flash: Efficient Large Language Model Inference with Limited Memory", ACL 2024 (Long Papers), pp. 12562-12584. DOI 10.18653/v1/2024.acl-long.678.
- Shows: when weights exceed DRAM they are stored in flash and loaded on demand; a flash-aware cost model drives two techniques (reusing recently-activated neurons, "windowing", and bundling rows/columns for larger contiguous reads). Reports running models up to about twice DRAM size with large speedups over naive loading, on CPU and GPU. The abstract names no specific hardware.
- Relevance: another tiered-memory (DRAM/flash) placement study driven by tier characteristics. Different regime from HBM/DDR: here the slow tier is storage, there the slow tier (DDR) is still byte-addressable.
- Cite: positioning for future chapter: hybrid placement / related work (optional; lower priority).
- Verification: abstract only. https://aclanthology.org/2024.acl-long.678/

#### kamahori2025fiddler
- Kamahori, Tang, Gu, Zhu, Kasikci. "Fiddler: CPU-GPU Orchestration for Fast Inference of Mixture-of-Experts Models", ICLR 2025. URL https://proceedings.iclr.cc/paper_files/paper/2025/hash/8cd1ce03ea58b3d7dfd809e4d42f08ea-Abstract-Conference.html (no DOI, no page numbers; preprint arXiv:2402.07033).
- Shows: for MoE models too large for GPU memory, executes expert layers on the CPU instead of copying weights to the GPU, choosing CPU or GPU per expert by token count. Published-version gains: about 1.26x (single batch), 1.30x (long prefill), 11.57x (beam search). Hardware (arXiv v3 table): Quadro RTX 6000 + Xeon Gold 6126 (48 cores) and RTX 6000 Ada + Xeon Platinum 8480+ (112 cores); DRAM size not stated, no HBM.
- Relevance: motivates compute-where-the-weights-live on CPUs; KTransformers builds on it. Not a memory-tier study.
- Cite: positioning for future chapter: hybrid placement (related work).
- Verification: partial full text (abstract on proceedings page; hardware from arXiv v3 HTML https://arxiv.org/html/2402.07033v3).

#### cao2025moelightning
- Cao, Liu, Griggs, Schafhalter, Liu, Sheng, Gonzalez, Zaharia, Stoica. "MoE-Lightning: High-Throughput MoE Inference on Memory-constrained GPUs", ASPLOS '25 (vol. 1), pp. 715-730. DOI 10.1145/3669940.3707267.
- Shows: CPU-GPU-I/O pipelined batch inference for MoE models with paged weights, guided by a performance model (HRM) that extends the roofline model across a memory hierarchy. Reports up to 10.3x throughput over offloading baselines for Mixtral 8x7B on one 16 GB T4. Hardware: NVIDIA T4 GPUs (single and multi-GPU); CPU/DRAM details not checked.
- Relevance: its *hierarchical roofline* idea is the closest methodological relative of the thesis's roofline treatment of HBM versus DDR, though applied to GPU/CPU/PCIe tiers. Good to cite where the thesis extends rooflines to a two-tier memory.
- Cite: ch. 3 or platform/roofline discussion (03b-platform-llm.tex) as a related use of hierarchical roofline; positioning for future chapter: hybrid placement.
- Verification: abstract only (arXiv https://arxiv.org/abs/2411.11217); metadata via Crossref (https://doi.org/10.1145/3669940.3707267).

#### jiang2025neo
- Jiang, Zhou, Cao, Stoica, Yu. "NEO: Saving GPU Memory Crisis with CPU Offloading for Online LLM Inference", MLSys 2025 (PMLR-style MLSys proceedings vol. 7). URL https://proceedings.mlsys.org/paper_files/paper/2025/hash/66a026c0d17040889b50f0dfa650e5e0-Abstract-Conference.html (no DOI).
- Shows: moves part of attention computation and the KV cache from GPU to host CPU so the GPU can batch more, using asymmetric pipelining and load-aware scheduling. Gains up to 7.5x on T4, 26% on A10G, 14% on H100 at similar latency; a stronger CPU raises the A10G gain to 79.3%. GPUs T4/A10G/H100; CPU models not confirmed; no HBM CPU.
- Relevance: evidence that CPU-side attention over a host-resident KV cache is competitive, i.e. the CPU memory system is the place where KV cache bandwidth matters. The thesis characterises exactly that CPU memory system.
- Cite: positioning for future chapter: hybrid placement (KV on CPU).
- Verification: abstract only (proceedings page).

#### aminabadi2022deepspeed
- Aminabadi, Rajbhandari, Awan, Li, Li, Zheng, Ruwase, Smith, Zhang, Rasley, He. "DeepSpeed-Inference: Enabling Efficient Inference of Transformer Models at Unprecedented Scale", SC22, pp. 1-15. DOI 10.1109/SC41404.2022.00051.
- Shows: a multi-GPU inference path for models that fit in aggregate GPU memory plus a heterogeneous path using CPU memory and NVMe for larger models. Reports latency and throughput gains against the then state of the art (up to 7.3x latency). GPU-centric.
- Relevance: the classical reference for CPU/NVMe offloading in inference ("ZeRO-Inference" is the heterogeneous part; there is no standalone paper for that name, so cite this one). Background only.
- Cite: positioning for future chapter: hybrid placement (background list with FlexGen already in bib).
- Verification: abstract only (arXiv https://arxiv.org/abs/2207.00032, whose title is "DeepSpeed Inference" without hyphen); metadata via Crossref.

#### rajbhandari2021zeroinfinity
- Rajbhandari, Ruwase, Rasley, Smith, He. "ZeRO-Infinity: Breaking the GPU Memory Wall for Extreme Scale Deep Learning", SC '21, pp. 1-14. DOI 10.1145/3458817.3476205.
- Shows: spreads model state across GPU, CPU and NVMe memory to train and fine-tune models far larger than GPU memory. It is a training system, not an inference system.
- Relevance: marginal. Only cite if the thesis wants the historical lineage of tiered offloading; otherwise prefer FlexGen (already in bib).
- Cite: optional; positioning for future chapter: hybrid placement.
- Verification: abstract only (arXiv https://arxiv.org/abs/2104.07857); metadata via Crossref.

#### he2024inferenceopt
- He, Zhou, Huang, Li, Wang, Guo, Meng, Gui, Yu, Xie (Intel). "Inference Performance Optimization for Large Language Models on CPUs", ICML 2024 Workshop on Foundation Models in the Wild; arXiv:2407.07304 (no archival version found, so cited as a workshop preprint).
- Shows: describes the xFasterTransformer optimisations: block-wise "SlimAttention", an INT8 KV cache with per-token, per-head scales, and oneCCL-based distributed inference across sockets. Hardware: Intel Xeon 8563C, 2 sockets x 52 cores; HBM not mentioned.
- Relevance: the Intel-side AMX-era CPU inference engine; shows INT8 KV cache on CPUs as a capacity/bandwidth lever. The thesis's engine is dependency-free C and studies placement rather than numerics.
- Cite: 00b-inference-engines.tex (CPU engine landscape) and positioning for future chapter: engine design. Pairs with he2024distributedcpu (already in bib).
- Verification: partial (arXiv HTML read via a summarising fetch tool, plus PDF text) https://arxiv.org/abs/2407.07304

#### gerogiannis2025deca
- Gerogiannis, Eyerman, Georganas, Heirman, Torrellas. "DECA: A Near-Core LLM Decompression Accelerator Grounded on a 3D Roofline Model", MICRO '25, pp. 184-200. DOI 10.1145/3725843.3756073. (The arXiv v2 preprint 2505.19349 has a different title: "...Supporting Out-of-Order Invocation".)
- Shows: proposes a near-core decompression engine and a "3D roofline" (memory, vector unit, matrix engine) for compressed GeMM on Sapphire Rapids-class cores. Evaluated in a *simulated* 56-core Xeon with HBM, not measured on hardware. Reports 1.6-2.6x lower next-token time for Llama2-70B and OPT-66B.
- Relevance: one of few papers that explicitly considers HBM-equipped Xeon for LLM decode, and argues that with HBM the software decompression path, not bandwidth, becomes the limit. Supports the thesis claim that HBM changes where the bottleneck sits (and that weight format interacts with HBM). It is simulation and architecture, not placement.
- Cite: 03b-platform-llm.tex (roofline / bandwidth versus compute on HBM Xeon); positioning for future chapter: experiments / conclusion.
- Verification: abstract only (arXiv https://arxiv.org/abs/2505.19349); metadata via Crossref.

#### tang2024cxlkv
- Tang, Cheng, Zhou, Liu, Liu, Tang, Bae, Chen, Xiang, Shi. "Exploring CXL-based KV Cache Storage for LLM Serving", NeurIPS 2024 Workshop on Machine Learning for Systems (workshop paper, no DOI). URL https://mlforsystems.org/assets/papers/neurips2024/paper17.pdf
- Shows: measures CXL-attached memory as a KV-cache (prefix cache) store for GPU serving and finds CXL-GPU transfer latency and bandwidth comparable to CPU-GPU transfer, giving about 30% larger batch than full KV recomputation under the same SLO; ROI model suggests large GPU savings. Hardware: single-socket Intel Xeon Platinum, 1 TB DDR5-4800, H100 (96 GB HBM), 256 GB CXL expansion card.
- Relevance: tiered memory for KV cache in serving; here the tier is CXL behind a GPU. The thesis tiers HBM/DDR inside one CPU package.
- Cite: positioning for future chapter: hybrid placement / conclusion (future work on CXL tier). Complements jang2026itme and jang2026hymcache already in bib.
- Verification: full text (PDF text extracted locally; hardware paragraph read).

#### zhao2023intelllama2 (vendor material)
- Zhao et al. (Intel). "Accelerate Llama 2 with Intel AI Hardware and Software Optimizations", Intel Developer article, last updated 15 Nov 2023 (benchmarks July 2023). https://www.intel.com/content/www/us/en/developer/articles/news/llama2.html
- Shows: Llama 2 7B/13B token latency on Gaudi2, 4th Gen Xeon (AMX), Xeon CPU Max, and Data Center GPU Max; says Xeon Max lowers latency versus 4th Gen Xeon because of HBM2e, with figures given only in charts. This is the only Intel statement I found of Llama on Xeon Max.
- Relevance: vendor evidence that HBM helps bandwidth-bound decode on Xeon Max. Not peer-reviewed; use as a pointer, not as a primary result, and prefer Na et al.
- Cite: 03b-platform-llm.tex or introduction motivation, flagged as vendor source.
- Verification: full text of the web page (summarised by fetch tool; chart values not extracted). 

#### xfastertransformer2026 (software)
- Intel Corporation. xFasterTransformer repository, https://github.com/intel/xFasterTransformer, accessed 27 Nov 2026. Archived/read-only; README says it requires AMX and AVX-512 and gives BibTeX for the two He et al. 2024 papers. No HBM/Xeon Max mention. No commit pinned (add one before citing).
- Relevance: the Intel AMX CPU inference library; potential additional baseline to mention, though the thesis baselines are llama.cpp and vLLM CPU.
- Cite: 00b-inference-engines.tex.
- Verification: repository README only.

### Dropped leads
- **ZeRO-Inference**: no standalone paper; it is the heterogeneous part of DeepSpeed-Inference (kept as aminabadi2022deepspeed). Also, Microsoft blog posts are not citable research.
- **ggml / llama.cpp paper**: none exists. The README gives no citation and mentions the ggml library only; the repo is already in the bib twice (see below).
- **"LLM KV Cache Storage Using CXL Memory" (IEEE CAL listing)**: found only as a title in a listing; authors, volume and DOI not confirmed. Dropped.
- **Beluga (arXiv 2511.20172), CXL-SpecKV (2512.11920), TraCT (2512.18194), PNM CXL KV (2511.00321), Samsung CMM-D white paper**: seen only in search snippets, arXiv preprints or vendor reports; not verified on their pages. Candidates if the CXL discussion is expanded.
- **IPEX (Intel Extension for PyTorch)**: no dedicated paper confirmed; only repository material. Not added.
- **Any paper on weight-vs-KV placement across HBM and DDR on Xeon Max**: searched, none found.

### Already in bib (do not re-add)
- `na2024llmcpu`: correct. Title, six authors, IISWC 2024, pp. 169-180, DOI confirmed on Crossref. **Hardware note (full text, local PDF)**: it used Xeon Max **9468** (48 cores/socket, 2 sockets, 128 GB HBM, 512 GB DDR5; HBM 588 GB/s and DDR5 233.8 GB/s as measured/listed in its Table I), compared to Ice Lake 8352Y and A100/H100. Found Flat + Quadrant best; AMX helps prefill, HBM helps decode. Not the 9480, so state the difference when comparing. Cite in 03b-platform-llm.tex and positioning (experiments).
- `shen2023efficientcpu`: correct (arXiv 2311.00502; NeurIPS 2023 ENLSP workshop per arXiv comments; authors Shen, Chang, Dong, Luo, Meng, order matches). The abstract names no hardware. Cite in 00b-inference-engines.tex.
- `fang2025kvplacement`: **update metadata**. It is published as IEEE Computer Architecture Letters, vol. 24, pp. 337-340, DOI 10.1109/LCA.2025.3622724 (Crossref; issue date shown as 2025-07, which looks inconsistent with a late-2025 DOI, so check the issue on IEEE Xplore). The bib's arXiv-only `@misc` can become `@article`. Content confirmed: simulated GH200-like system (HBM 24 GB at 4.9 TB/s; 480 GB off-package DRAM at 500 GB/s; Llama-3.1-8B; 30k-token context), formulation plus theoretical upper bound (up to 5.87x over static placement), no implemented policy, not a CPU/Xeon Max study. Authors list matches arXiv; not re-checked against the journal page.
- `sheng2023flexgen`: PMLR URL and pages 31094-31116 not re-checked here (outside what I fetched); FlexGen is GPU-centric with CPU/disk offload.
- `chen2025ktransformers`: correct, but **add pages 1014-1029** (Crossref). Hardware (full text, PDF): dual-socket Xeon Platinum 8452Y (36 cores/socket, 1 TB DDR5 each; 220 GB/s intra-, 125 GB/s cross-socket via MLC) with A100-40GB or RTX 4080; AMX kernels for prefill, AVX-512 for decode, NUMA-aware tensor placement. No HBM. Useful as the AMX/NUMA reference; cite in 03b-platform-llm.tex and positioning (engine design).
- `he2024distributedcpu`: title, authors and workshop (PML4LRS at ICLR 2024) confirmed; used 5th Gen Xeon Scalable (no HBM).
- `llamacpp2026` and `llamacppproject2026`: **duplicates of the same repository** (one pinned to a commit, one to the project page). Consider keeping only the pinned one for the audit and one general citation, and cite consistently. Neither has an associated paper.
- `vllm2026`: documentation citation; the PagedAttention paper (`kwon2023pagedattention`) is the peer-reviewed counterpart.
- `jang2026itme`, `jang2026hymcache`, `zhang2026cacheresident`, `lu2026thinfer`, `reguly2023xeonmax`: not rechecked by me (outside this theme's verification scope).
