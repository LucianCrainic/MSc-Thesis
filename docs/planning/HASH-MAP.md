# Engine commit map: old `llama3.x.c` hashes to current `TinyLlama.c` history

Built 5 December 2026 for the Chapters 4-9 work. The engine history was rewritten on 28 November 2026, so every engine
hash in `future-chapters-plan.md` (v1) is obsolete. Thesis text and ledgers cite the **new** hash only.

Rules for use:
- Rows matched by the engine's own table (`docs/history/hash-map.md@ffab59f`) were re-checked on 5 December: the row
  exists, and the new commit is an ancestor of `origin/develop`. These 23 rows may be cited.
- Rows marked *inferred* or *candidate* were matched by subject and date only. Do not cite them in a `.tex` file until
  the author confirms; cite the result document and job id instead.
- A deleted document is cited as `<old path>@2c91b0c` (last commit with the old layout) or, for the campaign ledger,
  `docs/campaign/hybrid-memory/LEDGER.md@5ddb243` (node labels instead of host names).

Repository: local clone of `LucianCrainic/TinyLlama.c`, ref `origin/develop` (tip `ffab59f`, 2026-12-05). All "new" hashes below were verified with `git log -1` and `git merge-base --is-ancestor <new> origin/develop`.
Source table: `docs/history/hash-map.md@ffab59f` ("hash-map.md row"). Where the match was made here ("subject+date", "diff"), the evidence is stated. No row disagrees with hash-map.md (hash-map.md has no row for the 9 hashes marked below).
Old hashes are not git objects in the clone (`git cat-file -t 10b7531` fails, same for the others), so old-vs-new could not be compared by diff; "diff" matching below means content of the new commit against the plan's description.
Not engine hashes (excluded): `3865c21` (H:), `8564696` (B:), `111b7e0` (K:); the 7-digit all-numeric tokens in the plan are Slurm job ids.

