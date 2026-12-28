#!/usr/bin/env python3
"""Draw the plots of Chapter 3 (hardware characterisation) in the look of the result chapters.

Usage: python3 scripts/hardware_plots.py [--root DIR]

Reads the tables in data/thesis/ch3, transcribed from hw-bench, and writes
thesis/figures/hw-characterisation/<name>.tex with the plotted values in
data/thesis/ch3/plot-<name>.csv (for check_figure_data.py).  The placement estimate is
computed here from eq:two-tier-rate.  The look and the helpers are those of
campaign_plots.py.  Edit this file, not the output.
"""
from __future__ import annotations

import argparse
import csv
from pathlib import Path

import campaign_plots as cp
from campaign_plots import LIMIT, dot_key, key_row, line_key, rnd
from hybrid_plots import label
from platform_estimates import cache_hit_model

CENTRE = "$(p0.south west)!0.5!(p1.south east)+(0,-1.15)$"
DASH = "dash pattern=on 4pt off 2.5pt"
COLOUR = {"hbm": "cHBM", "ddr": "cDDR"}


class Figure(cp.Figure):
    def __init__(self, name: str, what: str, source: str, commit: str, kind: str = "measured"):
        super().__init__(name, what)
        self.source, self.commit, self.kind = source, commit, kind

    def ranges(self, panel, series, colour, points):
        """A thin vertical line from the lowest to the highest window of every point."""
        for x, lo, hi in points:
            self.plot(panel, f"{series} range", f"{colour}, line width=0.8pt, forget plot", [(x, lo), (x, hi)])

    def write(self, root: Path):
        rel = f"data/thesis/ch3/plot-{self.name}.csv"
        with open(root / rel, "w", encoding="utf-8") as f:
            f.write(f"# source: {self.source}, drawn by scripts/hardware_plots.py\n# commit: {self.commit}\n"
                    f"# kind: {self.kind}\n# what: {self.what}\n")
            w = csv.writer(f, lineterminator="\n")
            w.writerow(["panel", "series", "x", "y"])
            w.writerows(self.data)
        (root / f"thesis/figures/hw-characterisation/{self.name}.tex").write_text(
            f"% fig:{self.name} -- {self.what}\n"
            "% Written by scripts/hardware_plots.py; edit the script, not this file.\n"
            f"% src: {self.source}, {self.kind}\n"
            f"% data: {rel}\n\\begin{{tikzpicture}}\n" + "\n".join(self.code) + "\n\\end{tikzpicture}\n",
            encoding="utf-8")


def table(root: Path, name: str) -> list[dict]:
    lines = (root / f"data/thesis/ch3/{name}.csv").read_text(encoding="utf-8").splitlines()
    return list(csv.DictReader(x for x in lines if not x.startswith("#")))


def note(text: str, at: str, anchor: str = "west", options: str = "") -> str:
    return rf"    \node[plotnote, anchor={anchor}{', ' + options if options else ''}] at ({at}) {{{text}}};"


def scaling(root: Path, node: str, tier: str, layout: str) -> list[tuple]:
    return [(int(r["cores"]), float(r["median"]), float(r["low"]), float(r["high"])) for r in table(root, "read-scaling")
            if (r["node"], r["tier"], r["layout"]) == (node, tier, layout)]


# ------------------------------------------------------------------- figures

