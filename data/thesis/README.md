# Thesis data

This directory holds the data behind the numbers and figures of Chapters 4-8 and behind the plots of Chapter 3 (`ch3/`).

- `ledger/` contains the numbers ledger, one CSV fragment per chapter (see `ledger/README.md`).
- `<chapter>/<name>.csv` holds the data of one figure, for example `ch5/rate.csv`. Each file is the transcription of one results table from the source repository.

A figure CSV starts with a provenance header of lines beginning with `#`, written as `# key: value`:

    # repo: <source repository>
    # path: <file inside it>
    # source: <repository>:<path>
    # commit: <hash>
    # job: <job ids>
    # kind: measured | modelled | derived
    # table: <heading of the table it was transcribed from>

The fields `source`, `commit` and `kind` are required. After the header come one header row and the data rows.

The figure file `thesis/figures/<topic>/<name>.tex` repeats the values inline and names the CSV in a comment, `% data: data/thesis/<chapter>/<name>.csv`. `python3 scripts/check_figure_data.py` compares the two with a tolerance of 1e-9; axis limits, ticks and style parameters are not data.
