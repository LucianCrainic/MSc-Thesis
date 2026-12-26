# Main campaign in the thesis

Branch `docs/campaign-results`, started from `docs/chapters-4-9-skeleton`. The entries below belong in `DECISIONS.md` once the branches are merged; they stand here because that file has open edits on the other branch.

## Decisions

| Topic | Decision |
| --- | --- |
| Metrics (replaces part of D56) | Every metric of Chapter 2 is shown in the results, also TPOT and the prefill rate. A rate and its inverse share one axis; ratios are always ratios of rates. TBT gains the 99th percentile. |
| Data | `data/thesis/campaign/cells.csv` holds every valid start of the main campaign, `token-tail.csv` the tail of the token intervals. Both are written once from the harness results. |
| Plots | `scripts/campaign_plots.py` draws all eight figures and their data files. The look is in `thesis/plot-styles.tex`: the style of the drawings, for plots. The key `hw bench axis` of older plots is unchanged. |
| Colours | Orange and blue mean HBM and DDR5 only. Engines are burgundy and two greys, each with its own marker. |
| Differences | Section 6.1 uses 4 per cent for decode in the analysis and 11 per cent for TTFT, from repeated starts. Awaits the author. |

## Where each metric is shown

| Metric | Shown in |
| --- | --- |
| All of them | `tab:metrics-overview` (6.1) |
| TTFT | `tab:70b-engines`, `tab:quadrant-snc4-decode`, `fig:ttft-phases` |
| Prefill rate | `fig:tier-effect`, `fig:topology-effect`, `fig:ttft-phases` |
| TPOT | `fig:decode-by-tier`, `fig:decode-8b-context` |
| Decode rate | `fig:decode-by-tier`, `fig:tier-effect`, `fig:topology-effect`, `fig:snc4-concurrent-tiers`, `fig:decode-8b-context`, the three tables |
| TBT | `fig:token-intervals` |

## Older plots that can move to the new look

Replace `hw bench axis` by `memlines` or `memrows` in `figures/hybrid/*.tex`, `figures/tiers/*.tex` and `figures/hw-characterisation/*.tex`, and drop the boxed legends.

## Joining this branch with the Cache-mode edits

Six files differ on both sides. Two merge by themselves apart from one line block: in `05-tiers-and-modes.tex` keep one draft-status note, in `07-prefill-context-concurrency.tex` nothing is needed. In `ch6-decode.tex` keep the filled `tab:tier-8b`, the text and the two figures of this branch, and drop the placeholder `fig:cache-against-flat`, which moved to `ch6-cache.tex`. In `data/thesis/ledger/ch6.csv` keep the rows of both sides. `NUMBERS-LEDGER.csv` and `TODO-REGISTER.md` are generated: run the two scripts again.
