# Review plan — Chapter 1, Introduction

Target: `thesis/chapters/00-introduction.tex` (74 lines; thesis pp. 1–2).
Companion plan: [`01-theoretical-background-review-plan.md`](01-theoretical-background-review-plan.md).
Reviewed 20 November 2026 against the working tree on `develop` (uncommitted edits to this file included).

## 0. Author decisions (20 November 2026)

These decisions settle the original OQ-1, OQ-2, OQ-3 and OQ-5. They override the
recommendations in the tasks below wherever the two conflict.

| # | Decision |
|---|---|
| D1 | **Research question.** Umbrella RQ, engine-neutral: *on the Xeon CPU Max, how do HBM and DDR in different memory configurations (Flat, Cache), and the placement/scheduling of model weights and KV blocks, affect inference latency and throughput across model size, context length and concurrency?* llama.cpp and vLLM are not part of the RQs. |
| D2 | **Engines.** The primary instrument is a **C inference engine written from scratch**, so that the effects of the HBM/DDR memory system and the bottlenecks can be studied directly. **llama.cpp and vLLM are also measured, as baselines.** They are not the subject of the RQs (D1). The vLLM baseline is the **latest stock vLLM release for CPU**, not the earlier tiered-KV branch, which is therefore not a thesis contribution. *Confirmed by the author on 20 November 2026.* |
| D6 | **Models and precisions.** Not decided yet. The scope paragraph keeps a TODO note for them (see INT-3). |
| D3 | **Chapter 3.** Chapter 3 is the hardware characterisation. Its promises of a later llama.cpp/vLLM comparison *chapter* are to be removed (see INT-4). The baseline measurements under D2 belong in the experimental chapters, not in Chapter 3's framing. |
| D4 | **Memory modes.** Both **Flat and Cache** are in scope; a Flat-mode node is confirmed. |
| D5 | **Spelling.** **British -ise** throughout (normalisation, organisation, quantisation, behaviour, analyse). |

## 0a. Author-review markers (apply to every task, in both plans)

The author will read the thesis after the implementation work is finished. Implementing agents must
therefore leave visible markers wherever something needs the author's attention, instead of guessing
or silently deciding. Use the macros already defined in `thesis/thesis.tex` (lines 54–58), always
`inline` and at `\normalsize`, matching the existing TODOs:

