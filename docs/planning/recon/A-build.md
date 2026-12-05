# Thesis build recon (A-build)

Date: 2026-12-05. No tracked source file was edited and nothing was committed.

## Method and deviations

- Tree 1 (`docs/chapters-4-9-skeleton`, worktree `<thesis repo>`): built with `PYENV_VERSION=3.10.13/envs/.env pyenv exec inv thesis`, which runs `tectonic --keep-logs --reruns 2 --outdir build thesis/thesis.tex`. The `inv` run produced `build/thesis.pdf` and `build/thesis.log`, but its default output drops `.aux`/`.toc`. To read chapter page numbers from the `.toc`, I rebuilt with the same tectonic flags plus `--keep-intermediates` (exit 0). The output stays in the git-ignored `build/` directory.
- Tree 2 (`docs/ch3-quadrant-snc4`): exported with `git archive` into `<scratch>/ch3tree`, then built with `tectonic --keep-logs --keep-intermediates --reruns 2 --outdir .../ch3tree/build .../ch3tree/thesis/thesis.tex` (exit 0). A first attempt failed only because the `build/` directory did not exist yet.
- Page numbers come from the `.toc` (arabic) and from pdftotext footer/heading matching per physical page. Both PDFs have the same mapping: **physical page = arabic page + 5**. Confirmed by chapter-opener pages: Chapter 1 (arabic 1) on physical 6, Chapter 2 (arabic 3) on physical 8, Chapter 3 on physical 19, Appendix A on physical 33 (tree 1) / 35 (tree 2), Bibliography on physical 38 (tree 1) / 40 (tree 2).
- Log counts come from `build/thesis.log` of the keep-intermediates rebuild in each tree.

## Tree 1: docs/chapters-4-9-skeleton

### 1. Compilation and warnings
- Compiled: yes (tectonic exit 0; `build/thesis.pdf` written).
- Undefined references: 0.
- Undefined citations: 0.
- Overfull hboxes: 0 total, 0 over 10 pt.
- Underfull hboxes: 9 (not requested; reported for completeness).
- "Label(s) may have changed. Rerun to get cross-references right." appears once, on the final run. The rerunfilecheck line says `thesis.out` has not changed, and no undefined-reference warnings are present.
- PDF text contains no `??` or `(?)` unresolved markers.

### 2. Pages and chapter lengths (arabic numbering; physical = arabic + 5)
- Total PDF pages: **47** (pdfinfo). Last arabic page: 42.
- Start pages: Chapter 1 = arabic 1 (physical 6); Chapter 2 = arabic 3 (physical 8); Chapter 3 = arabic 14 (physical 19); Appendix A = arabic 28 (physical 33); Bibliography = arabic 33 (physical 38).
- Chapter lengths: Ch1 = 3−1 = **2 pages**; Ch2 = 14−3 = **11 pages**; Ch3 = 28−14 = **14 pages**; Appendix A = 33−28 = **5 pages**; Bibliography = 43−33 = **10 pages** (arabic 33–42).
- Ordering in the document: Chapters 1–3, then Appendix A, then the Bibliography (the Bibliography is last).
- Total body pages, Chapters 1–3: arabic 1 to 27 = **27 pages** (Ch1 2 + Ch2 11 + Ch3 14). Chapter 3 ends on arabic 27, the last page before Appendix A.

### 3. Chapter 3 section start pages (arabic, from .toc)
- 3.1 The Xeon CPU Max 9480 processor: 14
- 3.2 The memory subsystem: 16
- 3.3 Platform configuration: 19
- 3.4 Measured memory performance: 20
- 3.5 Measured projection Rooflines: 23
- 3.6 Implications for LLM inference: 25
- Chapter 3 ends at arabic 27.

