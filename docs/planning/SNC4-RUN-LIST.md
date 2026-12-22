# SNC4 run list for Chapter 3 (5 December 2026)

> **Status, 22 December 2026: closed.** The SNC4 campaign ran on 13, 14 and 21 December (hw-bench
> `cfb95f76`, `data/processed/two_modes/`), and every placeholder listed below is filled or removed.
> The line numbers below refer to the branch as it was on 5 December. Not run: Cache with SNC4 (3.1)
> and the projection Rooflines under SNC4 (3.2); the chapter says so instead of promising them. The
> closing table `tab:measured-limits` was folded into `tab:quadrant-snc4-references`, which carries
> both labels. The brief for the integration is hw-bench `docs/SNC4_THESIS_HANDOUT.md`.

This file lists every SNC4 placeholder that branch `docs/ch3-quadrant-snc4` adds to Chapter 3,
the measurement that fills each one, and the hw-bench code that would give a wrong answer under
SNC4. hw-bench was read at `3865c21` (branch `feature/bandwidth-configuration-study`); none of its
code was changed. No later commit and no SNC4 data exist on any hw-bench ref.

Placeholders are `\tbd`, `\phtodo` and `\phfigure`, defined in `thesis/placeholders.tex`. To list
them, run `grep -nE '\\(tbd|phtodo|phfigure)' thesis/chapters/sections/*.tex`. To check that
none are left, set `\phdraftfalse` in `thesis/placeholders.tex`; the build then stops at the
first one.

## 0. Before any run: fix what breaks in hw-bench

`hwbench.topology.discover()` already handles SNC4: it pairs each CPU-less node with its nearest
CPU node and lists the nodes per socket. The problems are in the code that calls it, which assumes
one DDR node and one HBM node per socket.

| Where (hw-bench @ 3865c21) | Problem under SNC4 | Effect |
|---|---|---|
| `scripts/run_campaign.py:300` (`spec`), `:322`, `:558` | `mem = ms[tier+"_nodes"][0]` | A 56-core run binds to the first domain's 16 GiB only. **Wrong placement, no error** |
| `scripts/run_campaign.py:155` (`FLATFAR_HBM_GIB=[16,32,48]`), `:152`, `:165` | Sizes assume 64 GiB of HBM per socket | Allocations fail or spill once they pass 16 GiB |
| `scripts/run_campaign.py:1019,1089,1303,1384` | Core slices `[1:1+n]` and `[28:56]` paired with node `[0]` | Loaded and half-socket runs read another domain's memory |
| `src/hwbench/bandwidth_search.py:38-39` | `len(nodes) != 1` raises an error | The November placement search stops |
| `src/hwbench/bandwidth_search.py:13,18-28,63-71,89-94` | One 56-core domain per socket; HBM pools of 32/56 GiB per socket | Needs a per-domain design |
| `scripts/streamgap*.sh` (`streamgap.sh:14-15`, `_e4:24`, `_e5:25`, `_e6:29,43-44`, `_e7:14,22-23,56`, `_e7c:37,71-79`) | Hard-coded `NODE_HBM=2`, `DDR_NODE=0`, `--physcpubind=0-55` | Node 2 is probably a CPU+DDR node under SNC4 |
| `src/hwbench/claims.py:74-91` (`hmat_latency_ns`, `hmat_gbs`) | Keyed by tier | The last of four nodes wins, so the value is per domain, not per socket |
| `scripts/build_notebooks.py:294` | `pool > 64 GiB` logic | Wrong capacity threshold |
| `scripts/check_read_chunks.py:18,27`, `tests/test_bandwidth_search.py:20` (`hbm_nodes=[s+2]`) | Parameterised, but the fixture assumes Quadrant | Update the fixture |
| `configs/cresco8.env.example` | Lacks `HW_BENCH_SEARCH_NODE`, which `submit_bandwidth_search.sh:6` requires | Search submission fails |
| `src/hwbench/execution.py:26` and `submit_cresco8.sh`, `streamgap_submit.sh`, `slurm/cache_*.sbatch` | Host name of the Flat node hard-coded | Check whether the SNC4 Flat host is the same node |
| Text only: `docs/01_SCOPE_AND_TOPOLOGY.md:20-23`, `docs/STREAMGAP.md`, `docs/03_METHODS_AND_DATA.md:19`, `claims.py:336,1234,1262`, `report.py:1063`, notebooks | "SNC4 not tested", 64 GiB, membind 2 | Becomes false |

