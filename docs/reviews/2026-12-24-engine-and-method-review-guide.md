# Review guide: Chapters 4 and 5, placeholders in 6 to 9

Branch `docs/engine-and-method-chapters` (from `e15c97e`), local only. PDF: `build/thesis.pdf`.
Page numbers are the printed ones. No result of the running campaigns was read or used.

## What to read, and how long

| Read | Pages | Minutes | Why |
| --- | --- | --- | --- |
| Closely: 4.7 planner and 4.8 configurations | 49–54 | 25 | New mechanisms, Figures 4.8–4.10, Table 4.3 (Cache against Flat). Most review corrections landed here. |
| Closely: 5.3 baseline engines | 58–61 | 15 | New section: why vLLM missed HBM, the changed file, llama.cpp from outside, Figure 5.1. |
| Closely: 5.6 protocol and the rule for differences | 64–67 | 15 | The rule (win, lead, tie, loss) is a proposal and decides the wording of Chapters 6–8. |
| Closely: 5.1 contrasts and limits | 55–57 | 10 | Five contrasts, the three limits, Table 5.1. |
| Normal: 4.2–4.6 | 39–48 | 25 | Figures 4.1–4.3, 4.5, 4.6 carry the explanation; check that each figure says what you would say. |
| Skim: 4.1, 5.2, 5.4, 5.5 | 37–38, 57–58, 61–63 | 15 | Mostly facts with sources; Tables 4.1, 5.2, 5.3. |
| Skim: placeholders in 6–9 | 68–89 | 10 | Captions and table shells only; new `fig:cache-against-flat` (6.1) and `fig:settings-round` (6.5). |
| `docs/planning/CLAIMS-TO-RECHECK.md` | – | 10 | 24 sentences a result could refute, with the cells that test them. |

## Decisions that are yours (each has a red DECIDE or RUN note in the PDF)

1. **Node or mode.** Quadrant against SNC4 is attributed to the node ("on the SNC4 node"). Default used; p.56.
2. **Rule for differences.** Ranges must not overlap and medians differ by 2 %; a win needs three starts and both
   nodes. Under it the main campaign and every Cache-against-Flat comparison give leads only. Chapter 3 uses 5 %
   as noise between sockets. p.65.
3. **vLLM core counts.** HBM cells leave one core free per group (55, 13), DDR5 and Cache cells none. Rerun or
   report the limit. p.60.
4. **Cache block.** Postponed. Last plan: two Cache nodes, 8B on one, 70B on the other, three passes. The text says
   so and marks it open. pp.57, 65.
5. **Contrasts against research questions.** Chapter 1 does not state the questions yet; the five contrasts of
   5.1 are working questions.
6. **Design ladders.** Figures 4.4 and 4.7 and the effect column of Table 4.2 stay empty: no one-tree ablation
   exists or is planned. Keeping them costs about two pages.
7. **Places of the two new figures** (`fig:cache-against-flat` in 6.1, `fig:settings-round` in 6.5), the
   concurrency section of Chapter 8, and the title of Chapter 6.
8. **Bibliography.** Five keys are missing and marked LIT: `vaverka2025hmpt`, `wang2025hitchhiker`,
   `vllmcpu2026`, `karpathy2023llama2c`, `xue2025moeinfinity`; also the engine repository and the TinyLlama model.
9. **Page limit.** Body 89 pages against 78; Chapters 4–9 53 against 48. Nothing was shrunk. Cuts, by how little
   a reader would miss them (about 40 lines per page):
   1. Figures 4.4, 4.7, Table 4.2 and their paragraph: about 90 lines.
   2. Earlier-campaign protocol, counters and stall details in 5.5 and 5.6, to Chapter 7 or an appendix: 40.
   3. Table 5.3 (counters) to an appendix: 28.
   4. Table 5.2 merged into Figure 4.10: 24.
   5. Figure 4.6: 20. 6. Panels (a)–(c) of Figure 4.9: 11. 7. "KV state under the whole-layer strategy" to
      Chapter 7: 9. 8. Lower half of Figure 5.2: 8.
   Together about 6 pages; the rest must come from Chapters 2–3 or from the limit.

