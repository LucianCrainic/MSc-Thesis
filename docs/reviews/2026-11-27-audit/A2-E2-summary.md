# A2 E2 change summary (Ch.2 group A)

## (a) Words (LaTeX commands stripped; "before" includes NOTE/REVIEW boxes)
| File / section | Before | After | Map row |
|---|---|---|---|
| 01-theoretical-background (opener) | 61 | 47 (opener ≈40) | Ch.2 opener C→40 |
| 00 §2.1 | 556 | 300 | 2.1 C→260 |
| 00a §2.2 | 692 | 368 | 2.2 C→380 |
| 00c §2.3 (incl. new subsection) | 984 | 725 | 2.3 C→560 (over target by ≈165) |
| 00b §2.4 | 756 | file kept, `\input` removed | D as section |
| Total | ≈3,050 | ≈1,440 | target ≈1,350 |

## (b) Removed passages of substance
- Tokeniser/normalisation prose, embedding/positional detail (2.1): condensed in 2.1.
- §2.2.1 "Parameters and activations": `Y=XW` equation and persistent-vs-input text now in 2.1 (single owner).
- PyTorch loader detail, "pack"/peak loader memory detail, FP32/FP16/BF16 byte-size primer, 2.2 closing signpost: deleted.
- Autoregressive factorisation equation and sampling paragraph (2.3): deleted; label `eq:autoregressive-factorization` was unreferenced.
- Tiling and "score matrix not materialised" sentence, PagedAttention long paragraph, lazy-population sentence: deleted.
- 17-position/100-block toy example and `fig:inference-memory-lifetimes` `\input`: removed (figure file kept).
- 00b: kernels/SIMD/threads text, "32 requests / 8 sequences" example, timers/overhead paragraph: deleted. Concurrency vs execution batch, continuous batching/Orca and precision decoupling absorbed into 2.3 and 2.2; the engine definition is two sentences in 2.3.
- Off-by-one point: stated once (2.3.1); figure caption copy gone with the figure.

## (c) Numbers added or changed
- Q8_0 = 8.5 bpw, Q4_K_M = 4.89 bpw, cited `llamacpp2026` (D7, supervisor-supplied; I did not verify against the README myself).
- No others.

## (d) NOTE / REVIEW / TODO
- NOTE BG-6 (mask renamed C→M, KV state/cache defined at first use): deleted.
- NOTE BG-1f (llamacppproject2026 removed from sentence; OQ-3 canonical key): deleted; resolved by key rule (`llamacpp2026` for the format/bpw, `llamacppproject2026` for the project).
- NOTE BG-2 (2.3, capacity model assumptions; checklist gap): deleted. Gist: appendix checklist lacks attention/sharing assumptions.
- NOTE BG-1b (fixed-overhead citation removed, no source): deleted.
- NOTE BG-2 (00b, rules recast as description; checklist coverage): deleted.
- REVIEW BG-1d: box deleted; citation `metallamamodel2026` kept. FLAG: pre-norm/RMSNorm in `fig:transformer-overview` needs a verified source (Touvron 2023 / Zhang & Sennrich 2019) in a later citation phase.
- TODO BG-2 now `% TODO(BG-2)` in 00c, at the engine sentence.

## (e) Labels
- Kept: `sec:llm-inference-foundations`, `fig:transformer-overview`, `eq:scaled-dot-product-attention`, `sec:model-weights`, `sec:autoregressive-kv`, `sec:kv-logical-physical` (referenced by 01-cpu-memory-systems:26).
- `eq:weights-activations` (referenced by 04-performance-background:270) relocated to the `Y=XW` equation in 2.1 (same name).
- Dropped as unreferenced: `eq:autoregressive-factorization`, `fig:inference-memory-lifetimes` (figure file kept, `\input` removed), `sec:inference-engines` (00b file kept, not input). Only other mention: `research/notes/related-work/05-literature-review.tex` uses `sec:llm-inference-foundations` (still exists).
- The 00b timers/overhead paragraph held no labels. Other labels in 00b: only `sec:inference-engines`.
- Possible break: 04-performance-background text may still say "the final token need not be evaluated" and 05 may repeat it; E3 should point to §2.3 (CE-R13).

## (f) Flags
- 2.3 is ≈725 words vs ≈560 target; 2.1 and 2.2 are on target. Total ≈1,440 vs ≈1,350. Further trims available: prefix-caching paragraph, MQA/GQA sentences.
- "GQA per-token formula": the files contain no per-token formula (it lives in `eq:kv-live-payload`, §2.6, E3). I kept the proportional-to-KV-heads statement only.
- "Q4_K_M ... metadata" claim relies on the supervisor-given README figure.
- Opener wording presupposes nothing; it names payload → traffic → tier.
- Build: tectonic compiles. The only undefined refs are `app:flat-mode-setup`, `app:reproducibility` (E5's area).

## Round 2
Words (commands stripped): §2.1 300 → 313 (eqcaption and wording restored); §2.2 368 → 373; §2.3 725 → 602. Group total ≈1,440 → ≈1,290 incl. wrapper.
- R12-07: 00c now says "need not itself be evaluated if generation stops there"; the chunked-prefill sentence was cut. The repeat in 04 is E3's to point to §2.3.
- R12-08: trimmed prefix caching to one sentence, MQA/GQA sentences, engine and batching text (subsection ≈150 words). The "KV payload per token is proportional to KV heads" sentence is kept.
- R12-10: original "control the transformations and preserve a path" wording restored.
- R12-11: `% TODO(A4-cite)` comment added before the figure.
- R12-12: `\eqcaption` restored for `eq:weights-activations`.
- R12-13: `pytorchloading2026` is now attached only to "PyTorch's checkpoint loading supports both"; the page-fault claim is uncited.
- R12-09 and R12-17: no fix. R12-17 rejected because 00b is not built and deletion is the supervisor's call.
