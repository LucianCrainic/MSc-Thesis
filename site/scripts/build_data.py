"""Build src/data/measurements.json, the only source of measured numbers on the site.

Point values come from the hw-bench tables at the revisions the thesis cites; the
curves come from the thesis figures themselves.  Every value that the thesis prints
is compared with the printed form, so the site cannot drift from Chapter 3.

    python3 site/scripts/build_data.py            # write the file
    python3 site/scripts/build_data.py --check    # fail if it is out of date

Needs a clone of hw-bench: next to this repository, or at $HW_BENCH.
Standard library only.
"""

import csv
import io
import json
import os
import re
import statistics
import subprocess
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
REPO = SITE.parent
HW_BENCH = Path(os.environ.get("HW_BENCH", REPO.parent / "hw-bench"))
FIGURES = REPO / "thesis" / "figures" / "hw-characterisation"
OUT = SITE / "src" / "data" / "measurements.json"

QUADRANT_REV = "3865c2101dc538908cbb4856eea30674a3958994"
SNC4_REV = "cfb95f76"

values = {}


def table(rev, path):
    text = subprocess.run(
        ["git", "-C", str(HW_BENCH), "show", f"{rev}:data/processed/{path}"],
        check=True, capture_output=True, text=True,
    ).stdout
    return list(csv.DictReader(io.StringIO(text)))


def put(key, value, unit, printed, src):
    """Record a value; `printed` is how the thesis writes it."""
    value = float(value)
    decimals = len(printed.partition(".")[2])
    if f"{value:.{decimals}f}" != printed:
        sys.exit(f"{key}: data give {value:.4f}, the thesis prints {printed} ({src})")
    values[key] = {"value": round(value, 2), "printed": printed, "unit": unit, "src": src}


def index(rows, column):
    out = {}
    for row in rows:
        out.setdefault(row[column], row)
    return out


# ---- Flat node, Quadrant -------------------------------------------------------
PRINCIPAL = "thesis/principal_memory.csv"
RANKING = "bandwidth_search/ranking.csv"
RAW = "measurements.csv"
principal = index(table(QUADRANT_REV, PRINCIPAL), "configuration")
ranking = index(table(QUADRANT_REV, RANKING), "name")
raw = table(QUADRANT_REV, RAW)


def quad_principal(key, tier, column, unit, printed):
    put(key, principal[f"Flat {tier}"][column], unit, printed,
        f"{PRINCIPAL}@{QUADRANT_REV[:7]} [Flat {tier}, {column}]")


def quad_ranking(key, case, printed):
    put(key, ranking[case]["gbs"], "GB/s", printed, f"{RANKING}@{QUADRANT_REV[:7]} [{case}, gbs]")


def quad_raw(key, campaign, note, column, printed, **match):
    rows = [
        float(r[column]) for r in raw
        if r["campaign_id"] == campaign and r["notes"] == note and r["phase"] == "steady"
        and r["accepted"] == "True" and all(r[k] == v for k, v in match.items())
    ]
    if not rows:
        sys.exit(f"{key}: no rows in {campaign} [{note}]")
    put(key, statistics.median(rows), "GB/s", printed,
        f"{RAW}@{QUADRANT_REV[:7]} [{campaign}, {note}, {column}]")


quad_principal("quad.hbm.read56", "HBM", "counted_gbs", "GB/s", "553")
quad_principal("quad.ddr.read56", "DDR", "counted_gbs", "GB/s", "261")
quad_principal("quad.hbm.idle", "HBM", "idle_ns", "ns", "139")
quad_principal("quad.ddr.idle", "DDR", "idle_ns", "ns", "116")
quad_principal("quad.hbm.loaded", "HBM", "loaded_ns", "ns", "209")
quad_principal("quad.ddr.loaded", "DDR", "loaded_ns", "ns", "373")
for tier, printed in (("hbm", "226"), ("ddr", "213")):
    quad_raw(f"quad.{tier}.read14", "flat-ustreams-20261019T205225Z", "u1_read",
             "ctrl_bandwidth_gbs", printed, threads="14", memory_target=tier)
quad_raw("quad.hbm.local", "flat-remotehbm-20261012T215047Z", "remote_repeat_local",
         "bandwidth_gbs", "539", memory_target="hbm", socket="0",
         threads="56", benchmark="stream_read")
quad_raw("quad.hbm.remote", "flat-remotehbm-20261012T215047Z", "remote_repeat",
         "bandwidth_gbs", "46.5", memory_target="hbm", socket="0",
         threads="56", benchmark="stream_read")
quad_ranking("quad.hbm.both", "span_hbm_membind", "1159")
quad_ranking("quad.hbm.interleaved", "span_hbm_interleave", "254")

# ---- SNC4 node -----------------------------------------------------------------
CASES = "two_modes/cases.csv"
cases = index(table(SNC4_REV, CASES), "name")


def snc(key, case, column, unit, printed):
    put(key, cases[case][column], unit, printed, f"{CASES}@{SNC4_REV} [{case}, {column}]")