def flat_read_scaling(root: Path) -> Figure:
    f = Figure("flat-read-scaling", "useful read rate of socket 0 of the Flat node by core count, with the rate of one core times the cores",
               "data/thesis/ch3/read-scaling.csv", "3865c21 (hw-bench)", "measured; the proportional line derived")
    hbm, ddr = (scaling(root, "quadrant", t, "socket") for t in ("hbm", "ddr"))
    one = hbm[0][1]
    f.add(r"  \begin{axis}[memlines, name=p0, width=11.0cm, height=4.7cm, xmin=0, xmax=57, ymin=0, ymax=640,",
          r"    xtick={1,4,8,14,28,56}, ytick={0,100,200,300,400,500,600}, xlabel={Cores that read}, ylabel={Useful read rate (GB/s)}]")
    f.plot("socket", "one core times the cores", "plotref", [(0, 0), (rnd(600 / one), 600)])
    f.add(note(r"rate of one core \texttimes{} cores", f"axis cs:26,{rnd(26 * one)}", "south east", "xshift=-3pt"))
    for tier, pts, name in (("ddr", ddr, "DDR5"), ("hbm", hbm, "HBM")):
        f.ranges("socket", name, COLOUR[tier], [(x, lo, hi) for x, _, lo, hi in pts])
        f.plot("socket", name, f"{COLOUR[tier]}, line width=1.2pt, dot={COLOUR[tier]}", [p[:2] for p in pts])
    f.add(label(f"HBM: {hbm[-1][1]:.0f}", "cHBM", hbm[-1][:2], "south east", "xshift=-8pt, yshift=3pt"),
          label(f"DDR5: {ddr[-1][1]:.0f}", "cDDR", ddr[-1][:2], "north east", "yshift=-7pt"),
          r"  \end{axis}")
    return f


def cache_working_set(root: Path) -> Figure:
    f = Figure("cache-working-set", "lookup and fill rate and hit fraction of a 56-core read in Cache mode by working set",
               "data/thesis/ch3/cache-working-set.csv", "3865c21 (hw-bench)", "measured; the conflict model modelled")
    rows = table(root, "cache-working-set")
    get = lambda c: [(int(r["gib"]), float(r[c])) for r in rows]
    size = "width=5.3cm, height=4.6cm, xmin=0, xmax=132, xtick={0,32,64,96,128}, xlabel={Working set (GiB)}"
    shade = [r"    \fill[plotink!5] ({axis cs:64,0}|-{rel axis cs:0,0}) rectangle (rel axis cs:1,1);",
             note(r"larger than\\the HBM", "{axis cs:64,0}|-{rel axis cs:0,0.99}", "north west")]
    limit = LIMIT["quadrant"]["ddr"]
    f.add(rf"  \begin{{axis}}[memlines, name=p0, {size}, ymin=0, ymax=600, ytick={{0,150,300,450,600}}, title={{(a) Traffic}}, ylabel={{Counted rate (GB/s)}}]", *shade)
    f.plot("traffic", "DDR5 alone, Flat node", f"cDDR, line width=0.8pt, {DASH}", [(0, limit), (132, limit)])
    f.plot("traffic", "DDR5 fills", "cDDR, line width=1.2pt, dot=cDDR", get("fill"))
    f.plot("traffic", "lookups", "cHBM, line width=1.2pt, dot=cHBM", get("lookup"))
    f.add(label("Lookups", "cHBM", (24, 451.35), "south west", "xshift=5pt, yshift=1pt"),
          label("DDR5 fills", "cDDR", (96, 72.6), "north", "yshift=-6pt"),
          note(f"DDR5 alone: {limit}", f"axis cs:132,{limit}", "south east", "inner sep=2pt, text=cDDR!90!black"),
          r"  \end{axis}")
    f.add(rf"  \begin{{axis}}[memlines, name=p1, at={{(p0.south east)}}, xshift=1.5cm, {size}, ymin=0, ymax=100, ytick={{0,25,50,75,100}}, title={{(b) Hits in the HBM cache}}, ylabel={{Hit fraction (\%)}}]", *shade)
    f.plot("hits", "conflict model", "plotref", [(w, rnd(100 * cache_hit_model(w))) for w in range(0, 129, 8)])
    f.plot("hits", "estimate from the counters", "plotink, line width=1.2pt, dot=plotink", get("hit"))
    f.add(r"  \end{axis}")
    f.add(*key_row([(line_key("plotink", "dot=plotink"), 0.62, "hit fraction, from the counters"),
                    (r"\draw[plotref] (0,0) -- (0.5,0);", 0.62, "conflict model, nothing fitted")], CENTRE))
    return f


