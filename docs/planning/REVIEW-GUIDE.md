# Review guide, Gate 2: Chapters 4-9 (skeleton and first drafts)

Branch `docs/chapters-4-9-skeleton`, 5 December 2026. Build: `inv thesis` → `build/thesis.pdf`. Float numbers below are the printed ones (plan ids differ where a placeholder float comes first). Decisions (D-numbers) are in `DECISIONS.md`.

## 1. What changed, by importance

1. **Chapter 7 has its argument in prose** (7.1-7.6): no mixed read exceeds HBM-only on one socket; the row split loses or ties when the model fits or only the KV state spills; it leads in one case, the 70B weights spilling on one socket (+10.4 % at d4096, +2.4 % at d32768).
2. **Chapter 5 fixes the vocabulary** the result chapters use: cell, step, block, repetition, dN/tN, the four evidence levels, and win / lead / tie / loss.
3. **Chapter 6**: 6.2 (no tier effect on prefill is claimed), 6.4 (70B on two sockets) and T6.1 filled with interim cross-engine values, no prose on them.
4. **Chapter 4**: 4.1 and 4.7 written; the rest is skeleton until the SNC4 branch merges and the one-tree ablation runs.
5. **Plan v2** with Quadrant against SNC4 as a factor (blocks S1-S4); no chapter of its own.
6. **Tooling**: placeholder macros, number ledger with a checker, TODO register, figure-data check, page-budget check.
7. **Literature audit**: 8 proposed sources, 12 corrections, nothing added to `references.bib`.

## 2. Pages against budget (draft build)

| Ch. | 4 | 5 | 6 | 7 | 8 | 9 | 4-9 | Body 1-9 | App. |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pages | 8 | 6 | 7 | 10 | 3 | 1 | 35 | 62 | 5 |
| Budget | 8.5 | 5.5 | 10.5 | 12 | 5.5 | 4.5 | 46.5 (cap 48) | cap 78 | cap 8 |

Placeholder floats are at final size; skeleton sections have no prose yet, so Chapters 6, 8 and 9 will grow. Over budget now: 5.1+5.4+5.5 at 4.4 pages against 3.0 (1.9 pages are floats, 0.45 TODO text; D40); 7.1 at 2.2 against 2.0 and 7.6 at 1.8 against 1.5 (D43); 4.1 at 1.3 against 1.0 (D33).

## 3. Read closely (about 2 h 5 min)

| Sections | Floats | Min | Look hardest at |
| --- | --- | ---: | --- |
| 4 intro, 4.1, 4.7 | Table 4.1, Figure 4.4 | 20 | the claim that placement must belong to the engine; the three-slice KV cost |
| 5 intro, 5.1, 5.4, 5.5 | Tables 5.1, 5.3, 5.4 | 30 | the win / lead / tie / loss paragraph of 5.5; what each campaign counted (5.4) |
| 6 intro, 6.2, 6.4 | Table 6.1, Figure 6.2 | 20 | the caption and marks of Table 6.1; the shares of the ceiling in 6.4 |
| 7 intro, 7.1-7.6 | Figures 7.1-7.3, Table 7.1 | 55 | the positioning paragraph of 7.1; the profile paragraph of 7.4; the rule of 7.6 |

## 4. Skim (about 10 min)

4.2-4.6, 5.2, 5.3, 6.1 (TODO text only), 6.3, 6.5, 6.6, 7.7, Chapters 8 and 9: headings, one TODO each and placeholder floats. Check only that the planned floats are the ones wanted. `TODO-REGISTER.md` (97 rows) says which block or decision fills each.

## 5. Judgement calls for the author to confirm or overrule

**Claims and wording**
- **Win, lead, tie, loss** (5.5, marked DECIDE): a win needs disjoint ranges over 5 repetitions and a second node. No comparison of the hybrid-memory campaign was repeated on the other node, so the weight-spill gain is a *lead*, and the fit cases and the KV-spill grid cells are small *losses*, not ties.
- **Prefill by tier** (6.2, D35): 3 cold repetitions with overlapping ranges; the engine's own study asks for 15. Nothing is claimed; a run is requested.
- **"Calibrated prediction", not "ceiling"** (D37): five cells of Table 7.1 measure above the limits model.
- **The older +11.1 % weight-spill gain is dropped** (D38): older tree, other baseline, cannot be rerun.
- **Novelty of 7.1 is narrowed** (D24): Vaverka et al. (IPDPSW 2025) measured mixed placement on a 9468; the text claims only what they did not do. Na et al. used IPEX 2.3 on a 9468 (D23); the Chapter 3 branch overstates that paper.
- **Chapter 6 title** contradicts 6.4 (the 70B does not fit under `hbm-only`); two candidates in a DECIDE mark (D36).
- **Cells are named by positions filled** (D34): the nominal 131072 cell is d130816 everywhere.
- **"KV"**, as in Chapters 2-3, replaces "K/V" (D44). Historical values that cannot be rerun carry no dagger (D29).

**Where the source won**
- Three statements in the engine's result documents disagree with their own tables or state an untested cause (core clock range, a 0.5-point agreement that is 0.6, the "because" of the shrinking weight-spill gain). The thesis follows the tables and attributes the explanations (D39). The documents themselves are unchanged.
- Table 5.3: the byte closure is 0.7 %, not 1.5 %. The 8B stall duration differs between two engine documents (flagged).
- 19 CONSISTENCY marks are open, none resolved silently. The main ones: item 1 (553 against 569.1 GB/s), 11 (one or two Flat nodes), 13 (70B weight size; plan v2 §10 quotes Chapter 3's older figure), 14 (KV precision).

**Figures and tables**
- Figure 7.1 has a y axis from 200 GB/s (said in the caption). Figure 7.3 shows the best split of each table, chosen after the run (said in the caption).
- Table 6.1: every value interim; the stock-vLLM "HBM" cell read 99.9 % of its bytes from DDR (mark a); llama.cpp on two HBM sockets (23.9) is below one socket (40.6), as in the source.
- Typesetting only (D45): shorter running head for Chapter 7; empty cells aligned.

**Process**
- The final build (`\phdraftfalse`) stops at the first `\phtodo`; with the two error macros downgraded in a scratch copy it compiles, so nothing else fails. `\phfigure` and `\interim` raise no error by design of the shared macro file: placeholder figures are caught by the register only.
- Review rounds: Chapters 4, 6 and 7 one each, Chapter 5 two (D33, D40, D42, D43). Two early subagents could not write in their own worktrees; their output was applied on the work branch instead (D26, D27).
- Not touched, to note: plan v1 names nodes in five places; one Chapter 2 figure writes "K/V".
- Literature: five questions in `LITERATURE-GAPS.md` §6; drafts carry `\phtodo[LIT]` in place of the 8 proposed keys (D25).

## 6. Total review time

Guide 10 min, close reading 2 h 5 min, skim 10 min, `DECISIONS.md` D23-D45 15 min, `LITERATURE-GAPS.md` §6 10 min: **about 2 h 50 min**. `NUMBERS-LEDGER.csv` (392 numerals, each with source, job and kind) is for spot checks, not for reading.
