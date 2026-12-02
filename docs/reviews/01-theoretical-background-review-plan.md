# Review plan — Chapter 2, Background

Target: `thesis/chapters/01-theoretical-background.tex` and the section files it inputs:

| § | File | Lines | Pages |
|---|---|---|---|
| 2.1 Transformer computation | `chapters/sections/00-llm-inference-foundations.tex` | 67 | 3–4 |
| 2.2 Model weights | `chapters/sections/00a-model-weights.tex` | 126 | 5–7 |
| 2.3 Autoregressive inference and KV state | `chapters/sections/00c-autoregressive-kv.tex` | 126 | 7–9 |
| 2.4 Inference engines and CPU execution | `chapters/sections/00b-inference-engines.tex` | 74 | 10–11 |
| 2.5 CPU memory systems | `chapters/sections/01-cpu-memory-systems.tex` | 127 | 11–14 |
| 2.6 Memory requirements and performance models | `chapters/sections/04-performance-background.tex` | 345 | 14–19 |
| 2.7 Performance metrics | `chapters/sections/05-inference-metrics.tex` | 109 | 19–20 |

Companion plan: [`00-introduction-review-plan.md`](00-introduction-review-plan.md).
Page numbers come from a local Tectonic build of the working tree on 20 November 2026. The build
was clean: no undefined references or citations, and only underfull-box warnings outside this chapter.

## 0. Author decisions (20 November 2026)