def snc4_read_scaling(root: Path) -> Figure:
    f = Figure("snc4-read-scaling", "useful read rate of socket 0 by core count on the SNC4 node and on the Quadrant node",
               "data/thesis/ch3/read-scaling.csv", "3865c21 (Quadrant), cfb95f76 (SNC4) (hw-bench)")
    panels = [("(a) One domain", "domain", (1, 14), "xmin=0, xmax=14.6, ymin=0, ymax=250, xtick={1,4,7,10,14}, ytick={0,50,100,150,200,250}, ylabel={Useful read rate (GB/s)}"),
              ("(b) The whole socket", "socket", (14, 56), "xmin=10, xmax=58, ymin=0, ymax=750, xtick={14,28,42,56}, ytick={0,150,300,450,600,750}")]
    for i, (title, layout, (first, last), opts) in enumerate(panels):
        place = "" if not i else "at={(p0.south east)}, xshift=1.3cm, "
        f.add(rf"  \begin{{axis}}[memlines, name=p{i}, {place}width=5.3cm, height=4.6cm, {opts}, xlabel={{Cores that read}}, title={{{title}}}]")
        for tier in ("ddr", "hbm"):
            col = COLOUR[tier]
            quad = [p for p in scaling(root, "quadrant", tier, "socket") if first <= p[0] <= last]
            snc4 = scaling(root, "snc4", tier, layout)
            f.plot(title, f"{tier} Quadrant", f"{col}, line width=1.2pt, dot={col}", [p[:2] for p in quad])
            f.plot(title, f"{tier} SNC4", f"{col}, line width=1.2pt, {DASH}, open dot={col}", [p[:2] for p in snc4])
            if i:
                q, s = quad[-1], snc4[-1]
                if tier == "hbm":
                    f.add(label(f"{s[1]:.0f}", col, s[:2], "south", "yshift=5pt"), label(f"{q[1]:.0f}", col, q[:2], "north", "yshift=-6pt"),
                          label("HBM", col, (28, quad[1][1]), "north west", "xshift=3pt, yshift=-5pt"))
                else:
                    f.add(label(f"DDR5: {q[1]:.0f} and {s[1]:.0f}", col, q[:2], "north east", "yshift=-6pt, xshift=4pt"))
            elif tier == "ddr":
                f.add(label("DDR5, SNC4:", col, (14, snc4[-1][1]), "south east", "yshift=6pt, xshift=3pt"),
                      note("two of the eight channels", f"axis cs:14,{snc4[-1][1]}", "north east", "yshift=-5pt, xshift=4pt"))
        if not i:
            f.add(label("HBM, and DDR5 in Quadrant", "plotink", (1, 222), "west", "xshift=-3pt"))
        f.add(r"  \end{axis}")
    f.add(*key_row([(line_key("plotink", "dot=plotink"), 0.62, "Quadrant node"),
                    (rf"\draw[plotink, line width=1.2pt, {DASH}] (0,0) -- (0.5,0); \draw plot[open dot=plotink, only marks, samples at={{0}}] (0.25,0);", 0.62, "SNC4 node")], CENTRE))
    return f


UNIT = {"bf16": "TFLOP/s", "int8": "TOP/s"}
XMIN, XMAX, YMIN, YMAX = 0.7, 12000, 0.1, 380
#: One decade is as long on both axes, so that a slope of constant bandwidth stands at 45 degrees.
ROOF_AXIS = (rf"width=5.2cm, height=4.4cm, xmin={XMIN}, xmax={XMAX}, ymin={YMIN}, ymax={YMAX}, "
             r"xtick={1,10,100,1000,10000}, xticklabels={1,10,100,1000,{10\,000}}, ytick={0.1,1,10,100}, yticklabels={0.1,1,10,100}")


