"""Build src/data/engine-results.json, the measured decode rates of the engine.

The rates are the medians of the thesis's main measurements: TinyLlama.c with 8-bit weights,
128 tokens after a prompt of at least 2048.  Where two starts ran the same workload, the value
is the median of both, as in the thesis.  What was not run stays out, and the site marks it.

    python3 site/scripts/build_engine_results.py            # write the file
    python3 site/scripts/build_engine_results.py --check    # fail if it is out of date

It also collects the runners of the race: for every engine and memory shown there, the time to first
token of a prompt of 2048 and the decode rate over 128 tokens after a prompt of 128, the two workloads
of the tables of Chapter 6.  Cache mode comes from data/thesis/ch6/cache-mode-cells.csv.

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
CACHE = SITE.parent / "data" / "thesis" / "ch6" / "cache-mode-cells.csv"
OUT = SITE / "src" / "data" / "engine-results.json"
ENGINE_REV, HARNESS_REV = "4339eb0", "22d3aef"
# The same campaign with one setting changed at a time: here, one rank per socket under SNC4.
SETTINGS = SITE.parent / "data" / "thesis" / "campaign" / "settings-cells.csv"
SETTINGS_REV = "2284e35"

ABOUT = ("Measured decode rates of the engine, written by scripts/build_engine_results.py. A cell that is missing here "
         "is shown as a placeholder. Keys come from cellOf() in src/engine/speed.ts.")


def use_of(row):
    """The site's name for a placement.  The plan over both tiers splits the packed copies when they outgrow HBM,
    as the 70B model does on one socket; on two, all of it fits and nothing is read from DDR5."""
    if row["tier"] != "hybrid":
        return row["tier"]
    return "rows-auto" if row["sockets"] == "1" else "layers"


# Runner of the race: engine, model, sockets, node and tier of its rows; None for Cache mode, which has its own file.
RUNNERS = {
    "8b-1s-hbm": ("TinyLlama.c", "8B", "1", "quadrant", "hbm"),
    "8b-1s-cache": ("TinyLlama.c", "8B", "1", None, None),
    "8b-1s-ddr": ("TinyLlama.c", "8B", "1", "quadrant", "ddr"),
    "8b-1s-snc4": ("TinyLlama.c", "8B", "1", "snc4", "hbm"),
    "8b-2s-hbm": ("TinyLlama.c", "8B", "2", "quadrant", "hbm"),
    "8b-2s-snc4": ("TinyLlama.c", "8B", "2", "snc4", "hbm"),
    "70b-1s-both": ("TinyLlama.c", "70B", "1", "quadrant", "hybrid"),
    "70b-1s-cache": ("TinyLlama.c", "70B", "1", None, None),
    "70b-1s-ddr": ("TinyLlama.c", "70B", "1", "quadrant", "ddr"),
    "vllm-8b-1s-hbm": ("vLLM", "8B", "1", "quadrant", "hbm"),
    "llamacpp-8b-1s-hbm": ("llama.cpp", "8B", "1", "quadrant", "hbm"),
    "vllm-8b-2s-hbm": ("vLLM", "8B", "2", "quadrant", "hbm"),
    "llamacpp-8b-2s-hbm": ("llama.cpp", "8B", "2", "quadrant", "hbm"),
}


def rows_of(text):
    return list(csv.DictReader(line for line in text.splitlines() if not line.startswith("#")))


def runners(cells):
    """Seconds to read 2048 tokens and tokens per second while writing 128, for each runner."""
    cache = rows_of(CACHE.read_text())
    out = {}
    for key, (engine, model, sockets, node, tier) in RUNNERS.items():
        if node is None:
            def median(shape, metric):
                [row] = [r for r in cache if (r["model"], r["weights"], r["shape"], r["engine"], r["sockets"], r["metric"])
                         == (model, "q8", shape, "tinyllama", sockets, metric)]
                return float(row["cache_median"]), row["cache_jobs"].split(";")
            (read, a), (write, b) = median("2048x1", "ttft_s"), median("128x128", "decode_tps")
            where = "Cache mode, median of the starts"
        else:
            def median(prompt, output, column):
                found = [r for r in cells if (r["engine"], r["model"], r["weights"], r["sockets"], r["node"], r["tier"],
                         r["in_plan"], r["prompt"], r["output"]) == (engine, model, "q8", sockets, node, tier, "1", prompt, output)]
                if not found:
                    sys.exit(f"{key}: no cell with a prompt of {prompt} and {output} output tokens")
                return statistics.median(float(r[column]) for r in found), [r["job"] for r in found]
            (read, a), (write, b) = median("2048", "1", "ttft"), median("128", "128", "decode")
            where = f"Flat mode, {node} node"
        out[key] = {"readSeconds": round(read, 4), "tokensPerSecond": round(write, 4),
                    "src": f"Thesis, main measurements: {where}; {engine}, benchmark {HARNESS_REV}, "
                           f"job {', '.join(sorted(set(a + b)))}"}
    return out


def main():
    text = CELLS.read_text()
    head = text[: text.index("\n", text.rindex("\n#") + 1)]
    for rev in (ENGINE_REV, HARNESS_REV):
        if rev not in head:
            sys.exit(f"{CELLS}: the header does not name revision {rev}")
    groups = {}
    for row in rows_of(text):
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
    settings = SETTINGS.read_text()
    if SETTINGS_REV not in settings or ENGINE_REV not in settings:
        sys.exit(f"{SETTINGS}: the header does not name revisions {SETTINGS_REV} and {ENGINE_REV}")
    groups = {}
    for row in rows_of(settings):
        if (row["node"], row["setting"], row["rank_unit"], row["weights"]) == ("snc4", "rank unit", "socket", "q8"):
            key = f"{row['model'].lower()}-{row['sockets']}s-snc4-socket-{use_of(row)}-d{row['prompt']}"
            groups.setdefault(key, []).append(row)
    for key, rows in sorted(groups.items()):
        cells[key] = {
            "tokensPerSecond": round(statistics.median(float(r["decode"]) for r in rows), 2),
            "src": f"Thesis, main measurements, settings round: one rank per socket on the SNC4 node, 128 tokens after a prompt of "
                   f"{int(rows[0]['prompt']):,}; TinyLlama.c {ENGINE_REV}, benchmark {SETTINGS_REV}, "
                   f"job {', '.join(sorted(r['job'] for r in rows))}",
        }
    out = json.dumps({"about": ABOUT, "cells": cells, "race": runners(rows_of(text))}, indent=2, ensure_ascii=False) + "\n"
    if "--check" in sys.argv:
        if OUT.read_text() != out:
            sys.exit(f"{OUT} is out of date")
        return
    OUT.write_text(out)
    print(f"{len(cells)} cells and {len(RUNNERS)} runners written to {OUT}")


if __name__ == "__main__":
    main()
