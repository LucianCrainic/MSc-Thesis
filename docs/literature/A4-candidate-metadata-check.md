# A4: candidate metadata check

**Date:** 2026-11-28
**Scope:** the 59 entries in `docs/literature/references-candidates.bib` (merged from the four theme `.bib` parts). The `.bib` was not edited.

## Result

- Entries checked against an official machine-readable record: **40** (33 via Crossref, 7 via arXiv).
- Matched on every checked field: **33**.
- Entries with at least one mismatch: **7** (8 field-level mismatches, listed below).
- Unreachable (API request failed): **0**.
- No machine-checkable ID (no DOI and no arXiv ID; not checked): **19**.

Mismatch count by field: title 1, authors 1, year 2, pages 4, container 0, volume 0.

## Method

- Crossref (`https://api.crossref.org/works/<doi>`) and arXiv (`http://export.arxiv.org/api/query?id_list=<id>`), requested with `User-Agent: bibcheck/1.0`.
- Title compared including Crossref subtitle, with case, accents and punctuation ignored. Authors compared by family name, in order. Year compared against Crossref issued or print/online date, or against arXiv v1 published date. Container compared against Crossref container titles. Volume and pages compared only where the registry has a value.
- `sehgal2024micronweighted` has a DataCite-style DOI (`10.48550/arXiv.2412.12491`) that Crossref returns 404 for; it was checked against its arXiv ID instead.
- `dao2024flashattention2` and `xiao2024streamingllm` have no DOI; their arXiv IDs were taken from the `url` field.
- Not checked: given names (only family names compared), and fields absent from the bib (for example, the bib has no `volume` for `doerfler2016roofline`; the registry has no volume either, so `9945` remains unverified, not a mismatch).

## Mismatches

| key | source checked | field | bib value | official value | status |
|---|---|---|---|---|---|
| `dettmers2022llmint8` | Crossref, 10.52202/068431-2198 | title | GPT3.int8(): 8-bit Matrix Multiplication for Transformers at Scale | LLM.int8(): 8-Bit Matrix Multiplication for Transformers at Scale | mismatch |
| `dettmers2022llmint8` | Crossref, 10.52202/068431-2198 | pages | (absent) | 30318-30332 | mismatch |
| `dao2022flashattention` | Crossref, 10.52202/068431-1189 | pages | (absent) | 16344-16359 | mismatch |
| `hooper2024kvquant` | Crossref, 10.52202/079017-0040 | pages | (absent) | 1270-1303 | mismatch |
| `zhang2023h2o` | Crossref, 10.52202/075280-1506 | pages | (absent) | 34661-34710 | mismatch |
| `wang2023memorybandwidth` | Crossref, 10.1007/978-3-031-40843-4_25 | authors (11th author, family name) | Milfeld | Milfield | mismatch |
| `dao2024flashattention2` | arXiv 2307.08691 | year | 2024 | 2023 (v1) | mismatch |
| `xiao2024streamingllm` | arXiv 2309.17453 | year | 2024 | 2023 (v1) | mismatch |

Notes on the rows:
- `dettmers2022llmint8`: the bib title is the earlier "GPT3.int8()" name; the registry title is "LLM.int8()". The theme note already flags this discrepancy.
- `wang2023memorybandwidth`: the registry spells the author "Milfield"; the bib spells "Milfeld", which matches the theme note. Either the registry record or the bib is wrong; check the Springer PDF before changing anything.
- `dao2024flashattention2`, `xiao2024streamingllm`: both are ICLR 2024 papers with arXiv v1 dates in 2023. The bib year is the venue year, so this may be intended. Decide which year convention to use.
- The four "pages (absent)" rows are bib fields that are missing, not wrong values.

## Entries with no machine-checkable ID (not checked)

`agrawal2024sarathi`, `frantar2023gptq`, `gao2024cachedattention`, `jiang2025neo`, `kamahori2025fiddler`, `kim2021autotiering`, `lee2024infinigen`, `lin2024awq`, `liu2024kivi`, `liu2025soaralto`, `mccalpin1995balance`, `mccalpin2007stream`, `sanca2023postmoore`, `tang2024cxlkv`, `xfastertransformer2026`, `xiao2023smoothquant`, `zhao2023intelllama2`, `zheng2024sglang`, `zhong2024distserve`.

## Matched entries (33)

The other 33 checked entries matched on every field the registry provides (title, authors by family name, year, container, volume and pages).