def roofline_panel(f: Figure, refs, rows, mode, dtype, i, title, xlabel, series):
    """One Roofline: the slopes, the compute ceilings, the measured points and the labels of m."""
    slope = {r["name"]: float(r["value"]) / 1000 for r in refs if r["mode"] == mode and r["kind"] == "slope"}
    ceil = [(r["name"], float(r["value"])) for r in refs if r["mode"] == mode and r["dtype"] == dtype and r["kind"] == "ceiling"]
    amx, fastest = ceil[0][1], max(slope.values())
    points = {name: [(float(r["intensity"]), float(r["ops_rate"]), int(r["m"])) for r in rows
                     if (r["mode"], r["dtype"], r["memory"]) == (mode, dtype, name)] for name, *_ in series}
    place = "" if not i else "at={(p0.south east)}, xshift=1.5cm, "
    f.add(rf"  \begin{{loglogaxis}}[memlines, name=p{i}, {place}{ROOF_AXIS}, title={{{title}}}, xlabel={{{xlabel}}}, ylabel={{{UNIT[dtype]}}}]")
    for name, value in ceil[1:]:
        f.plot(title, name, "plotink!40, line width=0.7pt", [(rnd(value / fastest), value), (XMAX, value)])
        f.add(note(f"{name.removeprefix('AVX-512 ')}: {value:.1f}", f"axis cs:{XMAX},{value}", "north east", "inner xsep=0pt"))
    best = max(p[1] for pts in points.values() for p in pts)
    f.plot(title, "best projection", "plotink!65, line width=0.8pt, densely dotted", [(rnd(best / fastest), best), (XMAX, best)])
    f.add(note(rf"{best:.1f} ({100 * best / amx:.0f}\,\%)", f"axis cs:{XMAX},{best}", "south east", "inner xsep=0pt"))
    f.plot(title, "AMX", "plotink, line width=1.4pt", [(rnd(amx / fastest), amx), (XMAX, amx)])
    f.add(rf"    \node[plotvalue, anchor=south east, inner xsep=0pt, font=\scriptsize\sffamily\bfseries] at (axis cs:{XMAX},{amx}) {{AMX: {amx:.1f}}};")
    for name, line, mark in series:
        s = slope[name]
        f.plot(title, f"{name} slope", line, [(XMIN, rnd(XMIN * s)), (rnd(amx / s), amx)])
    for name, line, mark in reversed(series):
        f.plot(title, name, f"only marks, {mark}", [p[:2] for p in points[name]])
    marks = {p[2]: p for p in points[series[1][0]]}
    for m in (1, 16, 64) if (mode, dtype) == ("flat", "bf16") else (1, 16):
        f.add(note(f"$m={m}$", f"axis cs:{marks[m][0]},{marks[m][1]}", "north west", "inner sep=0pt, xshift=3.5pt, yshift=-1pt"))
    f.add(r"  \end{loglogaxis}")
    return slope


def projection_rooflines(root: Path) -> Figure:
    f = Figure("projection-rooflines", "oneDNN projections with prepacked weights on the Flat node: Rooflines, and the read rate they draw as a share of the read ceiling",
               "data/thesis/ch3/projections.csv and data/thesis/ch3/roofline-references.csv", "3865c21 (references); the projections were exported after 60050ce9 (hw-bench)",
               "measured; shares and slopes derived")
    refs, rows = table(root, "roofline-references"), table(root, "projections")
    series = [("HBM", "cHBM, line width=1.4pt", "dot=cHBM"), ("DDR", "cDDR, line width=1.4pt", "dot=cDDR")]
    for i, dtype in enumerate(("bf16", "int8")):
        slope = roofline_panel(f, refs, rows, "flat", dtype, i, f"({'ab'[i]}) {dtype.upper()}", "Operations per counted byte", series)
    for i, dtype in enumerate(("bf16", "int8")):
        title = rf"({'cd'[i]}) {dtype.upper()}: bandwidth used"
        f.add(rf"  \begin{{semilogxaxis}}[memlines, name=p{i + 2}, at={{(p{i}.south west)}}, anchor=north west, yshift=-2.05cm, width=5.2cm, height=2.9cm, log basis x=2, xmin=0.8, xmax=5000, ymin=0, ymax=105,",
              r"    xtick={1,16,256,4096}, xticklabels={1,16,256,4096}, ytick={0,50,100}, yticklabels={0,50\,\%,100\,\%}, xlabel={Input rows $m$},",
              rf"    title={{{title}}}{', ylabel={Share of the ceiling}' if not i else ''}]")
        for name, line, mark in series:
            col = mark[4:]
            pts = [(int(r["m"]), rnd(float(r["read_gbs"]) / slope[name] / 10)) for r in rows if (r["mode"], r["dtype"], r["memory"]) == ("flat", dtype, name)]
            f.plot(title, name, f"{col}, line width=1.2pt, {mark}", pts)
            up = name == "DDR"
            f.add(label({"DDR": "DDR5", "HBM": "HBM"}[name], col, pts[5 if up else 0], "south west" if up else "north west", "xshift=3pt, yshift=3pt" if up else "yshift=-6pt"))
        f.add(r"  \end{semilogxaxis}")
    f.add(*key_row([(line_key("cHBM", "dot=cHBM"), 0.62, r"weights in HBM (ceiling 553\,GB/s)"), (line_key("cDDR", "dot=cDDR"), 0.62, r"weights in DDR5 (ceiling 261\,GB/s)")], "$(p2.south west)!0.5!(p3.south east)+(-0.3,-1.15)$"))
    return f


