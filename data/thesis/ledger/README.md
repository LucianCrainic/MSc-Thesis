# Numbers ledger

Every numeral in the visible text of a chapter file (prose, captions, table cells) has one row in the ledger fragment of its chapter: `ch4.csv` to `ch9.csv` in this directory. Fragments avoid merge conflicts between chapter branches.

Header: `value,unit,file,source,job,kind,tree,note`

- `value`: the numeral as typed in the `.tex` file after removing `{,}` and thin spaces, for example `1{,}187` is `1187` and `+10.4\,\%` is `10.4`. A range `0.6--2.0` gives two rows.
- `unit`: the unit or quantity, free text.
- `file`: repository-relative path of the `.tex` file in which the value appears.
- `source`: `<repo>:<path>@<commit>`.
- `job`: the job id of the run.
- `kind`: `measured`, `modelled` or `derived`. Context lengths written in prose are `derived`, with the source "experiment design".
- `tree`: the hash of the source tree that produced the value.
- `note`: free text.

In the `.tex` file, every line with a checked numeral carries a comment `% src: <repo>:<path>@<commit>, job <id>, measured|modelled|derived, tree <hash>` on the same line or the next line. For a table, one such comment directly above each row is accepted, or a single `% src (table): ...` comment directly above `\begin{tabular}` (or `\begin{table}`).

Commands (from the repository root): `python3 scripts/check_numbers.py` checks the chapters and writes `docs/planning/NUMBERS-LEDGER.csv`, which has the same rows with the column `file:line` in place of `file`; `python3 scripts/check_numbers.py --check` only verifies; `--explain` lists the exempt constructs.