The author's decisions are recorded in full in
[`00-introduction-review-plan.md` §0](00-introduction-review-plan.md#0-author-decisions-20-november-2026).
Four of them affect this chapter:

- **Engines (D2).** The primary instrument is a C inference engine written from scratch, and
  llama.cpp and vLLM are measured as baselines.
  - §2.4's llama.cpp/vLLM examples are therefore relevant and stay.
  - The background must describe engine responsibilities generically enough that the C engine
    fits the same vocabulary (loading, KV allocation, batching, kernels), so that the three
    engines can be compared on equal terms (see BG-2, BG-5).
- **Chapter 3 (D3).** There is no llama.cpp/vLLM comparison chapter. Any Ch. 2 sentence that
  points to "the experimental chapters" comparing engines must be phrased generically.
- **Modes (D4).** Flat and Cache are both experimental treatments, so §2.5.2 stays as it is. The
  optional HBM-only clause remains optional.
- **Spelling (D5).** British -ise throughout. This unblocks BG-7.

## 0a. Author-review markers

Apply the marker convention in
[`00-introduction-review-plan.md` §0a](00-introduction-review-plan.md#0a-author-review-markers-apply-to-every-task-in-both-plans):
TODO / REVIEW / NOTE, placed inline, never inside floats or equations, each naming its `BG-n` task.
Log every marker and every unmarked substantive change in §5 of this file. The task-specific
marker instructions below are the minimum; add more wherever something needs the author's judgement.

## 1. Review summary

**Quality and completeness.** This is a strong, technically careful chapter. It's about 18 pages,
which is appropriate for a Master's thesis background. All worked numbers were rechecked and are
correct:
- 16 GB = 14.90 GiB;
- 4.5 GB = 4.19 GiB;
- 128 KiB per position;
- 1 GiB at 8,192 positions;
- 46.90 GiB in total;
- the 2m/s_W intensity;
- the Roofline examples;
- the 17-position/16-block example.

The worked examples agree with Chapter 3 (8B BF16 ≈ 16 GB in `tab:token-bounds`).
All 18 citation keys resolve in `bibliography/references.bib`.

**Major strengths.**
- It separates weights / KV / temporaries cleanly (Table 2.1).
- Capacity terms are kept distinct: populated vs occupied vs reserved vs resident.
- The Flat/Cache explanation is correct, and the Roofline/Little's-law material is sound.
- The five author-drawn figures are clear and add information (checked as rendered).
- The chapter avoids the usual overclaims (prefill "always compute-bound", file size = memory).

**Most important weaknesses.**
1. **Over-qualification.** The chapter contains 9 × "need not", 5 × "must be", 3 × each of
   "does not imply" and "does not establish", and about 30 such qualifiers in total. Several paragraphs are reporting rules for experiments
   ("Comparisons state…", "Report model loading…", "must identify…"), not background. The
   narrative's main points are hard to pick out from the caveats.
2. **Citation support gaps.**
   - Continuous batching is credited to PagedAttention.
   - A small-batch-overhead claim is cited to Na et al., which (per the local PDF) doesn't discuss it.
   - MQA and Little's law are uncited.
   - The pre-norm figure cites a source-code file.
   - Metric definitions cite a documentation root URL.
3. **Forward dependency in §2.6.** "Arithmetic intensity" is used in §2.6.2 (line 131) but defined
   in §2.6.5 (line 202). §2.6 also has two labels for what are really two topics: capacity, and
   performance models.
4. **Redundancy.**
   - The numerical-quality caveat appears three times.
   - Residency is defined twice.
   - The text repeats the figure-reading instructions that are already in the captions.
   - The Roofline figure's explanatory cards repeat the following paragraph.
   - An out-of-scope cluster paragraph closes §2.5.
5. **Minor consistency issues.**
   - The symbol C means both the attention mask (Eq. 2.1) and the bytes in flight (Eq. 2.7).
   - "KV state" is used (§2.2) before it is defined (§2.3).
   - The metrics table omits decode throughput although the text relies on it.
   - Spelling is mixed (American "behavior" ×5, "Summarises" alongside -ize forms).

**Restructuring.** No chapter-level restructuring is needed. The one structural change is to split
§2.6 into two sections (BG-3). Everything else is tightening.

## 2. Prioritised improvement tasks

### BG-1 — Correct citation support for specific claims
- [x] **Priority:** High · **Action:** VERIFY / CORRECT
- **Location and problems:**

  | # | Where | Claim | Problem |
  |---|---|---|---|
  | a | `00b-inference-engines.tex` 33–36 (p. 10) | Continuous batching | Cited only to `kwon2023pagedattention`. The technique (iteration-level scheduling) originates in Orca: Yu et al., OSDI 2022, *Orca: A Distributed Serving System for Transformer-Based Generative Models*. It isn't in the bibliography. |
  | b | `00b-inference-engines.tex` 68–74 (p. 11) | Fixed overhead dominates small batches/short requests | Cited to `na2024llmcpu`. A text search of the local PDF (`bibliography/papers/na-2024-llm-inference-on-cpus.pdf`) finds "overhead" only for offloading. No support for this claim was found. |
  | c | `00c-autoregressive-kv.tex` 57–58 (p. 8) | MQA definition | No citation. The original is Shazeer, 2019, *Fast Transformer Decoding: One Write-Head is All You Need*, arXiv:1911.02150. It isn't in the bibliography. |
  | d | `00-llm-inference-foundations.tex` 34 (Fig. 2.1 caption) | Pre-normalised layer | Cited to `metallamamodel2026`, a GitHub source file with no year or access date in the rendered bibliography. `grattafiori2024llama3` is already in the bibliography and is a peer-citable alternative. |
  | e | `05-inference-metrics.tex` 10, 89 (p. 19–20) | Metric definitions (TTFT, ITL, TPOT) | Cited to `vllm2026`, the documentation root `docs.vllm.ai/en/latest/`. That's unstable and not specific. `agrawal2025evaluating` (already cited at line 97) is a better primary source for the definitions. |
  | f | `00a-model-weights.tex` 116–120 (p. 7) | "Storage savings do not establish speed or quality" | Cited to the llama.cpp repository (`llamacppproject2026`). A repository can document formats but can't support a general claim. The bibliography also has a duplicate llama.cpp entry (`llamacpp2026`, pinned commit). |
  | g | `04-performance-background.tex` 175 (p. 17) | Little's law | Uncited. The standard source is Little, 1961, *Operations Research* 9(3). Low importance on its own; fix it in the same pass. |

- **Required changes:**
  - (a) Keep the `kwon2023pagedattention` cite and add Orca once the bibliographic details are
    confirmed from the publisher page.
  - (b) Find a source that supports the claim, or keep the sentence as reasoning without the
    `na2024llmcpu` cite. Don't leave the current cite unless support is found.
  - (c), (g) Add the citations after confirming the details.
  - (d) Replace or supplement the citation with `grattafiori2024llama3` if that paper describes
    pre-normalisation (RMSNorm before each sublayer). Otherwise keep the current cite.
  - (e) Cite `agrawal2025evaluating` for the definitions. Keep `vllm2026` only where vLLM-specific
    behaviour is described, and point it at a specific, version-pinned page if possible.
  - (f) Either drop the cite (the sentence is a logical caveat) or cite the llama.cpp
    quantization-format documentation for the format facts only. Choose one llama.cpp key across
    the thesis (see OQ-3).
  - Add new entries to `bibliography/references.bib` only for (a), (c) and (g), with DOI or URL,
    and only after verifying them (no fabricated metadata).
  - **Markers:**
    - If a source can't be verified, don't add it. Leave a REVIEW after the sentence naming the
      candidate reference and what is unverified.
    - If a citation is removed (b, f), leave a NOTE saying which key was removed and why.
    - If `grattafiori2024llama3` doesn't clearly describe pre-normalisation (d), leave a REVIEW
      after the Fig. 2.1 paragraph. Don't put it in the caption.
- **Rationale:** Misattributed or unsupported citations are the most damaging kind of error for
  academic integrity in a background chapter.
- **Acceptance criteria:** Each of a–g has a verified supporting source or the cite has been
  removed with the sentence reworded as reasoning. New BibTeX entries have a DOI or arXiv ID.
  `inv thesis` gives no undefined citations.

### BG-2 — Reduce caveat density and remove experiment-reporting rules
- [x] **Priority:** High · **Action:** SIMPLIFY / REMOVE
- **Location:** throughout. Main passages:
  - `00b` 16–18 ("the experimental chapters must identify…"). Per D2, replace this with a
    descriptive sentence: an engine's name alone doesn't fix its kernels or memory policy, which
    is why each engine compared in this thesis is identified by version and configuration. Add a
    forward reference to where the C engine and the baselines are described, once that chapter
    exists.
  - `00b` 28–29 ("should therefore be named separately");
  - `00c` 124–125 ("Capacity models must state…");
  - `01-cpu` 109–111 ("Observed page placement… must support such a claim");
  - `05` 11–19 ("Their timing boundaries must be specified…", "Comparisons state…", "Specify whether…");
  - `05` 98–109 ("Direct phase timers specify…", "Report model loading and warm-up separately…",
    "Client and engine timestamps require…");
  - `00a` 79–80 ("A short loading timer also does not prove…").
- **Problem:** Background should explain mechanisms. These sentences instruct the experimenter.
  They also duplicate the commented-out reproducibility appendix
  (`appendices/a-reproducibility-checklist.tex`, rows near lines 127 and 145, covering residency
  and measurement boundaries). Overall caveat density hides the main points (see the counts in §1).
- **Required changes:**
  1. Delete pure reporting rules. Before deleting each one, check whether the appendix checklist
     covers it. If it doesn't, keep a single explanatory clause in Ch. 2 (e.g., "TTFT therefore
     depends on the chosen start boundary") rather than editing the appendix.
  2. Within each subsection, keep at most one qualification per concept. Delete a "need not" /
     "does not imply" sentence when the same point is already made earlier in the chapter.
  3. Rephrase imperative or normative sentences ("must", "should", "Report", "Specify") as
     descriptions of mechanisms.
  4. **Markers:** Leave at most one NOTE per section file, at its end, listing the reporting rules
     that were deleted and whether the appendix covers each one. That way the author can move any
     uncovered rule into the methodology later.
- **Preserve:**
  - the qualifications that prevent known overclaims: prefill is not universally compute-bound;
    file size ≠ resident memory; mapped ≠ resident; HBM ≠ lower latency; Roofline gap ≠ cause;
  - all definitions;
  - all worked examples.
- **Rationale:** This improves readability without losing rigour. Methodology rules belong where
  experiments are defined.
- **Acceptance criteria:**
  - `grep -cE 'need not|must (be|state|remain)|should (be|not)' ` over the seven section files
    drops by at least half (baseline on 20 November 2026: 19).
  - No sentence in Ch. 2 uses the imperative mood.
  - Each preserved qualification listed above is still present.
- **Dependencies:** Do this before BG-4 to avoid conflicting edits in the same paragraphs.

### BG-3 — Split §2.6 and remove the forward dependency on arithmetic intensity
- [x] **Priority:** Medium · **Action:** MOVE / MERGE
- **Location:** `04-performance-background.tex`, whole file (p. 14–19). It carries two labels
  (lines 2–3).
- **Problem:**
  - §2.6.2 (lines 124–132) computes a FLOP/byte ratio and refers to "actual arithmetic intensity"
    before §2.6.5 defines it (lines 198–207).
  - §2.6.3 (lines 155–169) is a two-paragraph fragment that belongs with the Roofline.
  - One section mixes two subjects: capacity (`sec:memory-requirements`) and performance models
    (`sec:performance-background`).
- **Required changes:**
  1. Split the file content into two sections, using the existing labels:
     - **§2.6 Memory requirements** (`sec:memory-requirements`): current §2.6.1 (lines 5–120) unchanged.
     - **§2.7 Performance models** (`sec:performance-background`), in this order:
       1. compute throughput (old §2.6.3, merged into the Roofline intro);
       2. Roofline (old §2.6.5, label `sec:roofline` kept);
       3. reuse and access traffic (old §2.6.2), now applying the defined intensity to
          prefill/decode;
       4. bandwidth requires concurrency (old §2.6.4, label `sec:littles-law` kept).
  2. Metrics becomes §2.8.
  3. Either keep one file with two `\section` commands or split it into two files. If you split
     it, update `01-theoretical-background.tex` lines 17–18.
  4. **Marker:** Leave a NOTE at the start of the new performance-models section, giving the old
     and new subsection order.
- **Rationale:** Each concept is defined before it is used, and the section titles describe their
  content.
- **Acceptance criteria:**
  - "arithmetic intensity" first appears at its definition.
  - Labels `sec:memory-requirements`, `sec:performance-background`, `sec:roofline` and
    `sec:littles-law` all resolve.
  - External references still point to the right place: `00a` line 125; `03b-platform-llm.tex`
    lines 22, 31, 199.
  - No change to equations or numbers.
- **Dependencies:** After BG-2. Coordinate with BG-4d (Roofline figure).

### BG-4 — Remove redundant passages
- [x] **Priority:** Medium · **Action:** MERGE / REMOVE / SIMPLIFY
- **Location and required changes:**
  - **a. Numerical-quality caveat, stated three times:**
    - `00a` 116–120: keep.
    - `00b` 60–66: keep only the independent-types point ("Quantized weights can coexist with BF16
      activations and a different KV type"; capacity/traffic vs execution consequences). Delete the
      accuracy sentence.
    - `05` 19: delete "representation changes also require evaluating numerical quality".
  - **b. Residency defined twice.** `00c` 84–87 defines resident memory in the KV context. `01-cpu`
    23–30 redefines file size / virtual / allocated / residency. Condense the `01-cpu` paragraph to
    the general definition plus the RSS shared-page caveat (lines 26–28), and add a back-reference
    to §2.3.3. Alternatively, move the general definition to `01-cpu` and have `00c` reference
    forward. The point is to define it once.
  - **c. Figure-reading instructions duplicated.** `00-llm-inference-foundations.tex` lines 21–27
    repeat the Fig. 2.1 caption. Reduce them to one sentence referencing the figure, and keep the
    point that the KV cache is stored state, not a stage in the activation path.
  - **d. Roofline cards duplicate the text.** In `04` lines 303–312, the "Left/Right of the ridge"
    cards repeat lines 326–332. Remove the cards from the TikZ figure (this also shortens it) and
    keep the paragraph with its worked example.
  - **e. Out-of-scope cluster paragraph.** Delete `01-cpu` lines 122–126 ("A cluster connects
    independently booted nodes…"). Multi-node execution is excluded by Ch. 1 (lines 49–51), and
    Ch. 3 §3.4 describes the cluster.
  - **f. Verbose TPOT reciprocal.** Reduce `05` lines 90–94 to one sentence: TPOT⁻¹ is the
    per-request generation rate, which differs from aggregate throughput.
- **Rationale:** About half a page of repetition removed, with no loss of content.
- **Acceptance criteria:** Each listed concept is stated once, with back-references where needed.
  Fig. 2.6 renders without the cards and its caption is still accurate. `inv thesis` builds cleanly.
- **Dependencies:** After BG-2. Do BG-4d together with BG-3.

### BG-5 — Make the metrics table match the text and the planned experiments
- [x] **Priority:** Medium · **Action:** ADD / CORRECT
- **Location:** `05-inference-metrics.tex`, Table 2.2 (lines 21–76, p. 20); text at 15–17 and 100–102.
- **Problem:**
  - The text distinguishes decode throughput (evaluated positions) from output throughput (emitted
    tokens), but the table has no decode-throughput row.
  - All three engines report or can time decode separately (D2): the C engine through its own
    phase timers, llama.cpp's benchmark through its generation rate, and vLLM through its serving
    metrics. Decode throughput is also the quantity the bandwidth bound in Ch. 3 predicts
    (`eq:token-bound`, per evaluated position), so the table needs it to make the engines
    comparable.
  - "p95" is used without being named as the 95th percentile.
- **Required changes:**
  - Add a "Decode throughput" row (tokens/s; evaluated positions per second of decode evaluation,
    from a direct phase timer) next to "Prefill throughput".
  - Write "95th percentile (p95)" at first use.
  - Keep all existing rows.
- **Acceptance criteria:** Every metric named in §2.7 text appears in Table 2.2 and vice versa.
  The table still fits on one page.

### BG-6 — Notation and terminology consistency
- [x] **Priority:** Medium · **Action:** CORRECT
- **Location and problems:**
  - Symbol collision: in Eq. 2.1 (`00-llm…` line 50), C is the attention mask. In Eq. 2.7
    (`04` line 179), C is mean bytes in flight.
  - "KV state" is first used in `00a` line 30, but the KV cache is defined in `00c` lines 42–43.
  - "Position" is used as a technical term from `00-llm…` line 57 onward without a definition.
- **Required changes:**
  - Rename one of the two Cs so that every symbol has a single meaning in Ch. 2. Suggested: mask →
    \(\mathcal{M}\). Update the equation caption (line 53) to match.
  - At `00-llm…` lines 63–64, add one clause defining the retained keys and values as **KV state**,
    held by the runtime in a **KV cache**. Then use the two terms consistently: state = data,
    cache = runtime structure.
  - At first use, add one clause defining a *position* as one token slot of a sequence that the
    model evaluates.
- **Acceptance criteria:** No symbol has two meanings within Ch. 2. "KV state", "KV cache" and
  "position" are each defined before first use.
- **Markers:**
  - Leave a NOTE after Eq. 2.1's paragraph recording the symbol rename.
  - Ch. 3 (`03b` lines 23–28) re-derives the weight-only intensity using b and w instead of m and
    s_W. Don't change that derivation. Leave a TODO (BG-6) there asking the author to align the
    symbols with Ch. 2 (OQ-4).

### BG-7 — Spelling convention
- [x] **Priority:** Low · **Action:** CORRECT · **Decided:** D5, British -ise
- **Location:** all seven section files, the figure sources they input (`figures/*.tex` labels
  such as "Normalization" in `transformer-overview.tex`), and captions.
  - "behavior" ×5: `00a` 84, 102; `00c` 87; `01-cpu` 107; `04` 39.
  - Figure sources: `transformer-overview.tex` lines 1 (comment), 41, 45, 58 ("Normalization" node
    labels are visible in Fig. 2.1); `weight-loading.tex` line 16 ("Serialized").
  - -ize forms in the section files, found on 20 November 2026: normalization ×7 (including "Normalization", "normalized"),
    organization(s) ×5, synchronization ×4, quantization/quantized ×7, initialization ×3,
    utilization ×2, factorization ×2, materializing/materialized/materialization ×3, serialized,
    parallelization, Optimized, Tokenization.
- **Required changes:**
  - Convert every -ize/-ization form to -ise/-isation (e.g. "normalisation", "quantised",
    "Tokenisation", "optimised").
  - "behavior" → "behaviour".
  - Keep "analyse" and "Summarises".
  - Don't touch LaTeX commands (`\footnotesize`, `\resizebox`), `\label`/`\ref` keys, file names,
    BibTeX titles, or quoted product names.
  - Apply the same convention to Ch. 1 (INT-5). Chapter 3 is out of scope for this plan; flag it
    for its own review.
- **Acceptance criteria:** Over the seven section files and the five Ch. 2 figure files,
  `grep -nE '[a-z]i[z](e|ed|es|ing|ation|ations)\b|behavior'` returns only LaTeX commands or
  non-verb words (size, prize, footnotesize). The build is unchanged except for the spelling.

### BG-8 — Bibliography rendering of web sources cited here
- [x] **Priority:** Low · **Action:** CORRECT
- **Location:** `bibliography/references.bib` entries `metallamamodel2026`, `pytorchloading2026`,
  `linuxnumaperf`, `linuxnumapolicy2026`, `vllmprefix2026`, `vllm2026`.
- **Problem:** `sapthesis.bst` ignores `urldate`. These entries therefore render with no year and
  no access date, while `vllm2026` and `llamacppproject2026` show "Accessed …" through `note`.
  Author capitalisation is also inconsistent ("vLLM contributors" vs "vLLM Contributors").
- **Required changes:** Add `year` and `note = {Accessed <date>}` (using the existing `urldate`)
  to each listed entry, and harmonise the author capitalisation. Only edit entries cited by
  Ch. 1–2.
- **Acceptance criteria:** Every web source cited in Ch. 2 shows a year and an access date in the
  rendered bibliography.

### Optional refinements (implement only if time allows)

If you name a model or format and can't verify it against its source, leave a REVIEW marker.
- **Ground the KV example.** In `04` lines 94–102, the example configuration (32 layers, 8 KV
  heads, d_h = 128) matches Llama 3 8B. Naming it with `grattafiori2024llama3` would tie it to
  Ch. 3's "8B" rows. Verify the configuration in the paper first.
- **Ground the four-bit example.** The format in `04` lines 65–68 (one 2-byte scale per 32
  weights) corresponds to llama.cpp's Q4_0 block. If you name it, verify against llama.cpp
  documentation.
- **Mention the third HBM mode.** §2.5.2 presents only Flat and Cache. One clause noting a third,
  HBM-only configuration, with a cross-reference to `\secref{sec:hbm-modes}`, would stop "Neither
  mode is a universal default" from implying there are only two.

## 3. Execution order

1. **Phase A — sources:** BG-1, then BG-8. These are independent of the prose edits, and their
   outcomes decide which sentences survive.
2. **Phase B — tightening:** BG-2, then BG-4 (excluding 4d).
3. **Phase C — structure and notation:** BG-3 together with BG-4d, then BG-6 and BG-5.
4. **Phase D — polish:** BG-7 (decided: British -ise), then any optional refinements. Do BG-7
   last so that new prose from earlier phases is converted too.

Rebuild after each phase with `PYENV_VERSION=3.10.13/envs/.env pyenv exec inv thesis`. Check the
log for undefined references or citations, and check that figures/tables stay near their first
reference.

## 4. Open questions and verification

- **OQ-1:** Resolved: British -ise (D5).
- **OQ-2 (verification):** The bibliographic details for Orca, Shazeer 2019 and Little 1961 must
  be confirmed from publisher or arXiv pages before adding them. They come from reviewer knowledge,
  not a lookup made in this review. `agrawal2025evaluating` wasn't checked against its text. Confirm
  that it defines TTFT/TPOT/ITL before relying on it for BG-1e.
- **OQ-3 (author):** Which llama.cpp entry is canonical: `llamacppproject2026` (project) or
  `llamacpp2026` (pinned commit audit)? The duplicate should be resolved across the thesis.
- **OQ-4 (cross-chapter):** Ch. 3 re-derives the decode intensity with different symbols
  (`03b` lines 23–28: b, w vs Ch. 2's m, s_W). Align them when Ch. 3 is reviewed. This plan doesn't
  edit Ch. 3.
- **Verified in this review:**
  - all arithmetic in §2.6;
  - every citation key resolves;
  - `ibeid2025aurora` supports "DDR lower idle latency" (Table II text, local PDF);
  - `na2024llmcpu` supports the prefill compute-bound / decode memory-bound framing (Sec. II,
    local PDF);
  - rendered Figures 2.1–2.6.
- **Not verified:**
  - external existence and metadata of web-only sources;
  - whether `metallamamodel2026`'s URL is still live;
  - compliance with a Sapienza thesis manual or rubric (none found in the repository).

## 5. Implementation log (filled in by implementing agents)

Add one row per marker left in the thesis and per substantive change that has no marker (for
example a BG-4 deletion or the removal of the Roofline cards). The author reviews this table
together with the markers once all phases are finished.

| Task | File:line | Marker (TODO / REVIEW / NOTE / none) | What the author should check |
|---|---|---|---|
| BG-1a | `00b-inference-engines.tex`:35-38 | none | Added `yu2022orca` (verified, USENIX OSDI 22 page) next to `kwon2023pagedattention`; I reworded the sentence to attribute iteration-level scheduling to Orca and its use with paged KV to vLLM. Check the wording. |
| BG-1b | `00b-inference-engines.tex`:82 | NOTE | Removed cite `na2024llmcpu` from the fixed-overhead sentence (no support in local PDF: "overhead" only concerns offloading); sentence now stands as reasoning. |
| BG-1c | `00c-autoregressive-kv.tex`:59 | none | Added cite `shazeer2019mqa` to the MQA definition (arXiv:1911.02150, verified). |
| BG-1d | `00-llm-inference-foundations.tex`:28 | REVIEW | `grattafiori2024llama3` full text has no RMSNorm/pre-normalisation description, so the `metallamamodel2026` cite in the Fig. 2.1 caption is unchanged. Decide on a better source. |
| BG-1e | `05-inference-metrics.tex`:10 (cite), 13 (marker) | REVIEW | Line 10 now cites `agrawal2025evaluating` instead of `vllm2026`. That paper defines TTFT and TPOT (Sec. 2.2) but calls the per-token interval TBT, not ITL, and defines neither loading time nor throughput. `vllm2026` is kept only at the TPOT streaming remark (line ~98). Check the ITL naming and whether the vLLM root URL should be replaced by a version-pinned page. |
| BG-1f | `00a-model-weights.tex`:122 | NOTE | Removed cite `llamacppproject2026` from the "storage savings do not establish speed or quality" sentence. |
| BG-1g | `04-performance-background.tex`:176 | none | Added cite `little1961proof` (Crossref-verified: Operations Research 9(3), 383-387, 1961, DOI 10.1287/opre.9.3.383). |
| BG-1 bib | `bibliography/references.bib` (end of file) | none | New entries `yu2022orca` (no DOI on the USENIX page, so URL only; ISBN taken from the page), `shazeer2019mqa`, `little1961proof`. All `urldate = 2026-11-20`. |
| BG-8 | `bibliography/references.bib` | none | Added `year = {2026}` and `note = {Accessed 11 October 2026}` (from existing `urldate`) to `metallamamodel2026`, `pytorchloading2026`, `linuxnumaperf`, `linuxnumapolicy2026`, `vllmprefix2026`. Changed `vllm2026` author to "vLLM Contributors" (it already had year and note). All six entries had a `urldate`. Year 2026 is the access year (no publication year given on those pages). |
| Open (OQ-3) | `llamacppproject2026` vs `llamacpp2026` | none | Duplicate llama.cpp keys not resolved. Author to choose the canonical one. |
| Build fix | `thesis/thesis.tex`:24 | none | `\info` (and `\improvement`) use the dvipsnames colours `OliveGreen`/`Plum`, but `xcolor` was loaded without `dvipsnames`, so any NOTE marker aborted the build. Fixed by the reviewer: `\usepackage[dvipsnames]{xcolor}`. No other effect on the document. |
| BG-2 | `00b-inference-engines.tex`:22 | TODO | Forward reference to the chapter describing the C engine and the llama.cpp/vLLM baselines (D2) is missing because no such chapter exists; add `\ref` later. Lines 13-20 were reworded: engines are identified by version and configuration; the background vocabulary applies to the C engine and the baselines. |
| BG-2 | `00b-inference-engines.tex`:88 | NOTE | Lists the rules deleted or recast in 2.4 and whether the appendix covers each (only the "Software" row covers engine identification). |
| BG-2 | `00c-autoregressive-kv.tex`:129 | NOTE | "Capacity models must state..." recast as description; not covered by the checklist. |
| BG-2 | `01-cpu-memory-systems.tex`:124 | NOTE | "Observed page placement ... must support such a claim" recast; covered by the "Memory" and "I/O" rows. Also records the BG-4e deletion. |
| BG-2 | `05-inference-metrics.tex`:125 | NOTE | Lists the six reporting rules removed or recast, with checklist coverage (most are not covered); also the BG-4a and BG-4f deletions. |
| BG-2 | `00a`, `00c`, `04`, `05`, `01` (various) | none | Normative "need not/must/should" sentences rephrased as description (`00a`:79-80 loading-timer sentence, `00c`:41, 53, 79, 94, 119, 123-124, `01`:23-30, 108-110, `04`:148, `05`:11, 22-28, table row "Model loading time", 108-118). Metric: grep count 19 before, 6 after (target at most 9). Remaining hits are descriptive and kept: `00a`:76, 85; `00c`:19, 31, 111; `04`:60. |
| BG-4a | `00b-inference-engines.tex`:~62-66; `05-inference-metrics.tex`:~22-28 | none | Deleted the accuracy sentence in 00b ("Numerical accuracy ... must be evaluated...") and the clause "representation changes also require evaluating numerical quality" in 05. The 00a caveat (`00a`:118-120) is kept. |
| BG-4b | `01-cpu-memory-systems.tex`:23-30 | none | Chose option 1 (condense 01-cpu, back-reference to 00c). Added `\label{sec:kv-logical-physical}` to the subsection "Logical history and physical storage" (`00c`:69) and cited it from 01-cpu:26. The bold "Physical residency" definition now appears only in 00c; 01-cpu keeps the RSS shared-page caveat. Check the wording. |
| BG-4c | `00-llm-inference-foundations.tex`:21-24 | none | Panel-reading instructions reduced to one sentence; the KV-cache-is-stored-state point is kept. |
| BG-4e | `01-cpu-memory-systems.tex` (end, after the NUMA/migration paragraph) | none (covered by the NOTE above) | Deleted the paragraph "A cluster connects independently booted nodes...". |
| BG-4f | `05-inference-metrics.tex`:~99-100 | none | TPOT reciprocal reduced to one sentence; also dropped the milliseconds form and the "completed requests/s" remark. |
| BG-3 | `04-performance-background.tex`:1-2, 119-120 | NOTE at :122 | §2.6 split in one file into `\section{Memory requirements}` (`sec:memory-requirements`) and `\section{Performance models}` (`sec:performance-background`); the metrics section is now 2.8. Subsections of 2.7: 2.7.1 Roofline (label `sec:roofline`), 2.7.2 Reuse and access traffic, 2.7.3 Bandwidth requires concurrency (`sec:littles-law`). Text moved, not rewritten. Check the NOTE's old/new order and the choices below. |
| BG-3 | `04-performance-background.tex`:1-40 | none | The lone subsection heading "Weight, KV and workspace capacity" was dropped, since a section titled Memory requirements with one subsection of a different name is redundant. Its text is unchanged. |
| BG-3 | `04-performance-background.tex`:~124-147 | none | Old §2.6.3 (compute throughput and practical ceilings) became the unheaded opening of §2.7, merged into the Roofline introduction; its subsection heading was removed. |
| BG-3 | `04-performance-background.tex`:~290 | none | One transition edit in the reuse subsection: "the illustrative ratio 2m/s_W" became "an illustrative arithmetic intensity (Eq. 2.7) of 2m/s_W", so the term is used after its definition. Equations and numbers are unchanged. |
| BG-3 | `03b-platform-llm.tex`:34, 37 | none | Reviewer fix: the dense-product caveat at :34 pointed to `sec:memory-requirements`, but that material is now in §2.7.2. Added `\label{sec:reuse-traffic}` to the reuse subsection and pointed the :34 ref and the BG-6 TODO at it. These are the only Ch. 3 edits besides markers. |
| BG-3 | `04-performance-background.tex`:119-147 (leftover) | none | The paragraph "Prefill's weight reuse and low-batch decode's smaller reuse motivate separate phase analysis" stays at the end of the Roofline subsection, now just before the reuse subsection that explains the reuse. |
| BG-4d | `04-performance-background.tex` (Roofline TikZ figure) | none | Removed the "Left of the ridge" / "Right of the ridge" cards and the then-unused `card/.style`. The caption never mentioned them and is still accurate. The paragraph with the worked example is kept. |
| BG-6 | `00-llm-inference-foundations.tex`:75 | NOTE | Attention mask renamed C to \(\mathcal{M}\) in Eq. 2.1 and its caption (the only other uses of C are Little's law). KV state and KV cache are defined at their first use (lines 22-26, earlier than the plan's lines 63-64, because the figure paragraph already used "KV cache"); "position" is defined at its first technical use (line 17). Line 63-64 sentence now says "retained as KV state". |
| BG-6 | `00c-autoregressive-kv.tex`:42 | none | "KV cache" in the 2.3.2 definition changed from bold to plain and given "(the KV state)", so the term is defined once. No other clear misuses of state vs cache were found in the Ch. 2 files. |
| BG-6 | `03b-platform-llm.tex`:36 | ~~TODO~~ resolved | Asked the author to align the symbols (b, w there; m, s_W in Ch. 2). **Resolved by the 20 Nov 2026 cleanup** (author-approved "Remove duplicated derivations"): §3.5.1 now quotes the §2.7.2 estimate 2m/s_W instead of re-deriving it, and the TODO is removed. See `cleanup-log.md`. |
| BG-5 | `05-inference-metrics.tex`:75-79 | none | Added the "Decode throughput" row after Prefill throughput; the row stripes alternate (Output is now a plain row). Meaning text is the plan's wording. Table 2.2 fits on one page (p. 23). |
| BG-5 | `05-inference-metrics.tex`:25 | none | "p95" is now "the 95th percentile (p95)" at first use. Every metric in the §2.8 text is in the table and the reverse. |
| BG-7 | 7 section files + 5 figure files | none | Mechanical -ise spelling pass; 44 words changed. |
| Review | `00c-autoregressive-kv.tex`:57-63 | none | Reviewer: rewrapped the MQA/GQA paragraph after the citation edits. Text unchanged. |
| Review | `04-performance-background.tex` Roofline and Little's-law paragraphs | none | Reviewer: recast two remaining imperatives ("Compare kernels with ceilings…", "Use loaded latency…") as descriptions, per BG-2's no-imperative criterion. |
| Review | `00-introduction.tex` C1 | none | Reviewer: after the BG-3 split, contribution C1 references both `sec:memory-requirements` and `sec:performance-background`. |
| BG-7 note | `00-llm`, `00a`, `04` | none | Besides the plan's word list, the spelling pass also changed "optimizer" → "optimiser" and "tokenizer" → "tokeniser". Revert them if you prefer the software-term spelling. Ch. 3 (`03b`: "utilization") and the unincluded methodology file still use -ize; they are out of scope here. |
| Not done | Optional refinements | none | The three optional refinements (Llama 3 8B KV example, Q4_0 example, HBM-only mode clause) were not implemented. |
