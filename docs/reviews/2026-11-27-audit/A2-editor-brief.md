# A2 common brief for all chapter editors (approved by the author, 2026-11-28)

Repo root: `/Users/lucian/University/thesis` (git, branch `feat/thesis-memory-characterisation`). Thesis sources: `thesis/` (main file `thesis/thesis.tex`, `sapthesis` class). The thesis is a Sapienza MSc (Computer Science) thesis. Topic: CPU-based LLM inference on Intel Xeon CPU Max 9480 nodes of CRESCO8, which have on-package HBM2e and DDR5. It studies how memory modes and the placement of weights and KV state affect inference.

## Inputs you must read
1. `docs/reviews/2026-11-27-audit/A1-cut-map.md`: the approved cut map. §2 has the global rules, §3 the overlap resolutions, §4 your file group's rows, §5–7 the author's decisions (all approved as recommended), and §6 the citation fixes.
2. The detailed findings the map refers to: `A0-examiner-findings.md` (EX-*), `A0-hpc-findings.md` (HPC-*), `A0-copyedit-findings.md` (CE-*; §(d) is the style sheet), and `docs/literature/parts/existing-citations-audit.md`.
3. The original version of any file: `git show HEAD:<path>`. Use this to source material you must absorb from a file another editor owns.

## Approved decisions (summary)
- D1: SNC4 condensed to ≈150 words. State it is outside the measured configurations; only Quadrant was measured.
- D2: the per-socket HBM reference is 553 GB/s, counted (October, socket 0, 8 GiB, 56 cores). State the observed spread of 542–587 GB/s across campaigns and sockets. Sources are hw-bench `data/processed/thesis/principal_memory.csv@3865c21` and `data/processed/bandwidth_search/ranking.csv@3865c21` (s0 571, s1 587).
- D3: AVX-512 BF16 (`vdpbf16ps`) is 32 operations/cycle/core (hw-bench `configs/theory.toml@3865c21`, uops.info). 64 is the AVX-512 FP32 FMA rate.
- D4: §2.4 dissolved as a section. D5: Ch.3 reordered (see the map). D6: §2.8 condensed in place.
- D7: Q4_K_M = 4.89 bits/weight (llama.cpp quantize README, key `llamacpp2026`); Q8_0 = 8.5 bits/weight.
- D8: the number of Flat-mode nodes follows the platform records (E5 checks).

## Hard constraints
1. Do not write or alter the title, abstract, research questions, contributions, scope or thesis-organisation text. Their `\todo` placeholders stay exactly as they are. Write nothing that presupposes research questions or experimental results that do not exist yet.
2. Never invent data. Every number must already be in the thesis, in hw-bench (read-only clone at `/Users/lucian/University/hw-bench`; use `git -C /Users/lucian/University/hw-bench show 3865c21:<path>` — in zsh, quote the `rev:path` argument), or in a cited source. Derived arithmetic is allowed. List every number you added or changed in your summary, with its inputs or source. If a number looks wrong and the map gives no fix, flag it. Do not fix it from memory.
3. Never add a citation key that is not already in `bibliography/references.bib`. You may remove or move existing `\cite`s per the citation-fix table. If a claim needs a new source, keep the claim only if it is otherwise supported, and flag it in your summary.
4. British spelling (-ise). Formal, precise register: no hype, no filler. Follow the CE §(d) style sheet.
5. The thesis must stay compilable. Keep every `\label` that is referenced anywhere (`grep -rn 'label-name' thesis/`). If labelled content is removed, move the label to the nearest surviving text. Never rename a label. Update `\ref`/`\secref`/`\figref`/`\tabref`/`\eqnref`/`\appref` in your own files only. Report any reference in another editor's file that will break.
6. Shorten by removing redundancy and over-explanation. Do not cut argument or measured evidence. Do not shrink fonts, change spacing or squeeze figures.
7. Delete every rendered `\info{...NOTE...}` box in your files. Record a one-line gist of each in your summary. `\unsure` REVIEW boxes are resolved as the map says. Any other `\todo` that is not a protected placeholder becomes a LaTeX comment `% TODO(<id>): ...`, which you report.
8. Edit ONLY the files you own (listed in your assignment). Never delete files. Do not touch `editorial-review.md`, `references.bib`, other editors' files, or the GitHub repos. Do not commit, branch or stash. No ssh to any cluster.
9. A build check is optional and private: `cd /Users/lucian/University/thesis && tectonic --keep-logs --outdir /private/tmp/claude-501/-Users-lucian--claude-spares-spare-Gryjna/62879bd2-ea70-4d1b-b7ad-2095634a1799/scratchpad/build-<YOUR-ID> thesis/thesis.tex`. Other editors are editing other files at the same time, so errors outside your files are not yours. Report them, do not fix them.

## Label names reserved for new appendix sections (E5 creates them)
- `app:reproducibility` (exists): appendix chapter.
- `app:flat-mode-setup` (exists): exposing HBM in Flat mode.
- `app:placement-verification` (new): `numactl`/`libnuma`/`mbind` binding and residency-verification recipe, and the cpuset note.
- `app:cresco8-site` (new): scheduler, storage and software facts, and the `lstopo` figure (`fig:cresco8-lstopo`).

## New Ch.3 order (E5 sets the `\input` order)
3.1 `02-xeon-max-processor` · 3.2 `02b-memory-subsystem` · 3.3 `03-cresco8-cluster` (absorbs `02c`, retitled "Platform configuration"; keep label `sec:cresco8-observed` and the other referenced labels) · 3.4–3.5 `03c-hardware-measurements` (measured memory; measured projection Rooflines) · 3.6 `03b-platform-llm` (implications rebuilt on measured ceilings, with the closing synthesis table).

## Your output
1. The edited files.
2. A change summary at `docs/reviews/2026-11-27-audit/A2-<YOUR-ID>-summary.md` with:
   - (a) a table per file: section, words before → after (approximate), and the cut-map row applied.
   - (b) every removed passage of substance (one line each) and where its content now lives, if anywhere.
   - (c) every number added or changed, with its source or inputs.
   - (d) NOTE boxes deleted, each with a one-line gist; REVIEW and TODO resolutions.
   - (e) labels moved or kept, and any reference in another file that may break.
   - (f) flags for the supervisor: anything you could not do, unsupported claims you kept, and judgement calls.
3. A final reply of 10 lines or fewer: the files, the word counts before → after, and the top flags.