def projection_rooflines_cache(root: Path) -> Figure:
    f = Figure("projection-rooflines-cache", "oneDNN projections in Cache mode with a weight pool that fits in HBM and one that does not",
               "data/thesis/ch3/projections.csv and data/thesis/ch3/roofline-references.csv", "3865c21 (references); the projections were exported after 60050ce9 (hw-bench)",
               "measured; slopes derived")
    refs, rows = table(root, "roofline-references"), table(root, "projections")
    series = [("16 GiB pool", "cHBM, line width=1.4pt", "dot=cHBM"),
              ("96 GiB pool", f"plotink!70, line width=1.4pt, {DASH}", "open dot=plotink")]
    for i, (dtype, layout) in enumerate((("bf16", "plain"), ("int8", "prepacked"))):
        roofline_panel(f, refs, rows, "cache", dtype, i, f"({'ab'[i]}) {dtype.upper()}, {layout} weights", "Operations per lookup byte", series)
    f.add(*key_row([(line_key("cHBM", "dot=cHBM"), 0.62, r"16\,GiB of weights (517\,GB/s)"),
                    (rf"\draw[plotink!70, line width=1.2pt, {DASH}] (0,0) -- (0.5,0); \draw plot[open dot=plotink, only marks, samples at={{0}}] (0.25,0);", 0.62, r"96\,GiB of weights, more than the HBM (175\,GB/s)")], "$(p0.south west)!0.5!(p1.south east)+(-0.3,-1.15)$"))
    return f


