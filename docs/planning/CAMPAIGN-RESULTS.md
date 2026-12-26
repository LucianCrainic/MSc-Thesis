# Main campaign in the thesis

The decisions on the main campaign are D58 to D63 in `DECISIONS.md`. This file keeps the working notes.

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
