# A3 mechanical build check, round 1

Build command: `tectonic --keep-logs --keep-intermediates --reruns 2 --outdir build thesis/thesis.tex` (run from repo root). No source files edited, nothing committed or deleted.

## 1. Build and page map

- **Status:** success. Tectonic wrote `build/thesis.pdf` (372.39 KiB). Only warnings, no errors.
- **Total PDF pages:** 38 (front matter PDF 1–5 with roman labels; arabic numbering starts at PDF 6).
- **Printed to PDF offset:** printed page = PDF page − 5 (checked against the PDF page-label tree).

| Part | Printed pages | PDF pages | Pages |
|---|---|---|---|
| Front matter (title, abstract, ToC) | i–v | 1–5 | 5 |
| Chapter 1 Introduction | 1 | 6 | 2 (printed 1–2) |
| Chapter 2 Background | 3 | 8 | 9 (printed 3–11) |
| Chapter 3 Hardware Characterisation | 12 | 17 | 13 (printed 12–24) |
| Appendix A Reproducibility Checklist | 25 | 30 | 5 (printed 25–29) |
| Bibliography | 30 | 35 | 4 (printed 30–33) |

- **Chapter 1 starts:** PDF page 6.
- **Appendix starts:** PDF page 30 (printed 25). Appendix is one chapter, A.
- **Bibliography starts:** PDF page 35 (printed 30).
- **Body pages:** PDF 6–29, i.e. printed 1–24 = **24 pages**.
- **Appendix page count:** **5 pages**.

## 2. Log findings (build/thesis.log)

- **LaTeX errors:** none.
- **Undefined references:** none.
- **Undefined citations:** none reported as "Citation undefined". One natbib warning:
  - `Package natbib Warning: Author undefined for citation agrawal2025evaluating` on printed page 10 (PDF 15).
  - Cause: `\citet{agrawal2025evaluating}` at `thesis/chapters/sections/05-inference-metrics.tex:11`. The `\bibcite` entry in `build/thesis.aux` has empty author and year fields, so the author name cannot be rendered. The `.bbl` entry itself is fine (author present in `bibliography/references.bib:545`).
  - Needs a visual check of PDF page 15. I could not render the page (no pdftoppm on this machine).
- **Multiply defined labels:** none.
- **Overfull hboxes:** **0**.
- **Underfull hboxes:** 3 log lines.
  - `thesis.tex:200`, badness 10000 (twice). This is the `\maketitle` block, where the title is still `TODO`.
  - `thesis.bbl:71`, badness 1264, bibliography entry at lines 64–71 (the llama.cpp entry).
  - Tectonic repeated the `thesis.tex:200` warning on each pass on the console, but the log holds two distinct lines.

## 3. Per-section table

Source: `build/thesis.toc`. Start = printed page (PDF = printed + 5). Pages = next start − start.

| No. | Title | Start (printed / PDF) | Pages (next start − start) |
|---|---|---|---|
| 1 | Introduction (chapter) | 1 / 6 | 2 |
| 1.1 | Motivation | 1 / 6 | 1 |
| 1.2 | Objective and scope | 2 / 7 | 0 (shares page with 1.3) |
| 1.3 | Thesis organisation | 2 / 7 | 1 |
| 2 | Background (chapter) | 3 / 8 | 9 |
| 2.1 | Transformer computation | 3 / 8 | 2 |
| 2.2 | Model weights: representation, loading and use | 5 / 10 | 0 |
| 2.3 | Autoregressive inference and KV state | 5 / 10 | 2 |
| 2.4 | CPU memory systems | 7 / 12 | 1 |
| 2.5 | Memory requirements | 8 / 13 | 1 |
| 2.6 | Performance models | 9 / 14 | 2 |
| 2.7 | Performance metrics | 11 / 16 | 1 |
| 3 | Hardware Characterisation (chapter) | 12 / 17 | 13 |
| 3.1 | The Xeon CPU Max 9480 processor | 12 / 17 | 2 |
| 3.2 | The memory subsystem | 14 / 19 | 3 |
| 3.3 | Platform configuration | 17 / 22 | 1 |
| 3.4 | Measured memory performance | 18 / 23 | 3 |
| 3.5 | Measured projection Rooflines | 21 / 26 | 1 |
| 3.6 | Implications for LLM inference | 22 / 27 | 3 |
| A | Reproducibility Checklist (appendix) | 25 / 30 | 5 |
| A.1 | Configuration probes | 25 / 30 | 0 |
| A.2 | Minimum platform record | 25 / 30 | 0 |
| A.3 | Exposing HBM in Flat mode | 25 / 30 | 2 |
| A.4 | CRESCO8 site facts | 27 / 32 | 0 |
| A.5 | Placement and residency verification | 27 / 32 | 3 |