snc("snc4.hbm.read56", "q3_read_hbm_k14_d4_spread_random", "ctrl_gbs", "GB/s", "687")
snc("snc4.ddr.read56", "q3_read_ddr_k14_d4_spread_random", "ctrl_gbs", "GB/s", "266")
snc("snc4.hbm.read14", "q3_read_hbm_k14_d1_spread_random", "ctrl_gbs", "GB/s", "222")
snc("snc4.ddr.read14", "q1_read_ddr_k14_d1_random", "ctrl_gbs", "GB/s", "67")
snc("snc4.hbm.idle", "q6_latency_local_hbm_n00", "latency_ns", "ns", "127")
snc("snc4.ddr.idle", "q6_latency_local_ddr_n00", "latency_ns", "ns", "104")
snc("snc4.hbm.loaded", "gfill_latency_local_hbm_n55", "latency_ns", "ns", "180")
snc("snc4.ddr.loaded", "gfill_latency_local_ddr_n55", "latency_ns", "ns", "407")
snc("snc4.hbm.remote", "gfill_read_hbm_remote_k14_d4_random", "gbs", "GB/s", "116")
snc("snc4.hbm.both", "gplace_read_hbm_ft112_random", "gbs", "GB/s", "1368")
snc("snc4.hbm.interleaved", "gfill_read_hbm_interleave_k112_thpon_random", "gbs", "GB/s", "226")

# Domain 0's 14 cores reading each HBM node (tab:snc4-locality).
for place, read, printed, idle, idle_printed in (
    ("own", "q3_read_hbm_k14_d1_spread_random", "222", "q6_latency_local_hbm_n00", "127"),
    ("d1", "q4_read_hbm_tile_k14_d1_random", "143", "q6_latency_tile_hbm_n00", "139"),
    ("d2", "gtile_read_hbm_s0d0_tile2_k14_random", "126", "gtile_latency_tile2_hbm_n00", "144"),
    ("d3", "gtile_read_hbm_s0d0_tile3_k14_random", "121", "gtile_latency_tile3_hbm_n00", "155"),
    ("remote", "q4_read_hbm_remote_k14_d1_random", "40", "q6_latency_remote_hbm_n00", "248"),
):
    snc(f"distance.{place}.read", read, "gbs", "GB/s", printed)
    snc(f"distance.{place}.idle", idle, "latency_ns", "ns", idle_printed)


# ---- Curves, as plotted in the thesis ------------------------------------------
def figure_rows(name):
    """Numeric rows of every inline table in a figure, one list per table."""
    text = (FIGURES / name).read_text()
    tables, current = [], []
    for line in text.splitlines():
        if line.lstrip().startswith("%"):
            continue
        cells = [c.split() for c in line.replace("};", "").split("\\\\")]
        rows = [[float(x) for x in c] for c in cells
                if len(c) > 1 and all(re.fullmatch(r"[\d.]+", x) for x in c)]
        if rows:
            current += rows
        elif current:
            tables.append(current)
            current = []
    return tables


def xy(rows):
    return [[row[0], row[1]] for row in rows]


flat = figure_rows("flat-read-scaling.tex")
snc4 = figure_rows("snc4-read-scaling.tex")
cache = figure_rows("cache-working-set.tex")
assert [len(t) for t in flat] == [7, 7], "flat-read-scaling.tex changed shape"
assert [len(t) for t in snc4] == [8, 9, 5, 5, 6, 3, 3, 3], "snc4-read-scaling.tex changed shape"
assert [len(t) for t in cache] == [10], "cache-working-set.tex changed shape"

result = {
    "note": "Generated by site/scripts/build_data.py. Do not edit.",
    "sources": {
        "hw-bench": "https://github.com/struggling-student/hw-bench",
        "quadrant_revision": QUADRANT_REV,
        "snc4_revision": SNC4_REV,
        "figures": "thesis/figures/hw-characterisation",
    },
    "values": values,
    "curves": {
        # [active cores on socket 0, useful read rate in GB/s]
        "quad.hbm": xy(flat[0]),
        "quad.ddr": xy(flat[1]),
        "snc4.hbm.domain": xy(snc4[0]),
        "snc4.ddr.domain": xy(snc4[1]),
        "snc4.hbm.socket": xy(snc4[4]),
        "snc4.ddr.socket": xy(snc4[5]),
    },
    # Cache mode, 56 cores on socket 0
    "cache": [
        {"gib": int(g), "lookups": lookups, "fills": fills, "hit": hit}
        for g, lookups, fills, hit in cache[0]
    ],
}

text = json.dumps(result, indent=1) + "\n"
if "--check" in sys.argv[1:]:
    if not OUT.exists() or OUT.read_text() != text:
        sys.exit("measurements.json is out of date; run site/scripts/build_data.py")
    print("measurements.json is up to date")
else:
    OUT.write_text(text)
    print(f"{len(values)} values, {len(result['curves'])} curves -> {OUT.relative_to(REPO)}")