Each run spec needs a domain-aware target: (cores of domain *d*, memory of domain *e*), with
*e* = *d* for local and *e* ≠ *d* for a remote domain on the same socket. A whole-socket run is then
four local specs at once, or one process with per-domain first touch.

## 1. Ordered run list

The first block decides the comparison; run it first. "S0" means socket 0, the reference socket
(`configs/analysis.json: reference_socket`). Repeat on socket 1 if time allows.

### Priority 1: per-socket ceilings and local against remote-domain latency

| # | Placeholder (file:line) | Measurement | hw-bench producer (Quadrant equivalent) |
|---|---|---|---|
| 1.0 | `tab:snc4-topology` all `\tbd` (02b:216, 221, 226); `tab:cresco8-manifest` SNC4 column (03-cresco8:81-124); `\phtodo[SNC4]` "confirm which nodes" (02b:195); distance-matrix `\phtodo` (02b:242) | `numactl -H`, `lscpu`, `daxctl list`, sysfs probes, kernel/THP/perf settings | `scripts/run_campaign.py` system snapshot (`data/raw/<mode>/<run>/system/`), probes of Appendix A.1 |
| 1.1 | `tab:quadrant-snc4-references` row "Counted read, 56 cores" (03c:267) | 8 GiB read, 56 cores, all four domains bound locally, counted controller bytes | `usweep` (Quadrant: `flat-usweep-20261020T210357Z`, `principal_memory.csv` `counted_gbs` 552.99 / 261.38) |
| 1.2 | row "Counted read, 14 cores" (03c:271) | 8 GiB read, cores of domain 0 → memory of domain 0, counted | `ustreams` / `u1_read` (Quadrant 14 threads: `ctrl_bandwidth_gbs` 226.16 / 212.73) |
| 1.3 | row "Four domains of 14 cores, each local" (03c:275) | Four concurrent 14-core local readers; sum and per-domain rates | New spec (no Quadrant counterpart) |
| 1.4 | row "Idle / loaded latency, local" (03c:279) | 1 GiB pointer chase in domain 0; loaded with the other 13 domain cores, and with 55 cores (four domains) streaming the same tier | `loadedlat` / `uloaded` (Quadrant: `flat-loadedlat-20261016T124007Z`, 139/209 HBM, 116/373 DDR) |
| 1.5 | row "Idle / loaded latency, other domain, same socket" (03c:283) | Chase from a domain 0 core into domain 1 and domain 3 memory (adjacent and diagonal tile), idle and loaded | New spec (no Quadrant counterpart) |
| 1.6 | `tab:measured-limits` SNC4 latency cell (03b:175) | Same data as 1.4 | — |

### Priority 2: remote socket, power, mixed readers, scaling figure