def kv_placement_estimate(root: Path) -> Figure:
    f = Figure("kv-placement-estimate", "estimated total decode rate of 16 sequences on one socket against the retained positions, 70B model in Q4_K_M, by placement",
               "eq:two-tier-rate", "none; computed in scripts/hardware_plots.py with 43.126 GB of weights, 327,680 B of KV state per position and the read ceilings of 553 and 261 GB/s", "modelled")
    weights, kv, hbm, ddr = 43.126, 0.32768, LIMIT["quadrant"]["hbm"], LIMIT["quadrant"]["ddr"]
    rate = lambda x, bw, bkv: 16 / (weights / bw + kv * x / bkv)
    room = 64 * 2**30 / 1e9                                  # HBM of one socket in GB
    full, tie, kv_full = (room - weights) / kv, weights / kv, room / kv   # thousands of positions
    top, end = 230, 256
    f.add(rf"  \begin{{semilogyaxis}}[memlines, name=p0, width=9.6cm, height=5.4cm, xmin=0, xmax={end}, ymin=28, ymax={top},",
          r"    xtick={0,32,64,96,128,160,192,224,256}, ytick={50,100,200}, yticklabels={50,100,200},",
          r"    xlabel={Retained positions in total (thousands)}, ylabel={Total decode rate (tokens/s)}]")
    for a, b, shade, text in ((0, full, 0, r"\textbf{everything}\\\textbf{\strut fits in HBM}"), (full, tie, 5, r"\textbf{weights}\\\textbf{\strut in HBM}"),
                              (tie, kv_full, 10, r"\textbf{KV state}\\\textbf{\strut in HBM}"), (kv_full, end, 0, r"\textbf{KV state too}\\\textbf{\strut large for HBM}")):
        if shade:
            f.add(rf"    \fill[plotink!{shade}] ({{axis cs:{a:.3f},50}}|-{{rel axis cs:0,0}}) rectangle ({{axis cs:{b:.3f},50}}|-{{rel axis cs:0,1}});")
        f.add(note(text, f"{{axis cs:{(a + b) / 2:.3f},50}}|-{{rel axis cs:0,1.01}}", "south", "align=center"))
    grid = lambda stop: [*range(0, int(stop) + 1, 8), *([rnd(stop, 6)] if stop % 8 else [])]
    curves = [("neither in HBM", "cDDR", ddr, ddr, end), ("only the KV state in HBM", "cKV", ddr, hbm, kv_full),
              ("only the weights in HBM", "cWeights", hbm, ddr, end), ("both in HBM", "cHBM", hbm, hbm, full)]
    for name, col, bw, bkv, stop in curves:
        pts = [(x, rnd(rate(x, bw, bkv))) for x in grid(stop)]
        f.plot("estimate", name, f"{col}, line width=1.4pt", pts)
        if stop != end:
            f.plot("estimate", f"{name}, HBM full", f"only marks, dot={col}", [pts[-1]])
    f.plot("estimate", "break-even", "only marks, dot=plotink, mark size=3pt", [(rnd(tie, 6), rnd(rate(tie, hbm, ddr)))])
    f.add(*[label(text, col, (rnd(stop, 6), rnd(rate(stop, bw, bkv))), "west", "xshift=6pt")
            for text, (_, col, bw, bkv, stop) in zip(("Neither", "KV state only", "Weights only", "Both in HBM"), curves)],
          note(rf"16 contexts of 8k:\\{rate(tie, hbm, ddr):.0f} tokens/s either way", f"axis cs:{tie:.2f},{rate(tie, hbm, ddr):.2f}", "south west", "yshift=4pt, xshift=1pt"),
          r"  \end{semilogyaxis}")
    return f


