# Scripts

All scripts use only the Python 3 standard library (3.10 or later), take `--root` (the repository root, by default the parent of `scripts/`), print a short report and exit non-zero on failure. `texscan.py` holds the TeX scanning shared by the three scripts: comment masking, brace and bracket matching, macro-argument extraction, environment lookup and chapter-file discovery. The scripts examine only the files of Chapters 4-8: `thesis/chapters/0[3-7]-*.tex` and `thesis/chapters/sections/ch[4-8]-*.tex`.

`todo_register.py` lists every `\phtodo`, `\phfigure`, `\tbd` (grouped per table and block) and `\interim` (per table) in those files and writes `docs/planning/TODO-REGISTER.md`. Optional metadata on the line above a placeholder (above `\begin{table}` for tables) has the form `% ph: id=F6.1; block=V1,Q8; blocker=<text>; source=<text>`. Generate with `python3 scripts/todo_register.py`; verify that the file on disk is current with `python3 scripts/todo_register.py --check`. The register is never edited by hand.

`check_numbers.py` extracts every numeral from the visible text of the chapter files and fails for any numeral that is missing from the ledger fragment `data/thesis/ledger/chN.csv` for that file, or whose line lacks a `% src:` comment. It writes `docs/planning/NUMBERS-LEDGER.csv`. Run `python3 scripts/check_numbers.py` to check and write, `python3 scripts/check_numbers.py --check` to verify only (no file is written; the generated ledger must also match the one on disk), `--strict` to turn ledger rows that no longer appear in their file into errors, and `--explain` to list the exemptions. Model and product names are exempted through the regular expressions in `scripts/number_allowlist.txt`.

`check_figure_data.py` compares each figure CSV under `data/thesis/` with the inline data of the pgfplots file that names it in a `% data: data/thesis/<chapter>/<name>.csv` comment (inline forms: `table {...}`, `\pgfplotstableread{...}` and `coordinates {...}`). Run `python3 scripts/check_figure_data.py`. It also requires the `source:`, `commit:` and `kind:` provenance fields in the CSV header.

`page_budget.py` prints the pages of each chapter beside the budget of plan v2 and fails when the body (Chapters 1-8) exceeds 78 pages, Chapters 4-8 exceed 48 or the appendices exceed 8. It reads the table-of-contents file of a finished build, which Tectonic keeps only with `--keep-intermediates`: `cd thesis && tectonic --keep-logs --keep-intermediates --reruns 2 --outdir <dir> thesis.tex`, then `python3 scripts/page_budget.py --toc <dir>/thesis.toc`. It takes no `--root`.

`campaign_plots.py` draws the figures of the main campaign: it reads `data/thesis/campaign/cells.csv`, `token-tail.csv` and, for the settings round, `settings-cells.csv` and writes `thesis/figures/campaign/*.tex` with one data file each. It also draws the Cache-mode figure, `thesis/figures/tiers/cache-against-flat.tex`, from `data/thesis/ch6/cache-against-flat.csv`. The look is in `thesis/plot-styles.tex`.

`hybrid_plots.py` draws Figures 7.1, 7.2, 7.3 and 7.5 in the same look: it reads the transcribed tables in `data/thesis/ch6` and `data/thesis/ch7` and writes the figure files with the plotted values in `data/thesis/ch7/plot-<name>.csv`.

`hardware_plots.py` draws the plots of Chapter 3 in the same look: it reads the tables transcribed from hw-bench in `data/thesis/ch3` and writes `thesis/figures/hw-characterisation/*.tex` with the plotted values in `data/thesis/ch3/plot-<name>.csv`. The placement estimate is computed in the script.

Tests: `python3 -m unittest discover -s scripts/tests`.
