# A2 E4 summary (files: 02-xeon-max-processor.tex, 02b-memory-subsystem.tex)

## (a) Word counts (prose + tables + captions, tikz and comments excluded, approximate)
| File / section | Before | After | Row |
|---|---|---|---|
| 02-xeon (§3.1 all) | ~1,150 | ~900 | §4 Ch.3 group A, 3.1.1-3.1.4 |
| 02b (§3.2 all) | ~1,650 | ~1,370 | 3.2 lead-3.2.4 |
Total ~2,270 vs target 1,650: OVER by ~600 (tables and caption text count ~250 of it). Further trims are possible in 3.2.3 and 3.1.1 if the supervisor wants.

## (b) Removed passages of substance
- Tile paragraph, SNC4 description in 3.1.1: now only in 3.2.4. EDAC evidence: one clause.
- `arch_prctl(ARCH_REQ_XCOMP_PERM)` and `/proc/cpuinfo` flag list (3.1.3): deleted. `linuxxstate` no longer cited here.
- SMT/governor/acpi-cpufreq text (3.1.4): deleted (E5's manifest table owns it).
- "Intel does not publish a channel-level HBM figure": deleted.
- KNL aside + "what is new is AMX" (3.2): deleted (`peng2017hybridmemory` no longer cited here).
- STREAM paragraph (Na 588/233.8, Ibeid 680-840/235-245): deleted; E6 re-homes in §3.4.1. Ibeid/Na SNC4 finding kept in 3.2.4.
- "Flat mode is the strongest design" paragraph; "decode can stream weights from HBM cache" / "HBM-versus-DDR contrast" paragraph; counters paragraph (-> one clause + `\secref{sec:cresco8-observed}`).
- Binding/verification recipe and cpuset sentences (`cpuset.mems.effective`): deleted; E5 moves to `app:placement-verification`.
- "non-inclusive LLC" sentence: removed (see flags).

## (c) Numbers added or changed
- AVX-512 BF16: 64 -> 32 op/cycle (hw-bench `configs/theory.toml@3865c21`, uops.info). VNNI 256, AMX 1,024/2,048 unchanged.
- Effective clocks: AMX 1.99 GHz (BF16 1.9928, INT8 1.9931), AVX-512 FP64/FP32/BF16 2.488-2.489, VNNI 2.589 -> written "1.99 GHz for AMX and 2.49-2.59 GHz for AVX-512 and VNNI" (`principal_compute.csv@3865c21`, `ghz_effective`). Also stated that measured rates exceed base-frequency peaks (e.g. AMX BF16 112.9 vs 108.95 TFLOP/s).
- Capacities to GiB: 64 GiB HBM; ~512 GiB DDR5 (503 GiB visible; 503.1 GiB node 0, ~504 node 1 from `docs/01_SCOPE_AND_TOPOLOGY.md@3865c21`); 128 GiB node HBM; 16 GiB per stack. lstopo labels "64 GB MemCache / 503 GB" kept as printed by lstopo.
- Table `tab:flat-numa-nodes` (new): nodes 0,1 CPU+DDR; 2,3 CPU-less HBM 64 GiB; distances 13 local / 23 remote (same hw-bench doc).
- Lenovo binding effect: "doubled" -> "about 2x ... relative scale". 254 GB/s interleave: taken from §3.4.2 (`03c`, line ~107/138).

## (d) NOTE boxes / TODO
None present in these two files; none deleted.

## (e) Labels
All kept: sec:xeon-max-processor, -tiles, -cores, -isa, -peaks, sec:xeon-max-platform, sec:memory-hierarchy, sec:hbm-modes, sec:cache-mode, sec:hbm-clustering, fig:node-locality, fig:hbm-modes, tab:xeon-max-peaks. New: tab:flat-numa-nodes, tab:placement-policies.
Dependencies: `\appref{app:placement-verification}` is undefined until E5 creates it (currently the only undefined ref from my files). `\secref{sec:measured-memory}` / `sec:measured-cache` exist in 03c. External refs to my labels unchanged. `tab:xeon-max-peaks` caption/row text changed (03b, 03-cresco8, 02c cite it).
Build check: tectonic builds; no errors from my files.

## (f) Flags
1. HBM interface derivation (4x1,024 bit x 3.2 GT/s = 1,638.4 GB/s) NOT added: hw-bench `theory.toml` says the per-pin rate is not published, and no cited source gives 3.2 GT/s. `% FLAG` comment in source.
2. "48 outstanding misses" kept; source `anandtech2021goldencove` is a dead URL; `% FLAG` comment. Also kept as the cite for the 16 fill buffers.
3. "Non-inclusive LLC": removed, no other verified source.
4. "oneDNN dispatches BF16/INT8 GEMMs to AMX": no citation (no oneDNN key in references.bib); `% FLAG`.
5. 14 cores/tile, two channels/controller, one 16 GB stack/tile: now `nassif2022sapphire` + observed EDAC/lscpu topology (nassif not re-verified for HBM-per-tile).
6. VNNI 256 per cycle still cited only to `intelarchday2021` (A4 re-check per D3). The 3.1.3 text says the BF16 32 rate comes from uops.info instruction throughput, no thesis citation key.
7. D8: kept "one dedicated Flat node" wording in 3.2.4; E5 owns the final count.
8. Intel's KV/"HBM tag check consumes bandwidth" is stated as the likely mechanism, unpublished.
9. Placement table row "interleave" cites the 254 GB/s figure from §3.4.2 by reference only.

## Round 2
Counts (same method as round 1: prose, tables, captions; tikz and comments excluded; includes cite keys, so slightly generous).
| Part | Round 1 | Round 2 |
|---|---|---|
| §3.1 (all, incl. `tab:xeon-max-peaks`) | ~900 | ~740 |
| §3.2 (all, incl. both tables) | ~1,370 | ~1,100 |
| Total | ~2,270 | ~1,840 |
Changes: §3.2.2 description list replaced by one ~50-word paragraph (HBM-only needs DIMM removal; Flat DAX `app:flat-mode-setup`; Cache `sec:cache-mode`). §3.2.3 consequences compressed, counters sentence now "hit and fill counts need privileged uncore counters (sec:cresco8-observed)". Interleave row reworded (254 vs 1,159 GB/s, `sec:measured-placement`, which exists in 03c line 116). Six-configurations sentence cut to a clause. §3.1.1, 3.1.3 and 3.1.4 prose trimmed; D3 fix and reference-peak/clock correction kept. 3.2.1 and the Lenovo sentence shortened.
Build: tectonic stops on an error in `03b-platform-llm.tex:14` (Missing $), not my files.

## Round 3
Words: about 1,830 before; about 1,825 after (not increased).
- R3A-04: units set to GiB/MiB/KiB for hardware capacities (64 GiB HBM, 16 GiB stacks incl. figure, 112.5 MiB LLC, 48 KiB L1, 2 MiB L2, 1 KiB tiles; lstopo MemCache 64 GiB and NUMA node 503 GiB). Values unchanged. R3A-18: "HBM2e" dropped outside the spec table and the figure label (the Fig. 3.1 tile cards keep "HBM"; spec table row keeps HBM2e).
- R3A-05: "Intel does not publish..." replaced by "The tag check likely also consumes HBM bandwidth, even on a miss (the likely mechanism)". hw-bench `06_COUNTERS.md` not cited (not read by me).
- R3A-06: `lp1738` restored on the HBM-only sentence (it supported the HBM-only topology in HEAD).
- R3A-14: "Every result must name...", "Experiments must report both settings", "measurements need a warm-up pass", "must be read from" recast as platform properties.
- R3A-09: caption left; EDAC attribution noted in the text clause. R3A-10: "on the Flat node (campaign of 11 October 2026)". R3A-11: pointer to `sec:platform-llm` (label 3.6 exists in 03b). R3A-15: number removed from the Interleave row, pointer kept. R3A-20: `ibeid2025aurora` cited for the latency claim (existing key; Ibeid reports DDR/HBM latency per the cut-map E3 fix).
- Not done: R3A-07 and R3A-08 are A4/author items (FLAG comments kept). R3A-17, R3A-19: not my files.