def hbm_limit(root: Path) -> Figure:
    f = Figure("hbm-limit", "change of the HBM rate of one socket in six tests, and the counted rate of 56 cores against the uncore clock",
               "data/thesis/ch3/hbm-limit-tests.csv, hbm-limit-clock.csv", "0719257e (hw-bench)", "measured; changes derived; the estimate up to 2.5 GHz modelled")
    tests = table(root, "hbm-limit-tests")
    rows = [("cores", "Fewer cores", "28 to 48 of 56"), ("requests", "More requests per core", "streams, prefetching"),
            ("memory", "Arrays and pages", "1 to 16 GiB, 4 KiB pages"), ("tiers", "Some cores on DDR5", "4 to 14 of 56"),
            ("minimum", "Higher minimum clock", "2.0 instead of 0.8 GHz"), ("writes", "Writes mixed in", "a different workload")]
    left = "[xshift=-108pt]"
    f.add(r"  \begin{axis}[memrows, name=p0, width=4.2cm, height=5.6cm, xmin=-32, xmax=16, ymin=0.4, ymax=6.7, title={(a) What was tried},",
          r"    title style={xshift=-108pt}, xtick={-30,-20,-10,0,10}, xticklabels={$-$30,$-$20,$-$10,0,+10}, xlabel={Change of the rate (\%)}]",
          r"    \fill[plotink!8] (axis cs:-5,0.4) rectangle (axis cs:5,6.7);",
          r"    \draw[plotink!65, line width=0.8pt] (axis cs:0,0.4) -- (axis cs:0,6.7);")
    for y, (key, name, detail) in enumerate(rows, 1):
        col = "engvllm" if key == "writes" else "cHBM"
        f.add(rf"    \node[plotname, anchor=west, font=\scriptsize\sffamily\bfseries] at ({left}axis cs:-32,{y - 0.17}) {{{name}}};",
              rf"    \node[plotnote, anchor=west, inner sep=0pt] at ({left}axis cs:-32,{y + 0.2}) {{{detail}}};")
        vals = sorted(float(r["change"]) for r in tests if r["test"] == key)
        f.plot("tests", f"{name} range", f"{col}!45, line width=3.2pt", [(vals[0], y), (vals[-1], y)])
        f.plot("tests", name, f"only marks, dot={col}", [(v, y) for v in vals])
    f.add(r"  \end{axis}")
    clock = table(root, "hbm-limit-clock")
    get = lambda s: [(float(r["uncore"]), float(r["rate"])) for r in clock if r["series"] == s]
    high, low = (lambda x: 347.4 * x), (lambda x: 267.1 * x + 97.3)          # the two outer forms of the estimate for a read
    f.add(r"  \begin{axis}[memlines, name=p1, at={(p0.south east)}, xshift=1.5cm, width=4.35cm, height=5.6cm, xmin=1.3, xmax=2.56, ymin=400, ymax=1040,",
          r"    xtick={1.5,2,2.5}, ytick={400,600,800,1000}, title={(b) What the rate follows}, xlabel={Uncore clock (GHz)}, ylabel={Counted rate (GB/s)}]",
          rf"    \fill[cHBM!14] (axis cs:1.75,{high(1.75):.0f}) -- (axis cs:2.5,{high(2.5):.0f}) -- (axis cs:2.5,{low(2.5):.0f}) -- (axis cs:1.75,{low(1.75):.0f}) -- cycle;")
    f.plot("clock", "Intel's figure", "plotink, line width=0.9pt", [(1.3, 1000), (2.56, 1000)])
    f.plot("clock", "estimate, launches", f"cHBM, line width=0.8pt, {DASH}", [(1.75, rnd(high(1.75))), (2.5, rnd(high(2.5)))])
    f.plot("clock", "estimate, short intervals", f"cHBM, line width=0.8pt, {DASH}", [(1.75, rnd(low(1.75))), (2.5, rnd(low(2.5)))])
    f.plot("clock", "read, 10 ms intervals", "cHBM!45, line width=2.6pt", get("short"))
    f.plot("clock", "read", "cloud=cHBM", get("read"))
    f.plot("clock", "read, higher minimum clock", "only marks, open dot=cHBM", get("minimum"))
    f.plot("clock", "copy", "only marks, square dot=engvllm", get("copy"))
    f.add(r"    \draw[plotink!65, line width=0.8pt] (axis cs:2.5,400) -- (axis cs:2.5,1000);",
          note("highest clock", "axis cs:2.5,404", "south east"),
          note("Intel: up to 1\\,TB/s", "axis cs:1.3,1000", "north west"),
          note(f"estimate for a read:\\\\{low(2.5):.0f} to {high(2.5):.0f}", "axis cs:2.47,550", "north east", "align=right, text=cHBM!75!black"),
          r"  \end{axis}")
    f.add(*key_row([(dot_key("dot=cHBM"), 0.18, r"\strut read"), (dot_key("open dot=cHBM"), 0.18, r"\strut read, higher minimum clock"),
                    (dot_key("square dot=engvllm"), 0.18, r"\strut copy"), (r"\draw[cHBM!45, line width=2.6pt] (0,0) -- (0.5,0);", 0.62, r"\strut read, 10\,ms intervals")],
                   "$(p0.south west)!0.5!(p1.south east)+(-1.9,-1.15)$"))
    return f


FIGURES = (flat_read_scaling, hbm_limit, cache_working_set, snc4_read_scaling, projection_rooflines, projection_rooflines_cache, kv_placement_estimate)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", type=Path, default=Path(__file__).resolve().parent.parent)
    root = ap.parse_args().root
    for draw in FIGURES:
        draw(root).write(root)


if __name__ == "__main__":
    main()