## Where the text departs from the prompt (the source wins)

- Decode attention reads half, not a third, of the KV bytes with the BF16 state; the memory is a third.
- The first placement check of the benchmark runs after the warm phase, not after loading (text and Figure 5.2).
- The engine checks the KV state at the end of a run, over the written positions, not at load.
- "HBM" for 70B Q8_0 on two sockets is the plan over both tiers with no decode weights in DDR5; the original
  copies and the embedding lie in DDR5. The engine has no HBM-only run of that model.
- Default ranks on one SNC4 socket: one. Four ranks need a setting, which the measurements use.
- Cache mode: the engine's default there is an unbound placement; the measurements bind to the DDR5 node.
- 512 and 32 KiB are volumes over UPI per sum (8B). The two-level form needs more than two ranks.
- Weights read per decode step and socket span about 4 to 130 GiB (not 131: decode reads one embedding row).
- The 598 cells per node are a selection from a larger configuration file. Only TinyLlama.c covers DDR5 fully.
- vLLM's 8-bit checkpoint is another quantisation; llama.cpp keeps a 16-bit float KV state.
- The settings round changes cores per rank, not the DDR5-core line; two of its changes move a second setting.
- The llama.cpp "factor of 20" was a combined prompt-and-generation rate in Cache mode, 1B model.
- Prefill is not called compute-bound: Chapter 3 shows INT8 below the DDR5 ridge up to 4096 positions.
- Section 4.7 now cites Chapter 3: reading both tiers together added about 2 % in the raw test.
- Table 4.1 and Table 4.2 were restructured; four patterns were added to `scripts/number_allowlist.txt`
  (`DDR5`, release numbers, `8-bit`/`16-bit`); stale rows were removed from the ledgers of Chapters 5, 6 and 8.

## Least sure

- "A little more than a quarter" of the packed rows in DDR5 for 70B on one socket (derived; DATA note).
- The 27 workloads: the text avoids the count of distinct length pairs; two are set-up tests.
- Stall numbers (6.5–14 s, 3.4–10.3 s) and the 99.9 % of unchanged vLLM: taken from the result documents, not
  rechecked against raw data. Compiler, kernel and library versions are not in the text (DATA note).
- Figure 4.5, lower left: one dotted line passes close to rank 3.
- The review found nothing run, only read: no claim was tested by executing the engine.

## Found in Chapters 1 to 3 (closed, not changed)

- `fig:cresco8-lstopo`, `tab:cresco8-manifest` and four appendix references are undefined (appendix not built).
- Chapter 3 lists the 8B and 70B models only; the campaigns also run Llama 3.2 1B. Table 3.8 has no 1B and no
  FP32 row, and its 70B size (69.8 GiB) is the llama.cpp file, not the engine's checkpoint (71.7 GiB, layers).
- Chapter 2 says one Flat node existed before December 2026; the earlier cross-engine and hybrid-memory
  campaigns used two Flat nodes.
- Chapter 2 calls the classifier "output projection"; Chapter 4 uses that name for the attention matrix and
  defines "classifier". Metric symbols in 5.4 now follow the TPOT equation of Chapter 2; Chapter 3 uses N for sequences.
- Percent signs are closed in Chapter 3 ("34%") and spaced from Chapter 4 on.
- The research questions in Chapter 1 are still a red note.

## Checks on the final tree

`check_numbers --check` OK (501 numerals); `check_figure_data` OK (5 figures); `todo_register` 81 open notes;
build OK; page budget FAIL (89 of 78). Reviews: one technical (code against text, 42 findings) and one reader
(PDF only, five questions); all WRONG findings corrected, the rest corrected or listed above.
