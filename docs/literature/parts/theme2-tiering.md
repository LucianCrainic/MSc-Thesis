# Theme 2: memory tiering and bandwidth aggregation

Scope: hardware-managed DRAM caches vs software placement, OS/runtime tiering, and work that spreads traffic over heterogeneous tiers to add their bandwidths. Every entry was checked against a DOI/publisher record (Crossref DOI registry metadata, USENIX or arXiv pages) and, where marked "full text", against a PDF that was actually read. Paraphrases are mine. "Aggregates bandwidth" is used only where the source itself shows that traffic is deliberately split over both tiers to raise total throughput.

Key caveat for the thesis: none of the verified papers measures concurrent HBM+DDR use on Xeon Max in Flat mode. The closest evidence is (a) the BW-AWARE and BATMAN simulations of a 4-8x HBM/DDR-like bandwidth ratio, and (b) real-hardware DDR+CXL weighted interleaving (Caption, Camp, Micron). The thesis result would therefore be a new measurement, not a replication. Note also that the DDR5/HBM ratio on a Xeon Max 9480 socket (about 1:5 in peak terms per the existing hardware sources) is closer to BATMAN's 4x-8x case than to the 1:1-ish DDR/CXL cases.

---

### agarwal2015bwaware
- Agarwal, N., Nellans, D., Stephenson, M., O'Connor, M., Keckler, S. W. "Page Placement Strategies for GPUs within Heterogeneous Memory Systems." ASPLOS '15, Istanbul, 14-18 March 2015, pp. 607-618. DOI 10.1145/2694344.2694381.
- What it shows: In a GPU system with a high-bandwidth and a high-capacity memory, the policy it calls BW-AWARE puts pages in the ratio of the memories' aggregate bandwidths, without knowing page hotness, so that both pools serve requests at once. Simulation (not real hardware) gives 35% and 18% average gains over the Linux INTERLEAVE and LOCAL policies. A profile-plus-annotation scheme then gets within about 90% of an oracle placement.
- Relevance: **Aggregates bandwidth** (explicitly, by construction). This is the earliest clean statement of the principle the hybrid HBM+DDR experiment tests: under bandwidth-bound access, the optimal split follows the bandwidth ratio, not "everything in the fast tier". Caveats: simulated GPU, uniform-access derivation, derivation assumes enough memory-level parallelism to saturate both pools.
- Where to cite: positioning for future chapter: hybrid placement / experiments (static mixed fraction vs bandwidth ratio); also related-work paragraph in the Ch.3 methodology rationale (`07-thesis-methodology.tex`, where mixed fractions are motivated).
- Verification: full text; whole paper read (https://research.nvidia.com/sites/default/files/pubs/2015-03_Page-Placement-Strategies/agarwal.asplos2015.pdf; DOI metadata via Crossref).

### chou2017batman
- Chou, C., Jaleel, A., Qureshi, M. "BATMAN: Techniques for Maximizing System Bandwidth of Memory Systems with Stacked-DRAM." MEMSYS '17 (International Symposium on Memory Systems), Alexandria VA, 2-5 October 2017, pp. 268-280. DOI 10.1145/3132402.3132404.
- What it shows: When commodity DRAM supplies a meaningful share of total bandwidth, steering as many accesses as possible to the stacked DRAM wastes bandwidth. BATMAN keeps the fraction of accesses served by the fast memory near a "target access rate" equal to its share of total bandwidth, by blocking promotion into, or proactively evicting from, the fast memory once it is over target. It is shown for both a hardware-managed cache mode and an OS-managed flat mode; average gains are 11% (cache) and 10% (flat) on a simulated 4 GB fast + 32 GB slow system (fast tier 4x the bandwidth of the slow one, modelled after a KNL-like configuration).
- Relevance: **Aggregates bandwidth** in both Cache and Flat configurations; this is the direct architectural precedent for the thesis question and the only verified paper that states the "cache mode vs flat mode" bandwidth-balancing trade-off. Simulation only, runs a single bandwidth ratio of 4x in the main results.
- Where to cite: positioning for future chapter: hybrid placement / experiments (why best split ~ bandwidth share) and Cache-vs-Flat discussion (`02b-memory-subsystem.tex` "Cache mode in detail" could carry one sentence that hardware Cache mode cannot throttle fast-tier hit rate).
- Verification: full text (https://fast.cc.gatech.edu/papers/MEMSYS_2017_1.pdf, authors' copy; title/pages matched to Crossref).

### sun2023cxl
- Sun, Y., Yuan, Y., Yu, Z., Kuper, R., Song, C., Huang, J., Ji, H., Agarwal, S., Lou, J., Jeong, I., Wang, R., Ahn, J. H., Xu, T., Kim, N. S. "Demystifying CXL Memory with Genuine CXL-Ready Systems and Devices." MICRO '23 (56th IEEE/ACM Int. Symp. on Microarchitecture), Toronto, 28 October-1 November 2023, pp. 105-121. DOI 10.1145/3613424.3614256.
- What it shows: First evaluation on real CXL devices attached to Sapphire Rapids, showing where emulated (remote-NUMA) CXL misleads. It proposes Caption, an OS-level policy that keeps tuning the percentage of newly allocated pages sent to CXL memory from bandwidth capability, co-runner memory intensity and measured average access latency. Caption outperforms the better of the static 100% DDR and 50% DDR allocations by up to about 24% on SPEC/Redis/DLRM mixes, at a steady state of roughly 29-41% of pages on CXL.
- Relevance: **Aggregates bandwidth**: the CXL device is used explicitly as a bandwidth expander next to DDR, and the best split is neither 0% nor "hot-only". Same CPU generation as Xeon Max (Sapphire Rapids). Caution: the slow tier here is added capacity-oriented memory with its own link, not a faster tier; the sign of the benefit (slow tier helps only when DDR saturates) is the point of transfer.
- Where to cite: positioning for future chapter: hybrid placement (dynamic ratio tuning as engine-design option) and experiments (static split baseline); related work on bandwidth expansion.
- Verification: full text (arXiv v4 of the paper, https://arxiv.org/abs/2303.15375; the arXiv front matter points to the MICRO 2023 DOI; metadata checked via Crossref).

### liu2026camp
- Liu, J., Xu, H., Berger, D. S., Aguilera, M. K., Li, H. "Performance Predictability in Heterogeneous Memory." ASPLOS '26 (31st ACM Int. Conf. on Architectural Support for Programming Languages and Operating Systems, Volume 2), Pittsburgh, 22-26 March 2026, pp. 1413-1429. DOI 10.1145/3779212.3790201.
- What it shows: A counter-based framework (Camp) that predicts slowdown on DRAM+CXL/NUMA, together with a closed-form model of software weighted interleaving across DRAM-CXL ratios. A derived "Best-shot" interleaving policy chooses the ratio analytically; on 265 workloads and three CXL devices the paper reports 91-97% prediction accuracy (within 10% error) and up to 21% gain over existing tiering/interleaving policies.
- Relevance: **Aggregates bandwidth** (weighted interleave) and is the strongest recent model for choosing the split. Also states that latency-bound workloads are hurt by aggressive interleaving, which is relevant to the decode (bandwidth-bound) versus prefill/short-context distinction. Tier pair is DRAM/CXL, not HBM/DDR.
- Where to cite: positioning for future chapter: hybrid placement / experiments (model to predict best fraction; compare thesis measured optimum to model) and conclusion (future work).
- Verification: full text (PDF at https://people.cs.vt.edu/~jinshu/docs/papers/Camp_ASPLOS.pdf, authors' copy; page range from Crossref).

### sehgal2024micronweighted
- Sehgal, R., Tanna, V., Petrucci, V., Godbole, A. "Optimizing System Memory Bandwidth with Micron CXL Memory Expansion Modules on Intel Xeon 6 Processors." arXiv:2412.12491 [cs.OS], 17 December 2024. DOI 10.48550/arXiv.2412.12491. (Vendor-authored preprint; no peer-reviewed version found.)
- What it shows: Eight Micron CXL modules plus 12 DDR5 channels on a Xeon 6900P, exposed as NUMA nodes and page-interleaved with Linux 6.9+ weighted interleaving. Reported bandwidth gains over DDR-only are 24% for read-only traffic and up to 39% for mixed read/write; the best weights shift with load (the paper shows ratios near 9:1 at low load moving to about 3:1 under high load) and the geometric-mean speed-up across their HPC/AI set is 24%.
- Relevance: **Aggregates bandwidth** on real hardware using the exact Linux mechanism (weighted interleave) available on a Xeon Max system for HBM/DDR nodes, provided the kernel is new enough. It is the practical "how" for a static HBM:DDR ratio sweep. Weakness: vendor study, CXL not HBM.
- Where to cite: positioning for future chapter: experiments (use of `MPOL_WEIGHTED_INTERLEAVE`-style policy as the static-fraction baseline, with caveat that the CRESCO8 kernel must support it; check before citing as available) and a footnote beside the existing `linuxnumapolicy2026`.
- Verification: full text (https://arxiv.org/pdf/2412.12491; abstract page https://arxiv.org/abs/2412.12491).

### vuppalapati2024colloid
- Vuppalapati, M., Agarwal, R. "Tiered Memory Management: Access Latency is the Key!" SOSP '24 (ACM SIGOPS 30th Symposium on Operating Systems Principles), Austin, 4-6 November 2024, pp. 79-94. DOI 10.1145/3694715.3695968.
- What it shows (as stated in the authors' SOSP slides): hotness-based systems such as HeMem, TPP and MEMTIS implicitly assume the default tier always has lower access latency; once the default tier's memory controller queues up, loaded latency there can exceed that of the alternate tier, and packing the hottest pages into it stops being optimal. The principle, called Colloid, is to adapt page placement until the loaded access latencies of the tiers are balanced; it is integrated into HeMem, TPP and MEMTIS, and the slides report a 1.31x gap between HeMem and a manually found best placement on a motivating example.
- Relevance: **Aggregates bandwidth in effect** (moves hot pages to the slower tier when the fast tier is congested), but the control variable is loaded latency rather than bandwidth share. A later paper (Soar/Alto, below) reports that Colloid helps when the fast tier saturates and can hurt otherwise. Evaluated with a remote-socket NUMA emulation rather than real CXL/HBM.
- Where to cite: positioning for future chapter: hybrid placement (latency-balance as an alternative to bandwidth-ratio balancing) and engine design (adaptive allocator).
- Verification: **abstract/slides only**: the ACM page returned 403 and the full paper PDF was not obtained; content taken from the authors' slides (https://cs.cornell.edu/~midhul/slides/colloid-slides-sosp24.pdf) and a description in the Soar/Alto paper; title, authors, pages and DOI from Crossref. Re-check the paper body before making a stronger claim.

### maruf2023tpp
- Maruf, H. A., Wang, H., Dhanotia, A., Weiner, J., Agarwal, N., Bhattacharya, P., Petersen, C., Chowdhury, M., Kanaujia, S., Chauhan, P. "TPP: Transparent Page Placement for CXL-Enabled Tiered-Memory." ASPLOS '23 (Volume 3), 25-29 March 2023, pp. 742-755. DOI 10.1145/3582016.3582063.
- What it shows: A Linux mechanism, developed by authors at Meta and NVIDIA with Michigan, that promotes hot pages to local DRAM and demotes cold pages to CXL memory with lightweight reclaim and sampling-based promotion. It is built around the idea of keeping hot data in the fast tier.
- Relevance: **Fast-tier-first** policy; this is the baseline that "bandwidth-aware" work argues against. The paper itself remarks, in its discussion section, that for bandwidth-bound applications the CXL link adds bandwidth and a proper policy should place bandwidth-heavy, latency-insensitive pages there, and leaves this open.
- Where to cite: positioning for future chapter: hybrid placement (what the default Linux tiering would do on Xeon Max if HBM were treated as a CPU-less top tier; contrast with Flat-mode splits) and related work on OS tiering.
- Verification: full text (arXiv v2 https://arxiv.org/abs/2206.02878; DOI metadata via Crossref).

### raybuck2021hemem
- Raybuck, A., Stamler, T., Zhang, W., Erez, M., Peter, S. "HeMem: Scalable Tiered Memory Management for Big Data Applications and Real NVM." SOSP '21, 26-29 October 2021, pp. 392-407. DOI 10.1145/3477132.3483550.
- What it shows: A user-level tiered-memory manager for DRAM plus Optane NVM that samples accesses through CPU event sampling (PEBS), migrates asynchronously by DMA, keeps small or write-heavy structures in DRAM, and uses spare bandwidth for background migration. It is evaluated against hardware-managed (Memory-mode) tiering on real Optane hardware.
- Relevance: **Fast-tier-first** (hot pages to DRAM); NVM is a capacity tier, not a bandwidth contributor, so no aggregation. Useful as the canonical user-space runtime and as a comparison between hardware-managed and software-managed placement on a real two-tier machine, which parallels Cache vs Flat on Xeon Max.
- Where to cite: positioning for future chapter: hybrid placement / related work on runtime tiering.
- Verification: full text (accepted manuscript https://par.nsf.gov/servlets/purl/10337601; title/subtitle/pages checked against Crossref).

### lee2023memtis
- Lee, T., Monga, S. K., Min, C., Eom, Y. I. "MEMTIS: Efficient Memory Tiering with Dynamic Page Classification and Page Size Determination." SOSP '23, 23-26 October 2023, pp. 17-34. DOI 10.1145/3600006.3613167.
- What it shows: Replaces fixed hotness thresholds by using the distribution of page access counts to size the hot set to the fast-tier capacity, and decides dynamically whether to keep or split huge pages. Reports up to 169% improvement over prior tiering systems (up to 33.6% over the best of them).
- Relevance: **Fast-tier-first** (hot set sized to the fast-tier capacity); no bandwidth aggregation. Included because it is the current strongest "classic" tiering baseline and a huge-page-aware one, which matters for 2 MB/1 GB weight mappings.
- Where to cite: positioning for future chapter: related work on OS tiering (single sentence).
- Verification: **abstract only** (abstract from the publisher record via Semantic Scholar; ACM page not reachable; metadata from Crossref).

### yan2019nimble
- Yan, Z., Lustig, D., Nellans, D., Bhattacharjee, A. "Nimble Page Management for Tiered Memory Systems." ASPLOS '19, Providence, 13-17 April 2019, pp. 331-345. DOI 10.1145/3297858.3304024.
- What it shows: OS support in Linux that reuses existing page-tracking structures, adds transparent huge page migration, multi-threaded and concurrent migration and page exchange, raising raw migration throughput by more than 15x and application performance by about 40% on a multi-level disaggregated memory.
- Relevance: **Fast-tier-first** with an emphasis on migration cost. For this thesis it is the argument for avoiding migration in the decode loop: weights are static, so a one-time static split sidesteps the migration problem entirely.
- Where to cite: positioning for future chapter: hybrid placement (why static placement is attractive for weights); related work on OS tiering.
- Verification: **abstract only** (publisher abstract via Semantic Scholar; metadata via Crossref).

### kim2021autotiering
- Kim, J., Choe, W., Ahn, J. "Exploring the Design Space of Page Management for Multi-Tiered Memory Systems" (system name: AutoTiering). 2021 USENIX Annual Technical Conference (ATC '21), 14-16 July 2021, pp. 715-728. URL https://www.usenix.org/conference/atc21/presentation/kim-jonghyeon.
- What it shows: Linux page management treats memory as locality domains only; on DRAM+Optane nodes performance also depends on which tier a page sits in. The paper explores placement and migration alternatives (including placing and migrating across tiers rather than only to the local node) and reports significant gains over stock Linux with AutoNUMA-style balancing.
- Relevance: **Fast-tier-first**; its value is the baseline description of how AutoNUMA-era Linux behaves when tiers differ in speed. Not about bandwidth aggregation.
- Where to cite: positioning for future chapter: related work on OS tiering; baseline description when explaining why Flat mode needs explicit `numactl`/policy (`02b-memory-subsystem.tex` Flat mode item).
- Verification: full text (https://www.usenix.org/system/files/atc21-kim-jonghyeon.pdf; USENIX page checked for pages and venue).

### liu2025soaralto
- Liu, J., Hadian, H., Xu, H., Li, H. "Tiered Memory Management Beyond Hotness." 19th USENIX Symposium on Operating Systems Design and Implementation (OSDI '25), Boston, July 2025, pp. 731-747. URL https://www.usenix.org/conference/osdi25/presentation/liu.
- What it shows: Hotness is not the same as performance impact. The paper defines amortized offcore latency (AOL), which accounts for both latency and memory-level parallelism, and builds Soar (profile-guided object allocation by performance contribution) and Alto (throttling of unnecessary page migrations). Reports up to 12.4x over four tiering systems, losing at most 3% in a few cases. It includes experiments under bandwidth contention on the fast tier.
- Relevance: **Neither pure fast-tier-first nor explicit aggregation**: placement is object-level and driven by MLP-aware cost, which is closer to the thesis idea of treating weights and KV cache as different objects with different access behaviour. Not an HBM/DDR bandwidth-sum study.
- Where to cite: positioning for future chapter: hybrid placement (object-level placement of weights vs KV cache); engine design.
- Verification: full text (https://people.cs.vt.edu/jinshu/docs/papers/SoarAlto_OSDI.pdf; pages and venue from the USENIX page).

### yu2017banshee
- Yu, X., Hughes, C. J., Satish, N., Mutlu, O., Devadas, S. "Banshee: Bandwidth-Efficient DRAM Caching via Software/Hardware Cooperation." MICRO-50, Cambridge MA, 14-18 October 2017, pp. 1-14. DOI 10.1145/3123939.3124555.
- What it shows: In-package DRAM used as a cache has high bandwidth but similar latency to off-package DRAM, so prior caches that optimised hit latency waste in- and off-package bandwidth on tag, replacement and fill traffic. Banshee tracks page placement through page-table/TLB bits with lazy coherence and uses a frequency-based, bandwidth-aware replacement policy to cut that traffic.
- Relevance: **Caching** (hardware-managed DRAM cache). It does not combine the bandwidth of the two tiers; its point is that Cache mode spends bandwidth on bookkeeping and fills. This is the architectural argument for expecting Cache mode on Xeon Max to lose to an explicit Flat-mode design when working sets exceed the cache.
- Where to cite: `02b-memory-subsystem.tex` "Cache mode in detail" (bandwidth overhead of DRAM caches); positioning for future chapter: experiments (Cache vs Flat comparison).
- Verification: full text (arXiv https://arxiv.org/abs/1704.02677, abstract and design sections read; DOI metadata via Crossref).

### jevdjic2014unison
- Jevdjic, D., Loh, G. H., Kaynak, C., Falsafi, B. "Unison Cache: A Scalable and Effective Die-Stacked DRAM Cache." MICRO-47, Cambridge UK, 13-17 December 2014, pp. 25-37. DOI 10.1109/MICRO.2014.51.
- What it shows: A page-granularity die-stacked DRAM cache that stores tags in the stacked DRAM (as Alloy Cache does) while predicting which blocks within a page will be used, to keep hit rate high without tens of MB of SRAM tags and without wasting off-chip bandwidth on untouched blocks.
- Relevance: **Caching**. Background for the design space behind HBM-as-cache and why granularity and tag placement matter, not a bandwidth-aggregation result.
- Where to cite: `02b-memory-subsystem.tex` "Cache mode in detail" (one sentence of design-space context); related work.
- Verification: full text (author copy via EPFL Infoscience, https://infoscience.epfl.ch/; DOI metadata via Crossref).

### qureshi2012alloy
- Qureshi, M. K., Loh, G. H. "Fundamental Latency Trade-off in Architecting DRAM Caches: Outperforming Impractical SRAM-Tags with a Simple and Practical Design." MICRO-45, Vancouver, 1-5 December 2012, pp. 235-246. DOI 10.1109/MICRO.2012.30. (The authors' copy prints "Trade-offs"; the IEEE/Crossref title is singular, which the bib follows.)
- What it shows: Optimise a large DRAM cache for hit latency first and hit rate second. The Alloy Cache puts tag and data in one burst (direct-mapped) and adds a small Memory Access Predictor to start the miss path early, outperforming a serialised-tag design and an impractical SRAM-tag design.
- Relevance: **Caching**. Defines the direct-mapped-with-tag-in-DRAM pattern that is a reasonable reference point for how a memory-side HBM cache behaves; not about aggregating bandwidth. I did not verify which organisation Intel's Xeon Max memory-side cache actually uses; do not claim it follows Alloy without an Intel source.
- Where to cite: `02b-memory-subsystem.tex` "Cache mode in detail" (only as background on DRAM-cache design trade-offs).
- Verification: full text (authors' copy https://fast.cc.gatech.edu/papers/MICRO_2012_1.pdf, abstract and introduction read).

### dulloor2016xmem
- Dulloor, S. R., Roy, A., Zhao, Z., Sundaram, N., Satish, N., Sankaran, R., Jackson, J., Schwan, K. "Data Tiering in Heterogeneous Memory Systems." EuroSys '16, London, 18-21 April 2016, pp. 1-16. DOI 10.1145/2901318.2901344.
- What it shows: Studies key-value store, in-memory database and graph workloads on an emulated mix of fast DRAM and slower NVM, and presents X-Mem, an allocation-time interface plus profiling tools that place data structures. With guided placement and DRAM at 6-25% of the footprint, slowdown against all-DRAM is 13-40% compared with much larger slowdowns for unguided placement.
- Relevance: **Fast-tier-first, by data structure**: the first widely cited argument that placement should be decided per data structure (what the thesis calls weights vs KV cache), from the structure's access pattern, rather than per page. It does not aggregate bandwidth.
- Where to cite: positioning for future chapter: hybrid placement / engine design (per-object placement of weights, KV cache and activations).
- Verification: abstract and introduction only of the full paper (copy at https://courses.grainger.illinois.edu/ECE598MS/fa2021/papers/paper121.pdf; metadata via Crossref).

---

## Dropped leads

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

## Already in bib

- `peng2017hybridmemory` (hybrid memory on KNL, flat vs cache): cite in `02b-memory-subsystem.tex` when contrasting Flat and Cache mode and in future related work as the KNL precedent.
- `reguly2023xeonmax` and `ibeid2025aurora`: Xeon Max HBM vs DDR evaluations; cite as the measured-platform context for the hybrid experiment (neither tests a combined split as far as checked).
- `fang2025kvplacement`, `jang2026itme`, `lu2026thinfer`, `jang2026hymcache`: LLM-specific tiering or placement; pair with `agarwal2015bwaware`/`chou2017batman` to say that the bandwidth-balancing idea is not yet shown for CPU LLM inference.
- `linuxnumapolicy2026`: kernel NUMA policy documentation; check that the version cited lists weighted interleave before using it as the reference for that feature.
- `lp1738`, `intelmaxtuning`, `intelmax`, `intelmaxoverview`: Intel/Lenovo Flat/Cache mode documentation for the hardware part of the argument.