### 4. Markers in thesis/**/*.tex (file:line)
```
thesis/chapters/00-introduction.tex:62: \todo
thesis/chapters/00-introduction.tex:67: \todo
thesis/chapters/00-introduction.tex:72: \todo
thesis/chapters/00-introduction.tex:77: \todo
thesis/chapters/sections/00b-inference-engines.tex:22: \todo
thesis/chapters/sections/00b-inference-engines.tex:82: \info
thesis/chapters/sections/00b-inference-engines.tex:88: \info
thesis/front-matter/abstract.tex:2: \todo
thesis/thesis.tex:55: \unsure \todo   (2 occurrences on the line)
thesis/thesis.tex:56: \todo
thesis/thesis.tex:57: \info \todo   (2 occurrences on the line)
thesis/thesis.tex:58: \todo
thesis/thesis.tex:59: \todo
```
- Occurrence totals (all active, not in comments): `\todo` 11, `\info` 3, `\unsure` 1; `\phtodo`, `\tbd`, `\phfigure` 0.
- Note: `thesis/chapters/sections/00b-inference-engines.tex` is not reached from the main file (see item 5), so its markers do not reach the compiled PDF.

### 5. .tex files under chapters/ and chapters/sections/ not reached from thesis/thesis.tex
Found by following `\input`, `\include` and `\subfile` (comments stripped; 22 files reached in total):
- thesis/chapters/sections/00b-inference-engines.tex
- thesis/chapters/sections/01-hpc-and-clusters.tex
- thesis/chapters/sections/02c-sd650-v3-node.tex
- thesis/chapters/sections/07-thesis-methodology.tex

## Tree 2: docs/ch3-quadrant-snc4 (exported copy)

### 1. Compilation and warnings
- Compiled: yes (tectonic exit 0; `ch3tree/build/thesis.pdf` written).
- Undefined references: 0.
- Undefined citations: 0.
- Overfull hboxes: 0 total, 0 over 10 pt.
- Underfull hboxes: 9 (not requested).
- "Label(s) may have changed" appears once, on the final run, as in tree 1.
- PDF text contains no `??` or `(?)` unresolved markers.

### 2. Pages and chapter lengths (arabic numbering; physical = arabic + 5)
- Total PDF pages: **49** (pdfinfo). Last arabic page: 44.
- Start pages: Chapter 1 = arabic 1 (physical 6); Chapter 2 = arabic 3 (physical 8); Chapter 3 = arabic 14 (physical 19); Appendix A = arabic 30 (physical 35); Bibliography = arabic 35 (physical 40).
- Chapter lengths: Ch1 = **2 pages**; Ch2 = **11 pages**; Ch3 = 30−14 = **16 pages**; Appendix A = 35−30 = **5 pages**; Bibliography = 45−35 = **10 pages** (arabic 35–44).
- Ordering: Chapters 1–3, Appendix A, then the Bibliography (last).
- Total body pages, Chapters 1–3: arabic 1 to 29 = **29 pages**. Chapter 3 ends at arabic 29.

### 3. Chapter 3 section start pages (arabic, from .toc)
- 3.1 The Xeon CPU Max 9480 processor: 14
- 3.2 The memory subsystem: 16
- 3.3 Platform configuration: 20
- 3.4 Measured memory performance: 22 (subsection 3.4.4 "Quadrant and SNC4": 24)
- 3.5 Measured projection Rooflines: 25
- 3.6 Implications for LLM inference: 27
- Chapter 3 ends at arabic 29.

