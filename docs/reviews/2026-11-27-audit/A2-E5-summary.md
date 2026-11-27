# A2 E5 change summary (Ch.3 group B, appendix)

## (a) Words before -> after (approximate, prose + table + captions)
| File | Section | Before -> after | Cut-map row |
|---|---|---|---|
| `02-experimental-platform.tex` | Ch.3 opener | ~130 (+NOTE ~55) -> ~65 | Ch.3 opener C->60; `\input` order F |
| `02c-sd650-v3-node.tex` | 3.3 node (merged) | ~230 -> 0 (file kept, comment only, no longer `\input`) | 3.3 merge |
| `03-cresco8-cluster.tex` | 3.3 Platform configuration | ~1,070 -> ~550 | 3.3 C->520 |
| `a-reproducibility-checklist.tex` | Appendix A | ~560 -> ~1,150 | Appendix A, enable |
| `thesis.tex` | appendix lines | `\appendix` and `\input` uncommented | Appendix A |

## (b) Removed passages of substance
- Aurora / `goto2026aurorahpl` sentence: deleted (EX-35). Key now uncited in the thesis.
- Comparison with general CPU nodes (Emerald Rapids 8592+, `intel8592`): dropped from the body; `intel8592` now uncited in my files.
- "about a fortieth of one socket's HBM bandwidth" and the network scope argument: dropped (EX-46).
- Slurm IPMI energy accounting every 60 s and "energy per token is outside scope": dropped. It had no source in the platform records, and it was a protocol claim (EX-30). Wall power now sits in hw-bench (`ipmitool sensor`, since 2026-10-31).
- Scheduler, storage and software details: moved to `app:cresco8-site`. Lustre 6.9 PB / 90% occupied, `/tmp` free space (104 GB) and the "five nodes per user" QoS limit: dropped (no source). The doc gives a 250-node QoS ceiling instead.
- The 29 September allocation sentence: deleted. The `lstopo` paragraph and figure: moved to the appendix. The "Flat-mode node" paragraph: folded into the table's Flat column.
- Table rows DDR5 population, NUMA balancing/zone reclaim (merged into one row), Job cgroup: DDR5 population is now in the caption; the cgroup row is now in `app:placement-verification`.
- Binding recipe and cpuset paragraph (from `02b`, HEAD l.277-289): moved to `app:placement-verification`. E4 deletes them from `02b`.

## (c) Numbers added or changed
- "About 790 compute nodes": `cresco8doc` says 793 (760+17+15 = 792; partitions 754+14+14...), so "about" is used.
- 15 or 16 HBM nodes: doc 15 (14+2 in partitions = 16); Slurm 16 on 11 Oct (HEAD text).
- 1,024 GiB DDR5 and 128 GiB HBM per node: HEAD "1,024 GB / 128 GB" relabelled GiB (EX-60). Records: 8 x 65,536 MiB DIMMs per socket; 65,536 MiB HBM per socket.
- Flat distances 13 / 23 and 503 GiB / 64 GiB nodes: hw-bench `topology.json` and `docs/01_SCOPE_AND_TOPOLOGY.md@3865c21`.
- Table dates: Flat = campaign `flat-bandwidth2-20261011T230637Z` on hbm14. Cache = hbm15 on 11 Oct (HEAD, kept).
- `sudo perf stat` since 2026-10-19: `docs/03_METHODS_AND_DATA.md` and `docs/06_COUNTERS.md@3865c21`. hbm13 perf verified 2026-10-31: `06_COUNTERS.md`.
- Appendix: `/tmp` 214,643,507,200 B = 199.9 GiB ("about 200"); `/dev/shm` 540,680,376,320 B = 503.5 GiB ("about 504"); NVMe 960 GB (960,197,124,096 B); `MemSpecLimit` 10,000 MB; 1,031,266 MB `RealMemory`; Slurm 25.11.8; microcode 0x2c0003e0; GCC 11.4.1; Open MPI 4.1.7 (modules list). All are in `platform.json`, `site.txt` or `system.txt`, hbm01/hbm14, 11-12 Oct 2026.
- 200 Gb/s NDR: `cresco8doc` ("Mellanox-NDR 200 Gb/s") and `ibstat` record (2X NDR).

## (d) NOTE boxes and TODO
- NOTE (INT-4), Ch.3 opener: forward-reference removal. Deleted.
- TODO (INT-4), Flat-mode paragraph: resolved by the Flat column and date. Left as the comment `% TODO(INT-4)` asking the author to confirm hbm14 is the experiments' Flat node.