| Marker | Macro | Use it when |
|---|---|---|
| **TODO** | `\todo[inline,size=\normalsize]{\textbf{TODO (INT-n):} …}` | Content is missing or depends on an author decision (e.g., D6 models/precisions, contributions that don't exist yet). |
| **REVIEW** | `\unsure[inline,size=\normalsize]{\textbf{REVIEW (INT-n):} …}` | A claim, number, citation or wording could not be verified, or was proposed by the agent rather than taken from the author or a checked source. |
| **NOTE** | `\info[inline,size=\normalsize]{\textbf{NOTE (INT-n):} …}` | A substantive edit the author should check: content deleted or moved, a section restructured, a symbol renamed, a cross-chapter change. |

**Rules:**
- Every marker names its task ID, and says in one or two sentences what to check and why.
- Never put a marker inside a caption, table, equation, figure environment or heading, because
  todonotes breaks there. Put it in the paragraph immediately after.
- Don't mark mechanical edits (spelling, acronym expansion, formatting).
- Delete content when a task requires it rather than commenting it out. Say what was removed in a
  NOTE, or in the log in §5 if the removal is minor.
- Never resolve or remove an existing TODO unless its task's acceptance criteria say so.
- After each phase, add one row per marker and per unmarked substantive change to the
  implementation log (§5).

The author can list every marker with:

```bash
grep -rnE '\\(todo|unsure|info)\[inline' thesis/chapters
```

## 1. Review summary

**Quality and completeness.** The chapter is an early draft. It's 1.5 pages long, two of its
three sections are incomplete (§1.2 has a TODO and §1.3 is only a TODO), and it cites
two sources. What's there is accurate and in keeping with the thesis's careful tone.

**Strengths.**
- Motivation correctly treats weights, KV state and workspaces as distinct memory demands
  (lines 10–13). It also avoids the common overclaim that model size alone determines memory need.
- Lines 23–30 introduce the Flat and Cache distinction correctly (cited to `intelmaxoverview`).
- The scope excludes training and multi-node inference explicitly (lines 49–51).

**Main weaknesses.**
1. **No research questions or contributions.** The objective (lines 34–36) names a topic, not a question.
   The author's notes already contain a working umbrella question. The chapter doesn't state it.
2. **Motivation is abstract.** It never makes the causal argument the thesis depends on:
   - low-batch decode reads roughly the whole weight representation per step, so it is bandwidth-sensitive;
   - Xeon Max HBM has about 3.3× DDR5's nominal bandwidth but only 64 GB per socket;
   - KV state grows with context × concurrency, so weights and KV compete for that HBM.

   Chapter 3 already derives all of these numbers (`tab:storage-levels`, `tab:token-bounds`),
   but the introduction doesn't use them.
3. **No positioning.** The bibliography has the relevant prior work, but none of it is cited here:
   - CPU inference: `shen2023efficientcpu`;
   - Xeon Max HBM: `reguly2023xeonmax`, `ibeid2025aurora`;
   - tiered weight/KV placement: `sheng2023flexgen`, `fang2025kvplacement`, `zhang2026cacheresident`.
4. **§1.2 mixes scope with methodology.** Lines 54–63 hold generic reporting principles rather than
   a concrete scope (engines, model sizes, memory modes actually available).

**Restructuring.** Keep the three-section skeleton. §1.1 needs a focused rewrite. §1.2 needs
substantial rework once the author fixes the research questions. §1.3 is written last.

## 2. Prioritised improvement tasks

### INT-1 — State the research questions and contributions
- [x] **Priority:** Critical · **Action:** ADD · **Unblocked by:** D1, D2, D4
- **Location:** §1.2 *Objective and scope*, lines 32–67 (p. 1–2). Replace the TODO at lines 65–67.
- **Problem:** The thesis has no stated research questions, hypotheses or contributions. A reader
  can't judge whether later chapters answer anything. "Investigates the memory requirements and
  performance…" (line 34) is a topic.
- **Required changes:**
  1. After the objective paragraph (line 36), state the umbrella RQ from D1. Then add 2–3 numbered
     sub-questions that keep the treatments separate. Suggested split, to be refined by the author:
     - **RQ1 (Cache mode):** how latency and throughput change with model size, context length and
       concurrency when HBM acts as a hardware-managed cache for DDR;
     - **RQ2 (Flat mode):** how placing weights and KV blocks in HBM or DDR, and scheduling work
       across the two tiers, affects the same metrics;
     - **RQ3 (optional):** which bottleneck limits each phase (bandwidth, capacity, latency or
       runtime overhead), as identified with the instrumented engine (D2).
  2. Keep the distinction from the 4 October note: Cache mode (transparent HBM cache) and Flat mode
     (software placement) are separate treatments, not two ways to run one policy. Placement and
     scheduling sub-questions apply only to Flat mode.
  3. Don't mention llama.cpp or vLLM in the RQs (D1). They appear only as baselines in the
     contributions and the scope.
  4. Add a short contributions list naming only work that the thesis actually contains. Candidates:
     - the capacity/traffic framework of Ch. 2;
     - the hardware characterisation of Ch. 3;
     - the from-scratch C inference engine used as a measurement instrument (D2), once it exists;
     - the experiments, once they exist, including the comparison against llama.cpp and vLLM
       baselines.

     Each contribution must point to a chapter or section with `\chapref`/`\secref`.
  5. Don't reuse the earlier research questions; the October review supersedes them.
  6. **Markers:**
     - Add a REVIEW after the RQ list, asking the author to confirm the sub-question wording, which
       the reviewer proposed and the author did not dictate.
     - Add a TODO for each contribution whose chapter doesn't exist yet: the C engine, the
       experiments and the baseline comparison.
- **Rationale:** Research questions are the backbone a Master's thesis is assessed against. Every
  later chapter (and the TODO in §1.3) depends on them.
- **Acceptance criteria:** §1.2 contains numbered RQs. Each RQ names its independent variables
  (mode/placement, model size, context, concurrency) and outcome metrics (latency, throughput; Ch. 2 §2.7).
  Each contribution cross-references an existing chapter. No result is claimed that the thesis doesn't report.
  The TODO at lines 65–67 is removed only when this holds.
- **Dependencies:** none, but INT-3 and INT-4 follow it.

### INT-2 — Rewrite the motivation as a concrete causal argument
- [x] **Priority:** High · **Action:** REWRITE
- **Location:** §1.1 *Motivation*, lines 4–30 (p. 1).
- **Problem:** The three paragraphs say that memory matters ("timely access to substantial amounts
  of data", lines 8–9; "Understanding the benefit of such systems requires considering…", lines
  28–30) without saying *why* HBM should help or *what* is uncertain. "Why CPUs at all?" goes
  unanswered. The only citations are `na2024llmcpu` and `intelmaxoverview`.
- **Required changes:** Rewrite §1.1 as 3–4 paragraphs (≤ ~1 page) following this argument:
  1. *Why CPU inference:* CPU nodes offer large memory capacity and are widely available in HPC
     centres. Some recent CPUs add matrix extensions and HBM. Cite `na2024llmcpu` (its abstract makes
     exactly this argument, verified in the local PDF) and, if appropriate, `shen2023efficientcpu`.
  2. *Why memory bandwidth:* Low-batch decode reuses little of each weight it reads, so its rate is
     bounded by bytes read per step ÷ bandwidth. Forward-reference `\secref{sec:roofline}` and
     `\secref{sec:platform-token-bounds}`; don't restate the equations.
  3. *The tension on Xeon Max:* HBM has higher nominal bandwidth (1 TB/s vs 307.2 GB/s per socket;
     ratio ≈3.3, from `tab:token-bounds`/Ch. 3) but 64 GB per socket (`02b-memory-subsystem.tex`
     lines 42, 72). KV state grows with context and concurrency (`\secref{sec:memory-requirements}`).
     Weights and KV therefore compete for HBM. Take every number from Chapter 3 with a cross-reference
     and don't introduce new ones.
  4. *What is open:* how the hardware modes and software placement of weights and KV affect latency
     and throughput. Position the work against 2–4 existing bibliography entries (e.g.,
     `reguly2023xeonmax`/`ibeid2025aurora` for HBM-CPU application studies; `sheng2023flexgen`,
     `fang2025kvplacement` for weight/KV placement in tiered memory). Write one sentence each, not a
     literature review. Verify each claim against the paper before citing (OQ-4).
- **Markers:**
  - Add a REVIEW after any sentence whose citation you couldn't check against the cited paper's
    text (OQ-4). Don't drop the sentence.
  - Add a NOTE at the end of §1.1 saying the motivation was rewritten and listing the sentences
    that were removed.
- **Preserve:** the sentence pair at lines 19–21 ("A processor can have considerable arithmetic
  capability… only when the computation can exploit it"); the Flat/Cache sentence with its citation
  (lines 25–28); the distinction among weights, attention state and workspaces (lines 10–13).
- **Rationale:** An examiner should understand by the end of §1.1 why HBM might help and why the
  answer isn't obvious. That's currently left implicit.
- **Acceptance criteria:**
  - The section states the bandwidth-bound decode mechanism, the HBM capacity/bandwidth trade-off
    with at least one number cross-referenced to Ch. 3, and the open problem.
  - At least 4 distinct, verified citations, all from `bibliography/references.bib`.
  - No new numerical claims without a source.
  - The thesis builds with no undefined references (`inv thesis`).
- **Dependencies:** Write after INT-1 so the open problem matches the RQs.

### INT-3 — Replace generic methodology text in §1.2 with a concrete scope
- [x] **Priority:** High · **Action:** SIMPLIFY / REWRITE · **Unblocked by:** D2, D4, D6
- **Location:** §1.2, lines 38–63, especially 52–63 (p. 1–2).
- **Problem:**
  - Lines 57–63 ("Allocation, placement and scheduling affect…", "Comparisons require explicit
    memory configurations…") are reporting principles. They belong in the methodology, and Chapter 2
    repeats them.
  - Lines 54–55 ("Architecture and runtime configuration are relevant because…") are vague.
  - The scope doesn't name the engine, model sizes/precisions, single-node/single-socket boundary,
    or memory modes.
- **Required changes:**
  1. Keep lines 38–46. They are a good statement of the problem: weights vs KV origins, lifetimes,
     and the workload parameters that shift the balance.
  2. Replace lines 52–63 with one scope paragraph listing concretely:
     - platform (CRESCO8 Xeon Max 9480 nodes, `\chapref{chap:experimental-platform}`);
     - the engines: a C inference engine written from scratch as the primary instrument, and
       llama.cpp and the latest stock vLLM CPU release as measured baselines (D2). Say in one
       sentence why the baselines are there, e.g. to show that the C engine's measurements are
       representative of production engines. Use the author's own justification if it differs.
       Record the exact vLLM version in the methodology, not here. If the justification sentence
       is the reviewer's suggestion rather than the author's, follow it with a REVIEW marker.
     - memory modes studied: Flat and Cache (D4);
     - model families/sizes and precisions: don't write these yet (D6). Put this todo note at the
       point in the scope paragraph where they belong, matching the TODO style already in the file:

       ```latex
       \todo[inline,size=\normalsize]{\textbf{TODO:} State the model families, sizes and
       precisions studied once they are fixed; use the same set across the C engine,
       llama.cpp and vLLM, or explain any differences.}
       ```
     - single-node inference.
  3. Reduce the methodology principle to one sentence with a forward reference to the methodology
     chapter, once that chapter exists.
- **Rationale:** A scope should let the reader predict what the experiments cover. Generic
  principles don't, and they duplicate Ch. 2 (see companion task BG-2).
- **Acceptance criteria:** The scope paragraph names the engines, memory modes and node boundary,
  and contains the D6 todo note in place of the model/precision range. Every item matches what the experimental chapters report. No sentence in §1.2
  is a reporting rule ("must", "require explicit…").
- **Dependencies:** INT-1.

### INT-4 — Write the thesis organisation
- [ ] **Priority:** Medium · **Action:** ADD · **Blocked by:** final chapter list · *Step 1 done 20 Nov 2026; step 2 pending*
- **Location:** §1.3, lines 69–73 (p. 2).
- **Problem:** The section is only a TODO. Chapter 3 also makes forward promises that D3 withdraws:
  - `02-experimental-platform.tex` lines 12–14 promise a measurement chapter and a chapter on
    "real inference back ends";
  - `03b-platform-llm.tex` lines 11–14 promise that a later chapter compares llama.cpp and vLLM.
- **Required changes:**
  1. **Cross-chapter edit, authorised by D3 (can be done now):** remove the llama.cpp/vLLM comparison
     promise from both Chapter 3 locations. Keep the description of Chapter 3 as the hardware
     characterisation. Keep a forward reference to later measurement/experiment chapters only if
     such a chapter is planned, and phrase it generically, without naming engines.
     - Leave a NOTE (INT-4) in each Chapter 3 location stating what was removed.
     - Add a TODO (INT-4) in `03-cresco8-cluster.tex` at the observed-configuration subsection
       (`sec:cresco8-observed`) asking the author to record the confirmed Flat-mode node (D4)
       alongside the Cache-mode check (OQ-3).
     - Make no other Chapter 3 changes.
  2. **At the end of the thesis:** write §1.3 with one sentence per chapter and appendix in final
     order, using `\chapref`/`\appref` labels. Don't describe chapters that don't exist in
     `thesis.tex`.
- **Acceptance criteria:**
  - `grep -n 'llama\|vLLM\|back end' thesis/chapters/02-experimental-platform.tex` finds no
    comparison promise.
  - `03b-platform-llm.tex` lines 11–14 no longer name a llama.cpp/vLLM comparison chapter.
  - In §1.3, each `\input` chapter in `thesis/thesis.tex` is listed once, in order. The TODO is
    removed. No undefined references.
- **Dependencies:** Step 1 is independent. Step 2 comes last, after all chapters are fixed.

### INT-5 — Terminology, abbreviations and spelling
- [x] **Priority:** Medium · **Action:** CORRECT
- **Location:** lines 6, 35–36, 40, 69.
- **Problem:**
  - "LLM" is used (line 35) but never expanded with its acronym. Line 6 says "Large language
    models" without "(LLMs)".
  - "KV state" (line 36) is used before keys and values are explained (line 40).
  - "behavior" (line 36) is American spelling, while Chapter 3 uses "behaviour"
    (`02-experimental-platform.tex` line 14).
  - "organization" (heading, line 69) doesn't follow the British -ise convention (D5).
- **Required changes:**
  - Line 6: "Large language models (LLMs)".
  - First use of KV: "key–value (KV) state", or reorder so lines 39–41 come first.
  - "behavior" → "behaviour".
  - "organization" → "organisation", in the heading and anywhere else in the file.
- **Acceptance criteria:** Every acronym in Ch. 1 is expanded once at first use.
  `grep -nE 'behavior|i[z]ation|i[z](e|ed|es|ing)\b' thesis/chapters/00-introduction.tex` returns
  nothing. Words that are not -ize verbs (size, prize) are exempt.

## 3. Execution order

1. **Phase A (can start now):** INT-4 step 1 (Chapter 3 promises), then INT-1, then INT-3 (with
   the D6 todo note for models and precisions).
2. **Phase B:** INT-2 (motivation aligned to the RQs), with INT-5 applied in the same edit pass.
3. **Phase C (end of thesis):** INT-4 step 2.

INT-5 can run on its own at any time if the author wants a quick pass first. Rebuild with
`PYENV_VERSION=3.10.13/envs/.env pyenv exec inv thesis` after each phase and check that the log has no
undefined references or citations.

## 4. Open questions and verification

- **Resolved by D1–D6:**
  - RQ framing;
  - engines: the C engine, plus llama.cpp and the latest stock vLLM CPU release as baselines;
  - Chapter 3 promises;
  - memory modes;
  - spelling;
  - models and precisions, deferred with a todo note.
- **OQ-1 (author, deferred):** The model families/sizes and precisions are still to be chosen. When
  they are, replace the D6 todo note in §1.2 with the list.
- **OQ-3 (platform record):** Chapter 3's observed-configuration section (`sec:cresco8-observed`)
  should record the confirmed Flat-mode node (D4) next to the Cache-mode observation.
  *Implementation finding:* Chapter 3 already has a paragraph "The Flat-mode node" with its NUMA
  topology, but no check date or probes. The Cache-mode checks in Chapter 3 are dated 29 September
  and 11 October 2026; the "7 September" check comes from the 4 October research note. The INT-4
  TODO asks the author to add the date and probes.
- **OQ-4 (verification):** Before citing them in INT-2, confirm that `reguly2023xeonmax`,
  `fang2025kvplacement`, `sheng2023flexgen` and `shen2023efficientcpu` support the specific
  sentence. Only `na2024llmcpu` and `ibeid2025aurora` were checked against local PDFs in this
  review. `dongarra2026gpus` is an unpublished manuscript; cite it only with the author's agreement.
- **Not verified:** No thesis manual or grading rubric was available, so formatting compliance
  wasn't checked. Page numbers come from a local Tectonic build of the current working tree.

## 5. Implementation log (filled in by implementing agents)

Add one row per marker left in the thesis and per substantive change that has no marker. The
author reviews this table together with the markers once all phases are finished.

| Task | File:line | Marker (TODO / REVIEW / NOTE / none) | What the author should check |
|---|---|---|---|
| INT-4 | `02-experimental-platform.tex`:15 | NOTE | Removed the closing clause promising a chapter on real inference back ends. |
| INT-4 | `03b-platform-llm.tex`:15 | NOTE | Removed the promise that the next chapter compares llama.cpp and vLLM against the ceilings. |
| INT-4 | `03-cresco8-cluster.tex`:141 | TODO | Ch. 3 already has a "Flat-mode node" paragraph with its NUMA topology, but no check date or probes. Add them and confirm the configuration. |
| INT-2 | `00-introduction.tex`:64 | NOTE | Motivation rewritten. Lists the removed sentences. `shen2023efficientcpu`, `reguly2023xeonmax`, `ibeid2025aurora`, `sheng2023flexgen` and `fang2025kvplacement` were checked against abstracts only; `na2024llmcpu` against the local PDF abstract. |
| INT-2 | `00-introduction.tex`:14-22 | none | Reviewer correction: dropped the unsupported "CPU nodes are widely available in HPC centres" claim. Reworded the `na2024llmcpu` sentence to what its abstract says (larger memory than most GPUs, matrix accelerators, DDR+HBM). Reworded the `shen2023efficientcpu` sentence to its abstract (capacity and bandwidth demand; weight-only quantisation and optimised kernels). Removed the agent's REVIEW once the Na et al. abstract was checked. |
| INT-2 | `00-introduction.tex`:45-47 | none | The 70B/4-bit example now matches Ch. 3 exactly ("sixteen concurrent 8k-token contexts", `sec:platform-capacity`). |
| INT-1 | `00-introduction.tex`:123 | REVIEW | Umbrella RQ (D1) and the proposed RQ1-RQ3 split. The provisional RQs in `07-thesis-methodology.tex` (`tab:research-questions`) also differ. |
| INT-1 | `00-introduction.tex`:147 | TODO | C3 (C engine): add a chapter reference. |
| INT-1 | `00-introduction.tex`:151 | TODO | C4 (experiments): add a chapter reference. |
| INT-1 | `00-introduction.tex`:155 | TODO | Baseline comparison: add a chapter reference. |
| INT-1 | `00-introduction.tex`:97-158 | none | New unnumbered subsections Research questions, Contributions and Scope inside §1.2; label `sec:intro-objective` added. The old "revisit objective and scope" TODO was removed. C1 now references both `sec:memory-requirements` and `sec:performance-background` (after the BG-3 split). |
| INT-3 | `00-introduction.tex`:175 | REVIEW | The justification for the baselines (representativeness of the C engine) is the reviewer's wording. |
| INT-3 | `00-introduction.tex`:180 | TODO | D6 models/precisions note (plan text, with the INT-3 label added). |
| INT-3 | `00-introduction.tex`:187 | TODO | Add a forward reference to the methodology chapter once it is included in `thesis.tex`, and record the vLLM version there. |
| INT-3 | `00-introduction.tex`:91-93 | none | Reviewer correction: "Both must be considered alongside runtime buffers…" was recast as "Capacity, data movement and performance therefore depend on both…" so that §1.2 has no "must" sentence. |
| INT-4 | `00-introduction.tex`:194 | none | The Thesis organisation TODO stays for INT-4 step 2 (Phase C, end of thesis); only its spelling changed. |
| INT-5 | `00-introduction.tex` | none | LLM, KV, HBM and HPC are expanded at first use; "behaviour"; "organisation". |
| Build | `thesis/thesis.tex`:24 | none | `xcolor` is now loaded with `dvipsnames`, because `\info` (NOTE) uses `OliveGreen` and the build failed without it. |
| RQ (25 Dec 2026) | `00-introduction.tex`:68-93 | none | Three research questions, Tier, Topology and Capacity (labels `rq:tier`, `rq:topology`, `rq:capacity`), approved by the author on 25 Dec 2026. They supersede D1 and the RQ1-RQ3 split of INT-1. |
| RQ (25 Dec 2026) | `00-introduction.tex`:110 | TODO SCOPE | Cache mode is placed under RQ1 as a comparison and the Cache block has not run; confirm both. Models and weight formats are taken from `tab:factors` (this closes the D6 note of INT-3). |
| RQ (25 Dec 2026) | `00-introduction.tex`:154 | TODO ORG | The organisation names Chapters 2-9 by reference. Add the appendix sentence if the appendix stays; recheck when the titles of Chapters 6 and 8 are decided. |
| RQ (25 Dec 2026) | `00-introduction.tex`:97 | TODO CONTRIB | Contributions are still a placeholder (not part of this change). |