| old hash | new hash | new date | new subject (shortened) | how matched | on `origin/develop`? | confidence |
|---|---|---|---|---|---|---|
| `5e14327` | `ff72515` | 2026-11-27 | merge: docs/hybrid-memory-campaign (ledger: P4 C1/C2/C6/C7 verified, prewarm check, gate) | hash-map.md row | yes | high |
| `48459ce` (fhc) | `bf14024` | 2026-11-27 | docs: grid job predictions from the resolved plans | hash-map.md row | yes | high |
| `96a20ed` (fhc) | `2a683d1` | 2026-11-27 | tools, docs: planner capacity model in hybrid_limits (BF16 K/V copy, plan_layers) | hash-map.md row | yes | high |
| `cb02da3` (dhm) | `1fcee43` (inferred) | 2026-11-27 | docs: ledger: c4g predictions reconciled | subject+date+content (no hash-map.md row) | yes (also inside merge `fcc4c2b`, 2026-11-28) | medium |
| `c57fd23` | `fd72198` | 2026-10-31 | chore: merge phase one baseline into develop | hash-map.md row | yes | high |
| `2a16a18` | `d1a2c38` | 2026-11-01 | chore: merge phase two inference and benchmark work | hash-map.md row | yes | high |
| `446b680` | `6d21a91` | 2026-11-01 | chore: merge AVX-512 kernels, flat-mode benchmarks and profiling | hash-map.md row | yes | high |
| `fec5f44` | `a44944f` | 2026-11-07 | chore: merge NUMA topology and bound regions, worker teams, campaign tooling, batched prefill | hash-map.md row | yes | high |
| `40a9c2c` (A6) | `757eab5` (inferred) | 2026-11-09 | chore: merge the A6 results into develop | subject+date; `docs/history/timeline.md@ffab59f:98` names `757eab5` with job 5713411, the job the plan cites for A6 | yes | medium |
| `c34542f` (B1-B6, C4-C6) | `ffe3ed1` (inferred) | 2026-11-07 | chore: merge two-socket tensor parallelism (B1-B6) and AMX/BF16/INT8 prefill (C4-C7) | subject+date; timeline.md:108,125 give `ffe3ed1` as "Code" merge | yes | medium-high |
| `a0669a2` (leader pinning) | `9fd93dc` (inferred) | 2026-11-08 | fix: pin the socket leaders correctly; fuse Wo/W2 reductions; schedule large FP32 GEMVs dynamically | subject (architecture.md §6 item 7 describes the same fix) | yes (via `3c1a3c5`) | medium |
| `eb0bd60` (sync fix) | `65f2eb3` or `4d2b242` (candidate) | 2026-11-08 | tp: per-row flag reduction and per-worker join flags / workers: two-level team dispatch (LLAMA_TEAM_FANOUT) | subject only; architecture.md §6 item 6 attributes 87.3 -> 95.5 tok/s to fan-out + join flags + fused reduction | yes (via `3c1a3c5`) | low (which of the two) |
| `ee1ff8e` (sync fix) | `4d2b242` or `65f2eb3` (candidate) | 2026-11-08 | as above | as above | yes | low |
| `51e8424` (D1) | `3c1a3c5` | 2026-11-08 | chore: merge two-socket batched prefill (D1), warm-context, packed4 decode layout, B7/D1/D2 phases | hash-map.md row | yes | high |
| `fd5ec7b` (fused tiled attention) | `c271cb8` (candidate) | 2026-11-18 | merge: E2 tiled batched attention, LLAMA_ATTN=tiled | subject+date; alternative is feature commit `49ff516` (fused online softmax and PV, E2 step d) | yes | low-medium |
| `3cd89f9` | `7d6e230` | 2026-11-20 | feat: head-major K/V cache is the engine default (LLAMA_KV_LAYOUT=head) | hash-map.md row | yes | high |
| `a3402b6` | `4432ede` | 2026-11-21 | merge: refactor/simplify (November 2026 audit) | hash-map.md row | yes | high |
| `d1b45bf` | `3e864a1` | 2026-11-22 | merge: perf/prefill-gap | hash-map.md row | yes | high |
| `3a6db5b` | `b188f7b` | 2026-11-22 | merge: perf/wo-2s-split | hash-map.md row | yes | high |
| `01dc09d` | `f112c3e` | 2026-11-24 | merge: perf/gs64-gemm | hash-map.md row | yes | high |
| `af1d666` (gs32 AMX, half-shape tiles) | `392ecf0` (inferred) | 2026-11-24 | merge: perf/gs32-amx (AMX-INT8 for group size 32, half-shape tiles) | subject+date (feature commit `b377c27`); timeline.md:280 lists `392ecf0` | yes | medium-high |
| `b9b9bbb` | `63446d8` | 2026-11-24 | merge: perf/gs32-gemv (VNNI W8A8 decode GEMV at gs 32) | hash-map.md row | yes | high |
| `117cd0d` | `748f989` | 2026-11-25 | merge: merge/hbm-ddr-placement (LLAMA_PLACEMENT=hbm-only/ddr/hybrid) | hash-map.md row | yes | high |
| `1bc9189` | `94e33c7` | 2026-11-21 | Preserve legacy reports and honor pilot context capacity | hash-map.md row (plan calls it the feature-branch commit of hbm-ddr-placement) | yes | medium (subject does not say "placement") |
| `59f6bc6` | `cf26544` | 2026-11-25 | merge: perf/gemv-stagger (opt-in LLAMA_GEMV_STAGGER) | hash-map.md row | yes | high |
| `bd18928` | `16a2c4c` | 2026-11-25 | perf: LLAMA_GEMV_STAGGER on by default | hash-map.md row | yes | high |
| `ee24659` | `70eb8b8` | 2026-11-25 | merge: feature/70b-comparison (SYNTHETIC_KV=1, warm-up out of exchange timing) | hash-map.md row | yes | high |
| `571e182` | `b68b823` | 2026-11-26 | synthetic KV: keep forwarding the primer until a minimum compute time | hash-map.md row | yes | high |
| `5c86d9d` | `9f9538d` | 2026-11-26 | merge: feature/concurrent-tiers (LLAMA_HYBRID_SPLIT=rows) | hash-map.md row | yes | high |
| `a313020` | `d623f27` | 2026-11-25 | Concurrent tiers: LLAMA_HYBRID_SPLIT=rows splits each large Q8 matrix's output rows | hash-map.md row | yes | high |
| `e73408d` | `d6e5779` | 2026-11-27 | LLAMA_BENCH_PREWARM_SECONDS: opt-in untimed prewarm | hash-map.md row | yes | high |
| `10b7531` (llama3.x port, old `master`) | **UNMATCHED** | - | - | Tried: hash-map.md (absent); `git log --all` grep for "llama 3" before 2026-10-31 (no commits before that date exist: `git log --all --until=2026-10-30` is empty). `origin/master` is a single commit `e89b80a` "chore: initialize repository" (2026-10-31) with an EMPTY tree. | n/a | the pre-fork history is not in this repository (docs/history/timeline.md@ffab59f:10-16 says so) |

