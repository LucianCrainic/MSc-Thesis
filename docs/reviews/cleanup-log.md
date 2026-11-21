# Cleanup log: Chapters 2 and 3 (20 November 2026)

The goal was to shorten the first part of the thesis by removing duplicated and out-of-scope material.
The author approved every cut below; the approved option labels are quoted in bold.
No new text claims or citations were added.
Sentences that were kept were condensed or merged; nothing was rewritten in substance.
The NOTE, TODO and REVIEW markers were kept visible, as the author asked.

Result, measured with the full build including all 23 markers:

| | Before | After |
|---|---|---|
| Total PDF pages | 51 | 45 |
| Ch. 2 Background | pp. 5–24 (20) | pp. 5–21 (17) |
| Ch. 3 Experimental Platform | pp. 25–41 (17) | pp. 22–35 (14) |

The build succeeds. The only undefined references are `app:flat-mode-setup` and `app:reproducibility`, which predate this cleanup because the appendix is commented out.

To recover any removed passage, run `git diff -- thesis/` (nothing is committed).
Most removed text is also in `HEAD`.

## Chapter 2

| Approved option | File | What changed |
|---|---|---|
| **Drop duplicate HBM/NUMA figs** | `01-cpu-memory-systems.tex` | Removed the figure `fig:cpu-memory-organization` (Flat/Cache organisation) and condensed its paragraph into a pointer to §3.2.2 (`sec:hbm-modes`). Removed the figure `fig:numa-access-paths`; the NUMA paragraph now points to the platform's locality figure `fig:node-locality`. The definitions of bandwidth, latency, capacity, NUMA, affinity, placement and migration are kept. |
| **Remove duplicated derivations** | `04-performance-background.tex` | Removed three worked examples from §2.6: the 8B model in BF16 = 16 GB example with its 4-bit variant, the 128 KiB per position KV example, and the 46.90 GiB combined example. §3.5.2 already gives the same numbers for real models. Kept the GB/GiB/KiB definitions as one sentence and added a pointer to `sec:platform-capacity`. |
| **Remove duplicated derivations** | `03b-platform-llm.tex` | §3.5.1 now quotes the §2.7.2 estimate 2m/s_W instead of re-deriving it with b and w. This resolves and removes TODO (BG-6). The plan log row is updated. |
| **Trim §2.2 weight loading** | `00a-model-weights.tex` | Removed the figure `fig:weight-loading`. Merged the loading, packing and page-residency paragraphs into two paragraphs. Kept: mmap vs copy (with the PyTorch citation), packing, peak loader memory, and page locality. Shortened the first paragraph of "Repeated use" to three sentences. |
| **Trim §2.3.3 and §2.8 detail** | `00c-autoregressive-kv.tex` | Condensed the prefix-caching paragraph and kept its claims and citation. Dropped: "Compatibility depends on the model and the context that produced the state, not merely on matching a suffix of text" and "Shared blocks stay valid while in use". |
| **Trim §2.3.3 and §2.8 detail** | `05-inference-metrics.tex` | Merged the last two paragraphs into one. Dropped: "The first output normally follows prefill, without an extra decode evaluation" (already stated in §2.3.1) and the separate warm-up sentence. The phase-timer, decode vs output throughput, warm-up and timestamp-boundary points are kept in shorter form. |

## Chapter 3

| Approved option | File | What changed |
|---|---|---|
| **Trim cluster context** | `03-cresco8-cluster.tex` | Replaced the node-class table `tab:cresco8-node-classes` and the "not a clean control" paragraph with one paragraph. It keeps the node counts, the 16 vs 15 discrepancy, and why the CPU nodes cannot isolate an HBM effect. Dropped: the Zhang et al. cache-residency remark (`zhang2026cacheresident` is now uncited) and the core, memory-speed and LLC figures of the 8592+. Merged the Interconnect subsection into the same text and dropped the ConnectX-7 detail and the DDR5 comparison. Removed the "Why this platform" subsection: its Aurora sentence moved to the chapter introduction (`02-experimental-platform.tex`) and its configuration sentences moved to §3.2.4. |
| **Shorten the node section** | `02c-sd650-v3-node.tex` | Removed the SD650 V3 tray photo (`fig:sd650-internal`). The image file `figures/sd650v3-internal-view.png` was later deleted. Replaced the "Power telemetry" paragraph and list with one paragraph: root-only RAPL and MSR, 60 s whole-node IPMI energy, and energy per token out of scope. Dropped: XClarity, the INA226 100 Hz meter, the idle 390 W reading, and the `energy_uj` and `turbostat` details. |
| **Remove storage-levels table** | `02b-memory-subsystem.tex` | Removed `tab:storage-levels`. Its cache sizes are in §3.1.2 and its tier roles in Table 3.1 and §3.2.1. |
| **Condense unused modes** | `02b-memory-subsystem.tex` | Shortened the HBM-only description and the "choice follows the working set" paragraph. Replaced the six-configuration table `tab:hbm-six-configurations` with one paragraph. It names the two configurations available on CRESCO8 and their NUMA topology, and notes that SNC4 and HBM-only need administrator arrangement. Fig. 3.2 (three modes) is kept. `03-cresco8-cluster.tex` now refers to `sec:hbm-clustering` instead of the removed table. |

## Layout fixes

The cuts made three half-empty pages visible.
Each one was caused by a `\FloatBarrier` that stopped text from flowing past a float that had moved to the next page.
The barriers were removed after these floats:

- `tab:inference-data` in `04`;
- `tab:inference-metrics` in `05`;
- `fig:inference-memory-lifetimes` in `00c`, along with the barrier at the end of that section.

The floats still appear within or at the start of the following page.

## Unused files deleted

The author approved deleting these files, which the thesis no longer includes. They are unstaged deletions and can be restored with `git restore <path>`:

- `figures/cpu-memory-organization.tex`
- `figures/numa-access-paths.tex`
- `figures/weight-loading.tex`
- `figures/sd650v3-internal-view.png`

## Note on marker line numbers

The line numbers in the §5 implementation logs of the two review plans predate this cleanup.
Current marker positions:

```bash
grep -rnE '\\(todo|unsure|info)\[inline' thesis/chapters
```

There are now 23 markers: 11 NOTE, 4 REVIEW and 8 TODO.
The 11 NOTE boxes take about two pages; removing them after review will shorten the PDF further.