## (e) Labels
- Kept: `sec:cresco8`, `sec:sd650-node` (now subsection "Node and cluster", referenced by `07-thesis-methodology.tex:356`), `sec:cresco8-observed`, `tab:cresco8-manifest`, `fig:cresco8-lstopo` (moved to the appendix), `app:reproducibility`, `app:configuration-probes`, `app:platform-record`, `app:flat-mode-setup`.
- New: `sec:cresco8-properties`, `app:cresco8-site`, `tab:cresco8-site`, `app:placement-verification`.
- Removed (unreferenced): `sec:cresco8-scheduler`, `-storage`, `-software`.
- Build check, `-Z continue-on-errors`: no undefined references and no errors in my files. The only errors are in `03b-platform-llm` lines 14-52 (E6, mid-edit). The 03-cresco8 overfull box was fixed.
- Possible breakage: `07-thesis-methodology.tex:356` says the 100 Hz meter is administrative and cites `sec:sd650-node`; this still resolves. `02b` lines 176, 242, 267, 287 point to `sec:cresco8-observed`, which resolves. `02b` mentions of "regular partitions run Cache" need checking by E4 (see f).

## (f) Flags for the supervisor
1. **D8 not applied (kept "one Flat node").** hw-bench `3865c21` records hbm14 as the only Flat node (30 Flat records). hbm13 is a Cache node in 33 Cache records through 2026-10-31, with perf verified there on that date. The engine ledger (24-25 Nov) calls hbm13 and hbm14 Flat. Either hbm13 was reconfigured in November, or the ledger line is wrong ("hbm13/14 Flat per earlier jobs"). The author must decide. Commented as TODO(INT-4).
2. The HEAD text said the Flat node is "outside the regular partitions". The records (`site.txt`) show hbm14 in partition `cresco8_hbm`, and Cache jobs were submitted with `--exclude=cresco8-hbm14`. I removed the "outside the partitions" claim. E4's `02b:267-289` still says the regular partitions run Cache and the Flat node is outside them.
3. The Cache column (hbm15, 11 Oct) has no hw-bench platform record; hw-bench Cache records are hbm01/02/05/13 (hbm01 on 11-12 Oct). Values agree, but the hbm15 attribution is from HEAD only.
4. Appendix items without hw-bench record support, kept with an "author probe, 11 Oct 2026" label: `select/cons_tres`/`CR_CORE`, cgroup v2, module versions (GCC 12/14/15.1, oneAPI 2025/2025.3/2026.1), hwloc 2.4.1, node ranges hbm01-14 / hbm15-16. The `tuned` profile claim was dropped. If these cannot be defended, delete the rows.
5. `cpuset.mems.effective = 0-1`: verified for one exclusive job (hbm01, job 5317660). The Flat record came from a login shell, so the Slurm cpuset on the Flat node is not shown. The old "does not arise" claim is replaced by "not shown by these records". The engine ledger's placement PASS on hbm14 suggests it is admitted.
6. The `numactl`/`numa_maps` listing is my wording of the HEAD recipe; no flags or commands were taken from a source, node numbers are placeholders.
7. `cresco8doc` QoS: "up to 250 nodes" is a doc statement about user resources (unclear per partition). Slurm `sacctmgr` output is not in the records.
8. Unused keys now: `goto2026aurorahpl`, `intel8592` (in my files). Check whether other files use them.
9. Body count is ~550 words (target ~520) because the 7-row table counts in full.

## Round 2 (A3 review R3A items in E5 files)
- R3A-01: §3.3 text, caption and appendix probes intro now say the Cache column was read inside an exclusive allocation (hbm15, 11 Oct 2026) and the Flat column is a login-shell platform record (hbm14, 11 Oct 2026). The `sudo perf stat` entry stays in the Flat column, marked "since 2026-10-19, hbm14 only", sourced to hw-bench `docs/03_METHODS_AND_DATA.md@3865c21`.
- R3A-02: only the documentation count is given: 15 (14 in the partition table). The "16 in Slurm" figure is dropped because no record dates it.
- R3A-03: `cresco8doc` says the QoS limit of 250 nodes applies to partition `cresco8_cpu` only (the page says nothing on the HBM partitions). The appendix row is restored to "five nodes per user on `cresco8_hbm`", labelled author probe, 11 Oct 2026, with the doc's 250/`cresco8_cpu` noted. The five-node figure remains unverifiable in hw-bench.
- R3A-12: one sentence restored on why only HBM nodes are characterised (different core count, memory speed and LLC of the 8592+; `intel8592` cited again). NDR200 stays cited to `cresco8doc`.
- R3A-13: two sentences under the manifest give the page-policy consequences (no migration; reclaim before remote allocation).
- R3A-14: "read from the running system before each measurement" recast as a property (NUMA ids assigned at boot, differ between modes). The pre-existing "Each reported measurement carries" at appendix l.103 is untouched (platform-record section, not in the cut map).
- R3A-16: the `--cpunodebind` and `move_pages` command lines removed. The listing now uses `numactl --hardware`, `numactl --membind=<hbm-node>` (hw-bench `STREAMGAP.md`, `run_campaign.py`) and `/proc/<pid>/numa_maps` (hw-bench `run_bandwidth_search.py`), with a citation in the caption. `move_pages(2)` stays as one prose mention (brief's own recipe, no command).
- R3A-17: the manifest "Memory mode" row now points to §3.2.4 instead of repeating the 13/23 distances. The appendix comment no longer repeats them.
- R3A-04 (appendix): lstopo caption marks "113 MB L3 (as printed by lstopo)"; other capacities are GiB.
- Build: no errors or undefined references in my files.
