"""Build src/data/engine-results.json, the measured decode rates of the engine.

The rates are the medians of the thesis's main measurements: TinyLlama.c with 8-bit weights,
128 tokens after a prompt of at least 2048.  Where two starts ran the same workload, the value
is the median of both, as in the thesis.  What was not run stays out, and the site marks it.

    python3 site/scripts/build_engine_results.py            # write the file
    python3 site/scripts/build_engine_results.py --check    # fail if it is out of date

Reads data/thesis/campaign/cells.csv, or the file at $CAMPAIGN_CELLS.  Standard library only.
"""

import csv
import json
import os
import statistics
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
CELLS = Path(os.environ.get("CAMPAIGN_CELLS", SITE.parent / "data" / "thesis" / "campaign" / "cells.csv"))
OUT = SITE / "src" / "data" / "engine-results.json"
ENGINE_REV, HARNESS_REV = "4339eb0", "22d3aef"

ABOUT = ("Measured decode rates of the engine, written by scripts/build_engine_results.py. A cell that is missing here "
         "is shown as a placeholder. Keys come from cellOf() in src/engine/speed.ts.")


def use_of(row):
    """The site's name for a placement.  The plan over both tiers splits the packed copies when they outgrow HBM,
    as the 70B model does on one socket; on two, all of it fits and nothing is read from DDR5."""
    if row["tier"] != "hybrid":
        return row["tier"]
    return "rows-auto" if row["sockets"] == "1" else "layers"


def main():
    text = CELLS.read_text()
    head = text[: text.index("\n", text.rindex("\n#") + 1)]
    for rev in (ENGINE_REV, HARNESS_REV):
        if rev not in head:
            sys.exit(f"{CELLS}: the header does not name revision {rev}")
    groups = {}
    for row in csv.DictReader(line for line in text.splitlines() if not line.startswith("#")):
        if (row["engine"], row["weights"], row["in_plan"], row["output"]) != ("TinyLlama.c", "q8", "1", "128"):
            continue
        if row["model"] not in ("8B", "70B") or int(row["prompt"]) < 2048:
            continue
        # One rank per socket on the Quadrant node, one per domain on the SNC4 node.
        cluster = {"quadrant": "quad", "snc4": "snc4-domain"}[row["node"]]
        key = f"{row['model'].lower()}-{row['sockets']}s-{cluster}-{use_of(row)}-d{row['prompt']}"
        groups.setdefault(key, []).append(row)

    cells = {}
    for key, rows in sorted(groups.items()):
        node = {"quadrant": "Quadrant", "snc4": "SNC4"}[rows[0]["node"]]
        jobs = ", ".join(sorted({r["job"] for r in rows}))
        cells[key] = {
            "tokensPerSecond": round(statistics.median(float(r["decode"]) for r in rows), 2),
            "src": f"Thesis, main measurements: 128 tokens after a prompt of {int(rows[0]['prompt']):,}, {node} node; "
                   f"TinyLlama.c {ENGINE_REV}, benchmark {HARNESS_REV}, job {jobs}",
        }
    out = json.dumps({"about": ABOUT, "cells": cells}, indent=2, ensure_ascii=False) + "\n"
    if "--check" in sys.argv:
        if OUT.read_text() != out:
            sys.exit(f"{OUT} is out of date")
        return
    OUT.write_text(out)
    print(f"{len(cells)} cells written to {OUT}")


if __name__ == "__main__":
    main()