### 4. Markers in thesis/**/*.tex (file:line)
```
thesis/chapters/00-introduction.tex:62: \todo
thesis/chapters/00-introduction.tex:67: \todo
thesis/chapters/00-introduction.tex:72: \todo
thesis/chapters/00-introduction.tex:77: \todo
thesis/chapters/sections/00b-inference-engines.tex:22: \todo
thesis/chapters/sections/00b-inference-engines.tex:82: \info
thesis/chapters/sections/00b-inference-engines.tex:88: \info
thesis/chapters/sections/02b-memory-subsystem.tex:178: \phtodo
thesis/chapters/sections/02b-memory-subsystem.tex:195: \phtodo
thesis/chapters/sections/02b-memory-subsystem.tex:216: \tbd (x2)
thesis/chapters/sections/02b-memory-subsystem.tex:221: \tbd
thesis/chapters/sections/02b-memory-subsystem.tex:226: \tbd (x3)
thesis/chapters/sections/02b-memory-subsystem.tex:242: \phtodo
thesis/chapters/sections/02b-memory-subsystem.tex:285: \tbd
thesis/chapters/sections/03-cresco8-cluster.tex:81: \tbd
thesis/chapters/sections/03-cresco8-cluster.tex:95: \tbd
thesis/chapters/sections/03-cresco8-cluster.tex:102: \tbd
thesis/chapters/sections/03-cresco8-cluster.tex:109: \tbd
thesis/chapters/sections/03-cresco8-cluster.tex:117: \tbd
thesis/chapters/sections/03-cresco8-cluster.tex:124: \tbd
thesis/chapters/sections/03b-platform-llm.tex:175: \tbd (x4)
thesis/chapters/sections/03b-platform-llm.tex:179: \tbd (x2)
thesis/chapters/sections/03b-platform-llm.tex:184: \tbd (x2)
thesis/chapters/sections/03b-platform-llm.tex:189: \tbd
thesis/chapters/sections/03b-platform-llm.tex:194: \tbd
thesis/chapters/sections/03c-hardware-measurements.tex:222: \tbd
thesis/chapters/sections/03c-hardware-measurements.tex:223: \phtodo
thesis/chapters/sections/03c-hardware-measurements.tex:226: \phtodo
thesis/chapters/sections/03c-hardware-measurements.tex:229: \phfigure
thesis/chapters/sections/03c-hardware-measurements.tex:267: \tbd (x2)
thesis/chapters/sections/03c-hardware-measurements.tex:271: \tbd (x2)
thesis/chapters/sections/03c-hardware-measurements.tex:275: \tbd (x2)
thesis/chapters/sections/03c-hardware-measurements.tex:279: \tbd (x4)
thesis/chapters/sections/03c-hardware-measurements.tex:283: \tbd (x4)
thesis/chapters/sections/03c-hardware-measurements.tex:287: \tbd (x4)
thesis/chapters/sections/03c-hardware-measurements.tex:291: \tbd (x2)
thesis/chapters/sections/03c-hardware-measurements.tex:295: \tbd (x2)
thesis/front-matter/abstract.tex:2: \todo
thesis/placeholders.tex:2: \phtodo
thesis/placeholders.tex:4: \tbd
thesis/placeholders.tex:6: \phfigure
thesis/thesis.tex:53: \phtodo   (inside a % comment, not active)
thesis/thesis.tex:54: \phfigure (inside a % comment, not active)
thesis/thesis.tex:58: \unsure \todo (x2)
thesis/thesis.tex:59: \todo
thesis/thesis.tex:60: \info \todo (x2)
thesis/thesis.tex:61: \todo
thesis/thesis.tex:62: \todo
```
- Occurrence totals (active, excluding the two commented lines at thesis.tex:53–54): `\todo` 11, `\info` 3, `\unsure` 1, `\phtodo` 6, `\tbd` 47, `\phfigure` 2.
- Per-file `\tbd` is concentrated in 02b, 03, 03b, 03c and placeholders.tex; `\phtodo` and `\phfigure` appear in 02b/03c and placeholders.tex. Full per-line listing is above.
- Note: the unreached `00b-inference-engines.tex` holds 3 markers in both trees.

### 5. .tex files under chapters/ and chapters/sections/ not reached from thesis/thesis.tex
Same four files as tree 1 (22 reached in tree 1; 24 in tree 2):
- thesis/chapters/sections/00b-inference-engines.tex
- thesis/chapters/sections/01-hpc-and-clusters.tex
- thesis/chapters/sections/02c-sd650-v3-node.tex
- thesis/chapters/sections/07-thesis-methodology.tex

## Other observations
- `git -C <tree1> status --short` after the builds shows only `?? docs/planning/DECISIONS.md`. The build directory is git-ignored (`.gitignore:305: build/`). The file was not in the starting status snapshot. Its mtime is 2026-12-05 14:32:28, close to the first build, but no build task or repo file references `DECISIONS.md`, so the build did not create it. Left untouched.
- Front-matter placeholder pages show the text "TODO" on physical pages 1–2 in both trees.