## Other hashes the repository itself provides for citation
- `2c91b0c` (merge: refactor/dead-code, 2026-11-29, on `origin/develop`): the last commit that still has the OLD doc layout and every deleted file (`docs/xengine-results.md`, `docs/plans/*`, `docs/status-2026-11-22.md`, `docs/campaign/hybrid-memory/LEDGER.md`, `reference-numbers.md`, `*-validation.md`). The repo's own docs cite deleted files as `2c91b0c:<path>` (`docs/README.md@ffab59f:106`, `docs/history/timeline.md@ffab59f:7`, `docs/roadmap.md@ffab59f:6`). `path@2c91b0c` is therefore the cleanest replacement for every plan citation `E:<old path>@5e14327`. Caveats: LEDGER/hybrid docs at 2c91b0c still carry cluster host names; the node-label pass is `6166ff7`; content is slightly newer than 5e14327 (it includes dhm up to 2026-11-28 and fhc).
- `0549cc5` (last develop commit with `bench/`), cited in `docs/building-and-testing.md@ffab59f:185`.
- Tip of `develop` when the plan was written: `ff72515` (= old `5e14327`). Current tip `ffab59f`.

## What happened to the unmerged branches (fhc, dhm)
- **fhc (`feature/hybrid-campaign`, `48459ce`/`96a20ed`): merged into develop**, as `bf14024`/`2a683d1` (both ancestors of `origin/develop`). Content on `origin/develop`:
  - P4 campaign script: `scripts/hybrid-campaign.sbatch` (last touched `e6359cb`, 2026-11-29)
  - summary tool: `tools/hybrid_campaign_summary.py` (`d1c55e6`, 2026-11-29); tests `tests/tools/test_hybrid_campaign.py`, `tests/tools/test_hybrid_limits.py`
  - results: `docs/results/hybrid-memory.md` (renamed from `docs/hybrid-memory-results.md` in `6568c4f`; last `5ddb243`); NOTE sections renumbered (see C-engine-paths.md (b))
  - validation: `docs/hybrid-memory-results-validation.md` was folded into the "Validation record" of `docs/results/hybrid-memory.md` by `479a41f` (2026-11-29)
  - limits model: `tools/hybrid_limits.py` with `plan_layers` at line 203 (`tools/hybrid_limits.py@6be6533`); doc `docs/research/hybrid-limits.md` (from `docs/plans/hybrid-limits.md`, `6568c4f`; last `ca56c4d`)
  - also present: `docs/research/hbm-capacity-study.md`, `docs/research/hbm-ddr-design.md`, figures `docs/figures/hbm-ddr-*.svg`.
- **dhm (`docs/hybrid-memory-campaign`, tip `cb02da3`): merged**, through `fcc4c2b` (2026-11-28, "ledger: P4 C3/C4, c4g, C6b, TTFT, h1 verified; gate 5968583") and earlier merges `ff72515`, `80c6e31`, `5828949`. The six ledger commits after `5e14327` are `52d15a2`, `eb01126`, `6cffd43`, `710610e`, `0c3bf64`, `1fcee43`; `cb02da3` is inferred to be `1fcee43` (6th; its LEDGER text has the c4g grid, kvfit-miss explanation and job 5963869 "submitted", as the plan quotes; the later `2cc0dd5`/`379c8df` record job 5963869 as finished).
  - BUT the LEDGER and `reference-numbers.md` are **not on `origin/develop` any more**: deleted by `6be6533` (2026-11-29, "docs: add the timeline, decision records, roadmap and cluster guide"). Last commit with them: `5ddb243` (node labels A-D applied; `6166ff7`), earlier `2c91b0c` (host names present). Cite as `docs/campaign/hybrid-memory/LEDGER.md@5ddb243`.
  - "reference-numbers" rows survive: copied verbatim, headings demoted, into the appendix "Appendix: values reported twice" of `docs/research/hybrid-limits.md` (row ids 1.02, 2.01, 2.91, 4.14 verified present, e.g. line 657 for 4.14). Cite `docs/research/hybrid-limits.md@ca56c4d` appendix, row id.
  - `LEDGER@5e14327:75` (kernel 5.14, no `MPOL_WEIGHTED_INTERLEAVE`) is line 75 of the file at `ff72515` too; the same line number holds at `5ddb243` (checked), so cite `LEDGER@5ddb243:75`.
- Plan items that changed state since it was written: job 5963869 (c4g grid) has finished, 52 runs, 0 failed, 1:46:34 (`docs/results/hybrid-memory.md@5ddb243` Validation record §1); P4 used 14.3 node-h of 40 (not 8.31) - the plan's budget line 435/433 is stale.