| # | Placeholder | Measurement | hw-bench producer |
|---|---|---|---|
| 2.1 | row "Idle / loaded latency, other socket" (03c:287), the Quadrant loaded cells are dashes (03c:286) | Chase from domain 0 into socket 1, domain 0; loaded. The Quadrant loaded remote-socket value was never measured; the table shows a dash. Add it only if a Quadrant node is available again | `thesis` locality (`flat-thesis-20261011T182357Z`, idle 250.32 / 222.48), `uloaded` for loaded |
| 2.2 | `tab:measured-limits` "Local / remote read" (03b:179) | 56-core read, local domains against the other socket | `remotehbm`, `uremote` |
| 2.3 | row "Uncore clock and package power, 56 HBM readers" (03c:291) | `sudo perf stat` uncore clock and RAPL power during 1.1 | `ustreams` (Quadrant: `uncore_ghz_s0` 1.535, `pkg_power_w_s0` 350.0) |
| 2.4 | row "42 HBM + 14 DDR against 56 HBM" (03c:295); `tab:measured-limits` node-aggregate cell (03b:189) | Per socket and per domain (for example 10 HBM + 4 DDR cores in a domain, against 14 HBM): does non-additivity hold within one tile? | `bandwidth_search` (Quadrant: `s0_striped_h42` 586.99, `s0_split_h56` 571.19; node `s01_striped_h42` 1,186.65 vs `s01_hbm_capacity56` 1,164.03). Needs the rewrite in section 0 |
| 2.5 | `fig:snc4-read-scaling` `\phfigure` (03c:229) | Read sweep 1, 2, 4, 8, 14 cores in one domain, and 14, 28, 42, 56 cores over four domains, HBM and DDR, useful rate, window medians and SD | `bandwidth2` (`bw2_read_scaling`; Quadrant overlay from `flat-bandwidth2-20261011T230637Z`, as in `figures/hw-characterisation/flat-read-scaling.tex`). Replace `\phfigure` with a pgfplots file using the `hw bench hbm/ddr` styles |
| 2.6 | `tab:measured-limits` "Two sockets, local / interleaved" (03b:184) | 112-thread read with per-domain first touch, against pages interleaved over all eight HBM nodes | `bandwidth_search` `span_hbm_membind` / `span_hbm_interleave` |

### Priority 3: optional

| # | Placeholder | Measurement | hw-bench producer |
|---|---|---|---|
| 3.1 | `\phtodo[SNC4]` Cache + SNC4 (03c:223); `tab:measured-limits` Cache-hit cell (03b:194) | Working-set sweep 8–128 GiB, 56 cores, hit fraction from counters. Under SNC4 each domain's cache holds that domain's DDR, so sweep per domain too | `ucapacity`, `cachefill` (Cache node only) |
| 3.2 | `\phtodo[SNC4]` projection Rooflines (03c:226) | oneDNN M-sweep at 14336×4096, per domain and per socket | `ugemmconv` |
| 3.3 | text `\tbd` campaign date (02b:285, 03c:222) | — | Fill in when 1.1–1.5 are done |

## 2. Literature placeholder (not a run)

- `\phtodo[LIT]` (02b:178): source the address interleaving in Quadrant and SNC4 and how last-level
  cache slices are used under SNC4 on Sapphire Rapids. The Intel Xeon CPU Max Configuration and
  Tuning Guide (bib key `intelmaxtuning`) is the first place to look. Its landing page loads, but
  the PDF could not be fetched automatically. LP1738 states the partitioning, not the interleave.
  Intel's SNC text that says a line "is never duplicated within the LLC banks" is in the
  Skylake-SP technical overview, a different generation.

## 3. Notes on sources used in the new text

- McCalpin slides (`mccalpin2023slides`, local copy
  `~/Downloads/McCalpin_SPR_BW_limits_2023-05-24_final.pdf`): the values are on PDF pages 12
  (about 590 GB/s maximum read), 16 (about 575 GB/s at 56 cores) and 18 (SNC4: lower average latency
  from fewer hops, no die-to-die crossings and no contention with cores of other quadrants; MLC
  all-read about 707 GB/s per socket, "Not yet reproduced with instrumentation"). The notes and the
  comment in `03c-hardware-measurements.tex` say "slides 14 and 19"; those numbers do not match the
  PDF page numbers, and the PDF shows no printed slide numbers.
- Na et al. (`na2024llmcpu`) used a Xeon Max 9468 and, according to
  `benchmark/docs/history/06_LITERATURE_RESULTS.md`, Intel Extension for PyTorch 2.3, not llama.cpp.
  The thesis text says "LLM inference" only.
- LP1738: its text says SNC4 with binding is "more than 25%" above Quad, but its STREAM chart
  (`thesis/figures/lenovo-lp1738-stream-bandwidth.png`) shows 13–17% bound against bound
  (Flat 228% vs 201%); >25% holds only against unbound Quad. The thesis quotes the chart.
- LP1738: Flat + SNC4 has 16 NUMA nodes (DDR 0–7, HBM 8–15 in its figure); Cache + SNC4 has four DDR
  nodes per CPU. Its SNC4
  `numactl` example binds `-C 0-13` to the first HBM node, which suggests that cores 0–13 form
  domain 0. This is still to be confirmed on CRESCO8.