Chapter totals against the baseline:

| Chapter | Current pages | Baseline | Difference |
|---|---|---|---|
| Ch.1 Introduction | 2 | 3 | −1 |
| Ch.2 Background | 9 | 17 | −8 |
| Ch.3 Hardware Characterisation | 13 | 17 | −4 |
| **Body total** | **24** | **37** | **−13** |

Note: the Ch.2 and Ch.3 drops are large. The build is clean (no overfull boxes, no undefined refs), so this reflects the current content, not a layout failure.

## 4. Rendered marker check

Included files are those reached from `thesis/thesis.tex` through `\input`, including the front matter, chapters, figures and appendix. `chapters/sections/00b-inference-engines.tex` is **not** `\input`-ed, so its markers do not render.

Rendered (included) markers:

- `thesis/front-matter/abstract.tex:2`: `\todo` "Write the abstract". Expected.
- `thesis/chapters/00-introduction.tex:61`: `\todo` research questions. Expected (Ch.1 placeholder).
- `thesis/chapters/00-introduction.tex:66`: `\todo` contributions. Expected (Ch.1 placeholder).
- `thesis/chapters/00-introduction.tex:71`: `\todo` scope. Expected (Ch.1 placeholder).
- `thesis/chapters/00-introduction.tex:76`: `\todo` thesis organisation. Expected (Ch.1 placeholder).
- `thesis/thesis.tex:178`: `\title{TODO}`. Expected. Not a marker command, so found by manual grep.
- `thesis/thesis.tex:55–59`: definitions of `\unsure`, `\change`, `\info`, `\improvement`, `\thiswillnotshow`. These are macro definitions, not rendered markers. `\thiswillnotshow` is set to disabled.

Commented-out markers in included files: none found. No `\change`, `\improvement`, or `\thiswillnotshow` uses in included files.

Unexpected rendered markers: **none**. The rendered set is exactly the expected placeholders plus `\title{TODO}`.

Markers in a non-included file (not rendered, for reference): `thesis/chapters/sections/00b-inference-engines.tex` lines 22 (`\todo`, BG-2), 82 (`\info`, NOTE BG-1b), 88 (`\info`, NOTE BG-2).

## 5. Citation keys in references.bib not cited in included files

25 keys have no `\cite*` in any included file:

dongarra2026gpus, goto2026aurorahpl, intelmax, eneacresco8slides, zhang2026cacheresident, jang2026itme, zhang2024nomad, wei2025tmac, zuo2026fairyfuse, kurt2026quantization, malakhov2025medlocalgpt, chen2025ktransformers, he2024distributedcpu, lu2026thinfer, peng2017hybridmemory, yuan2024roofline, chen2026memorybound, bi2026rooflinebench, arif2026inferencescaling, salaria2025metametrics, stuhlmann2025bench360, li2024hardwareperspective, jang2026hymcache, linuxxstate, intel8592

Of these, `salaria2025metametrics` is cited only in the non-included `thesis/chapters/sections/07-thesis-methodology.tex:273`. The other keys appear in no `.tex` source at all (only in stale `.aux`/`.bbl` files). `intelmax` is a separate key from `intelmaxoverview`/`intelmaxtuning`, which are cited. All cited keys resolve to bib entries.

## Other observations

- Stale intermediates `thesis/thesis.aux`, `thesis/thesis.bbl`, `thesis/thesis.pdf`, `thesis/thesis.toc` (dated 11 Oct) sit in the source folder. They are gitignored and were not used by this build, which wrote to `build/`.
- Build intermediates are in `/Users/lucian/University/thesis/build/` (`thesis.log`, `thesis.toc`, `thesis.aux`, `thesis.bbl`).
