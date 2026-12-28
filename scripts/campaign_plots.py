#!/usr/bin/env python3
"""Draw the plots of the main campaign from data/thesis/campaign/cells.csv.

Usage: python3 scripts/campaign_plots.py [--root DIR]

Writes thesis/figures/campaign/<name>.tex (pgfplots, values inline) and
data/thesis/campaign/<name>.csv (the same values, for check_figure_data.py).  The Cache-mode
figure reads data/thesis/ch6/cache-against-flat.csv and is written to thesis/figures/tiers.
The look is defined in thesis/plot-styles.tex.  Edit this file, not the output.
"""
from __future__ import annotations

import argparse
import csv
import re
import statistics as st
from collections import defaultdict
from pathlib import Path

TL, VL, LL = "TinyLlama.c", "vLLM", "llama.cpp"
NODES = ("quadrant", "snc4")
NODE = {"quadrant": "Quadrant", "snc4": "SNC4"}
TEX = {TL: r"\enginename{}", VL: "vLLM", LL: "llama.cpp"}
WEIGHTS = {"q8": r"Q8\_0", "fp32": "FP32"}
TIER = {"hbm": "HBM", "ddr": "DDR5"}
#: Counted one-socket read rates of Chapter 3 in GB/s (tab:quadrant-snc4-references).
LIMIT = {"quadrant": {"hbm": 553, "ddr": 261}, "snc4": {"hbm": 687, "ddr": 266}}


def prefill_repeats(model: str, weights: str, prompt: int) -> bool:
    """Whether two starts of one configuration agree well enough on TTFT for a comparison."""
    return prompt >= (4096 if (model, weights) == ("1B", "q8") else 1024)


# ---------------------------------------------------------------------- data

def number(text: str):
    try:
        return float(text)
    except ValueError:
        return None


class Campaign:
    def __init__(self, path: Path):
        self.folder = path.parent
        lines = [x for x in path.read_text(encoding="utf-8").splitlines() if not x.startswith("#")]
        self.rows = [r for r in csv.DictReader(lines) if r["in_plan"] == "1"]
        for r in self.rows:
            for k in ("sockets", "prompt", "output"):
                r[k] = int(r[k])
            for k in r:
                if re.match(r"ttft|decode|tbt|hbm|ddr|read|pkg|prefill", k):
                    r[k] = number(r[k])
        self.decode, self.ttft = defaultdict(list), defaultdict(list)
        for r in self.rows:
            key = (r["node"], r["engine"], r["model"], r["weights"], r["tier"], r["sockets"], r["prompt"])
            if r["output"] >= 32:
                self.decode[key + (r["output"],)].append(r["decode"])
            self.ttft[key].append(r["ttft"])

    def cell(self, node, engine, model, weights, tier, sockets, prompt=128, output=128):
        suite = "decode" if prompt == 128 else "prefill-sweep" if output == 1 else "depth"
        want = (node, engine, model, weights, tier, sockets, suite, prompt, output)
        names = "node engine model weights tier sockets suite prompt output".split()
        found = [r for r in self.rows if tuple(r[k] for k in names) == want]
        assert len(found) == 1, (want, len(found))
        return found[0]

    def ratios(self, metric, top: dict, bottom: dict, **common):
        """Ratio of the decode or prefill rates of two configurations, one per workload."""
        table = self.decode if metric == "decode" else self.ttft
        names = "node engine model weights tier sockets".split()
        a, b = {**common, **top}, {**common, **bottom}
        out = {}
        for key, values in table.items():
            if key[:6] != tuple(a[k] for k in names):
                continue
            other = tuple(b[k] for k in names) + key[6:]
            if other not in table or (metric == "prefill" and not prefill_repeats(key[2], key[3], key[6])):
                continue
            x, y = st.median(values), st.median(table[other])
            out[key[6:]] = x / y if metric == "decode" else y / x
        return out


def rnd(x: float, digits: int = 4) -> float:
    return float(f"{x:.{digits}g}")


# ------------------------------------------------------------------- figures

class Figure:
    """Collects TikZ code and, for the CSV, every value that is plotted."""

    def __init__(self, name: str, what: str, source: str = "cells.csv", commit: str = "22d3aef (benchmark harness)"):
        self.name, self.what, self.code, self.data, self.printed = name, what, [], [], []
        self.source, self.commit = f"data/thesis/campaign/{source}", commit
        self.data_file, self.figure_file = f"data/thesis/campaign/{name}.csv", f"thesis/figures/campaign/{name}.tex"

    def add(self, *lines: str):
        self.code += lines

    def plot(self, panel: str, series: str, style: str, points, columns="x y"):
        points = [tuple(p) for p in points]
        self.data += [(panel, series, *p) for p in points]
        body = " ".join("(" + ",".join(f"{v:g}" if isinstance(v, int) else repr(v) for v in p) + ")" for p in points)
        self.add(rf"    \addplot[{style}] coordinates {{{body}}};")

    def spread(self, panel: str, series: str, colour: str, median, low, high, length_pt: float, radius: float = 4.5):
        """The range of repeated runs as a bar with caps, only where it reaches beyond the mark of the median.

        median, low and high are points (x, y) on one horizontal or vertical line; length_pt is the length in pt of one unit of that axis."""
        out = max(abs(p[k] - median[k]) for p in (low, high) for k in (0, 1))
        if out * length_pt > radius:
            self.plot(panel, f"{series} range", f"range bar={colour}, forget plot", [low, high])

    def write(self, root: Path):
        rel = self.data_file
        with open(root / rel, "w", encoding="utf-8") as f:
            f.write(f"# source: {self.source}, drawn by scripts/campaign_plots.py\n"
                    f"# commit: {self.commit}; engine TinyLlama.c 4339eb0\n"
                    "# kind: measured; ratios and shares derived\n"
                    f"# what: {self.what}\n")
            f.writelines(f"# printed as a number, not drawn: {x}\n" for x in self.printed)
            w = csv.writer(f, lineterminator="\n")
            w.writerow(["panel", "series", "x", "y"])
            w.writerows(self.data)
        out = root / self.figure_file
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(
            f"% fig:{self.name} -- {self.what}\n"
            "% Written by scripts/campaign_plots.py; edit the script, not this file.\n"
            f"% src: {self.source} (cells and job numbers), measured\n"
            f"% data: {rel}\n\\begin{{tikzpicture}}\n" + "\n".join(self.code) + "\n\\end{tikzpicture}\n",
            encoding="utf-8")


def key_row(items, at: str) -> list[str]:
    """One centred row of keys below the panels; an item is (TikZ sample, width in cm, text)."""
    cells = " & ".join(rf"{sample}\node[plotkey] at ({width},0) {{{text}}};" for sample, width, text in items)
    return [rf"  \matrix[anchor=north, column sep=11pt, inner sep=0pt, row sep=3pt] at ({at}) {{{cells} \\}};"]


def dot_key(style: str) -> str:
    return rf"\draw plot[{style}, only marks, samples at={{0}}] (0,0);"


#: Key of the bars that Figure.spread draws.
RANGE_KEY = r"\draw[range bar=plotink] (0,0) -- (0.5,0);"


def line_key(colour: str, style: str) -> str:
    return rf"\draw[{colour}, line width=1.2pt] (0,0) -- (0.5,0); \draw plot[{style}, only marks, samples at={{0}}] (0.25,0);"


CONFIGS = [("1B", "q8", 1), ("1B", "q8", 2), ("1B", "fp32", 1), ("1B", "fp32", 2),
           ("8B", "q8", 1), ("8B", "q8", 2), ("8B", "fp32", 1), ("8B", "fp32", 2), ("70B", "q8", 2)]


def config_rows():
    """Row position of every model configuration, and the span of each model."""
    y, rows, spans = 0.0, [], {}
    for i, (model, weights, sockets) in enumerate(CONFIGS):
        if i and CONFIGS[i - 1][0] != model:
            y += 0.45
        y += 1
        rows.append((rnd(y), model, weights, sockets))
        spans.setdefault(model, [y, y])[1] = y
    return rows, spans, y + 0.5


def cards(spans, xmin, xmax, half=0.47):
    return [rf"    \filldraw[plotcard] (axis cs:{xmin},{a - half:.2f}) rectangle (axis cs:{xmax},{b + half:.2f});"
            for a, b in spans.values()]


def config_names(rows, spans, xmin):
    out = [rf"    \node[plotrow, anchor=east] at ([xshift=-5pt]axis cs:{xmin},{y}) {{{WEIGHTS[w]}, {s}S}};"
           for y, _, w, s in rows]
    out += [rf"    \node[plotname, anchor=west] at ([xshift=-60pt]axis cs:{xmin},{(a + b) / 2:.2f}) {{{m}}};"
            for m, (a, b) in spans.items()]
    return out


def hbm_side(model):
    return "hybrid" if model == "70B" else "hbm"


def decode_by_tier(c: Campaign) -> Figure:
    f = Figure("decode-by-tier", "decode rate and TPOT of TinyLlama.c from DDR5 and from HBM, 128 tokens after a prompt of 128")
    rows, spans, ymax = config_rows()
    lo, hi = 4.2, 1700
    ticks = [5, 10, 20, 50, 100, 200]
    for i, node in enumerate(NODES):
        place = "" if not i else "at={(p0.south east)}, xshift=0.6cm, "
        f.add(rf"  \begin{{semilogxaxis}}[memrows, name=p{i}, {place}width=5.2cm, height=5.7cm, xmin={lo}, xmax={hi}, ymin=0.4, ymax={ymax:.2f},",
              rf"    xtick={{{','.join(map(str, ticks))}}}, title={{({'ab'[i]}) {NODE[node]}}}, title style={{yshift=17pt}}, xlabel={{Decode rate (tokens/s)}}]",
              *cards(spans, lo, hi))
        ends = {"ddr": [], "hbm": []}
        for y, model, weights, sockets in rows:
            raw = [c.cell(node, TL, model, weights, t, sockets)["decode"] for t in ("ddr", hbm_side(model))]
            pair = [rnd(v) for v in raw]
            f.plot(NODE[node], f"{model} {weights} {sockets}S", "plotink!25, line width=3.2pt", [(v, y) for v in pair])
            for t, v in zip(("ddr", "hbm"), pair):
                ends[t].append((v, y))
            f.add(rf"    \node[plotvalue, anchor=west] at ([xshift=4pt]axis cs:{pair[1]},{y}) {{{raw[1] / raw[0]:.2f}\texttimes}};")
        f.plot(NODE[node], "DDR5", "only marks, dot=cDDR", ends["ddr"])
        f.plot(NODE[node], "HBM", "only marks, dot=cHBM", ends["hbm"])
        # the same axis read as time per token
        f.add(*[rf"    \node[plotnote, anchor=south, inner sep=1pt] at (axis cs:{t},0.4) {{{1000 / t:g}}};" for t in ticks],
              rf"    \node[plotnote, anchor=south west, inner sep=0pt] at ([yshift=9.5pt]axis cs:{lo},0.4) {{TPOT (ms per token)}};")
        if not i:
            f.add(*config_names(rows, spans, lo))
        f.add(r"  \end{semilogxaxis}")
    f.add(*key_row([(dot_key("dot=cDDR"), 0.18, "all memory in DDR5"), (dot_key("dot=cHBM"), 0.18, "weights read from HBM"),
                    (r"\draw[plotink!25, line width=3.2pt] (0,0) -- (0.5,0);", 0.62, "speed-up from HBM")],
                   "$(p0.south west)!0.5!(p1.south east)+(-0.8,-1.15)$"))
    return f


def tier_effect(c: Campaign) -> Figure:
    f = Figure("tier-effect", "rate from HBM relative to DDR5 for decode and for prefill, TinyLlama.c, one point per workload")
    rows, spans, ymax = config_rows()
    lo, hi = 0.78, 2.72
    for i, node in enumerate(NODES):
        limit = rnd(LIMIT[node]["hbm"] / LIMIT[node]["ddr"], 3)
        place = "" if not i else "at={(p0.south east)}, xshift=0.6cm, "
        f.add(rf"  \begin{{axis}}[memrows, name=p{i}, {place}width=5.2cm, height=6.0cm, xmin={lo}, xmax={hi}, ymin=0.4, ymax={ymax:.2f},",
              rf"    xtick={{1,1.5,2,2.5}}, xticklabels={{1\texttimes,1.5\texttimes,2\texttimes,2.5\texttimes}}, title={{({'ab'[i]}) {NODE[node]}}}, title style={{yshift=8pt}}, xlabel={{Rate from HBM relative to DDR5}}]",
              *cards(spans, lo, hi),
              rf"    \draw[plotref] (axis cs:1,0.4) -- (axis cs:1,{ymax:.2f});",
              rf"    \draw[plotref, cHBM] (axis cs:{limit},0.4) -- (axis cs:{limit},{ymax:.2f});",
              rf"    \node[plotnote, anchor=south, inner sep=1pt] at (axis cs:1,0.4) {{no effect}};",
              rf"    \node[plotnote, anchor=south east, inner sep=1pt, xshift=9pt] at (axis cs:{limit},0.4) {{read limit: {limit:.1f}\texttimes}};")
        for metric, colour, shift in (("prefill", "plotink", 0.19), ("decode", "cHBM", -0.19)):
            cloud, middle = [], []
            for y, model, weights, sockets in rows:
                r = c.ratios(metric, {"tier": hbm_side(model)}, {"tier": "ddr"}, node=node, engine=TL,
                             model=model, weights=weights, sockets=sockets)
                cloud += [(rnd(v), rnd(y + shift)) for v in r.values()]
                middle.append((rnd(st.median(r.values())), rnd(y + shift)))
            f.plot(NODE[node], metric, f"cloud={colour}", cloud)
            f.plot(NODE[node], metric + " median", f"median tick={colour}", middle)
        if not i:
            f.add(*config_names(rows, spans, lo))
        f.add(r"  \end{axis}")
    f.add(*key_row([(dot_key("cloud=cHBM") + r"\draw plot[median tick=cHBM, samples at={0}] (0.3,0);", 0.48, "decode rate"),
                    (dot_key("cloud=plotink") + r"\draw plot[median tick=plotink, samples at={0}] (0.3,0);", 0.48, "prefill rate"),
                    ("", 0, "point: one workload, bar: median")],
                   "$(p0.south west)!0.5!(p1.south east)+(-0.8,-1.15)$"))
    return f


ENGINE_DOT = {TL: "dot=engtl", VL: "square dot=engvllm", LL: "diamond dot=englcpp"}
ENGINE_COLOUR = {TL: "engtl", VL: "engvllm", LL: "englcpp"}


def token_intervals(c: Campaign) -> Figure:
    f = Figure("token-intervals", "time between tokens by engine: 8-bit weights in HBM, 128 tokens after 128, Quadrant; share of long intervals over all shared workloads, both nodes")
    groups = [("8B", 1), ("8B", 2), ("70B", 2)]
    lo, hi = 6, 1000
    f.add(rf"  \begin{{semilogxaxis}}[memrows, name=p0, width=4.9cm, height=5.2cm, xmin={lo}, xmax={hi}, ymin=0.4, ymax=10.5,",
          r"    xtick={10,20,50,100,200,500}, title={(a) Time between tokens}, xlabel={Milliseconds}]")
    y, spans, names = 0.0, {}, []
    for model, sockets in groups:
        start = y + 1
        for engine in (TL, VL, LL):
            y += 1
            names.append((rnd(y), engine, model, sockets))
        spans[f"{model}, {sockets}S"] = (start, y)
        y += 0.45
    f.add(*cards(spans, lo, hi))
    for y, engine, model, sockets in names:
        tier = "hybrid" if (model, engine) == ("70B", TL) else "hbm"
        r = c.cell("quadrant", engine, model, "q8", tier, sockets)
        p10, p50, p90, p99, top = (rnd(r[f"tbt_{k}_ms"], 3) for k in ("p10", "p50", "p90", "p99", "max"))
        col, tag = ENGINE_COLOUR[engine], f"{engine} {model} {sockets}S"
        f.plot("time between tokens", tag + " p90 to largest", f"{col}, line width=0.9pt", [(p90, y), (top, y)])
        f.plot("time between tokens", tag + " p10 to p90", f"{col}!45, line width=7pt, line cap=butt", [(p10, y), (p90, y)])
        f.plot("time between tokens", tag + " median", f"only marks, mark=|, mark size=4.4pt, mark options={{draw={col}, line width=1.8pt}}", [(p50, y)])
        f.plot("time between tokens", tag + " p99", f"only marks, mark=|, mark size=2.6pt, mark options={{draw={col}, line width=1.2pt}}", [(p99, y)])
        f.plot("time between tokens", tag + " largest", f"only marks, open dot={col}", [(top, y)])
        f.add(rf"    \node[plotvalue, anchor=west] at ([xshift=4pt]axis cs:{top},{y}) {{{p50:.3g}}};",
              rf"    \node[plotrow, anchor=east] at ([xshift=-5pt]axis cs:{lo},{y}) {{{TEX[engine]}}};")
    f.add(*[rf"    \node[plotname, anchor=west] at ([xshift=-88pt]axis cs:{lo},{(a + b) / 2:.2f}) {{{n}}};" for n, (a, b) in spans.items()],
          r"  \end{semilogxaxis}")
    tail = defaultdict(list)
    for r in csv.DictReader(x for x in open(c.folder / "token-tail.csv") if not x.startswith("#")):
        share, count = float(r["percent_longer"]), int(r["intervals"])
        if float(r["multiple"]) <= 3 and share * count / 100 >= 4.5:  # at least five intervals
            tail[r["engine"]].append((float(r["multiple"]), float(r["percent_longer"])))
    f.add(r"  \begin{semilogyaxis}[memlines, xmajorgrids, name=p1, at={(p0.south east)}, xshift=1.45cm, width=3.7cm, height=5.2cm, xmin=1, xmax=3, ymin=0.004, ymax=100,",
          r"    xtick={1,1.5,2,2.5,3}, xticklabels={1\texttimes,1.5\texttimes,2\texttimes,2.5\texttimes,3\texttimes}, ytick={0.01,0.1,1,10,100}, yticklabels={0.01\,\%,0.1\,\%,1\,\%,10\,\%,100\,\%},",
          r"    title={(b) Longer intervals}, xlabel={Multiple of the median}]")
    for e in (LL, VL, TL):
        f.plot("share of longer intervals", e, f"{ENGINE_COLOUR[e]}, line width=1.5pt", tail[e])
    f.add(r"  \end{semilogyaxis}")
    f.add(*key_row([(r"\draw[plotink!35, line width=7pt] (0,0) -- (0.5,0); \draw[plotink, line width=1.8pt] (0.25,-0.15) -- (0.25,0.15);", 0.6, "10th--90th percentile, median"),
                    (r"\draw[plotink, line width=0.9pt] (0,0) -- (0.5,0); \draw[plotink, line width=1.2pt] (0.2,-0.09) -- (0.2,0.09); \draw plot[open dot=plotink, only marks, samples at={0}] (0.5,0);", 0.66, "99th, largest"),
                    (r"\draw[engtl, line width=1.5pt] (0,0) -- (0.35,0);", 0.42, r"\enginename{}"), (r"\draw[engvllm, line width=1.5pt] (0,0) -- (0.35,0);", 0.42, "vLLM"),
                    (r"\draw[englcpp, line width=1.5pt] (0,0) -- (0.35,0);", 0.42, "llama.cpp")],
                   "$(p0.south west)!0.5!(p1.south east)+(-1.4,-1.15)$"))
    return f


def achieved_bandwidth(c: Campaign) -> Figure:
    f = Figure("achieved-bandwidth", "read bandwidth per socket in decode and prefill against the read limit of the tier, 8B Q8_0 and FP32, one socket")
    rows = [("decode", "hbm", TL), ("decode", "hbm", VL), ("decode", "hbm", LL), ("decode", "ddr", TL),
            ("prefill", "hbm", TL), ("prefill", "ddr", TL)]
    ys = [1, 2, 3, 4, 5.75, 6.75]
    hi = 700
    for j, weights in enumerate(("q8", "fp32")):
        for i, node in enumerate(NODES):
            k = 2 * j + i
            place = ["", "at={(p0.south east)}, xshift=0.6cm, ", "at={(p0.south west)}, anchor=north west, yshift=-1.15cm, ",
                     "at={(p2.south east)}, xshift=0.6cm, "][k]
            label = "xlabel={Read rate per socket (GB/s)}" if j else "xticklabels=\\empty"
            f.add(rf"  \begin{{axis}}[memrows, name=p{k}, {place}width=4.5cm, height=3.7cm, xmin=0, xmax={hi}, ymin=0.4, ymax=7.35, xtick={{0,200,400,600}},",
                  rf"    title={{({'abcd'[k]}) 8B {WEIGHTS[weights]}, {NODE[node]}}}, {label}, xbar, /pgf/bar shift=0pt, /pgf/bar width=7pt]")
            f.plot(f"{weights} {node}", "read limit", "memtrack, forget plot", [(LIMIT[node][t], y) for (_, t, _), y in zip(rows, ys)])
            for (phase, tier, engine), y in zip(rows, ys):
                if phase == "decode":
                    v = c.cell(node, engine, "8B", weights, tier, 1)[tier + "_gbps"]
                else:
                    v = c.cell(node, engine, "8B", weights, tier, 1, 8192, 1)[f"prefill_{tier}_gbps"]
                v = rnd(v, 3)
                style = "membar strong" if engine == TL else "membar"
                f.plot(f"{weights} {node}", f"{phase} {engine} {tier}", f"{style}={'cHBM' if tier == 'hbm' else 'cDDR'}", [(v, y)])
                f.add(rf"    \node[plotvalue, anchor=west] at ([xshift=2pt]axis cs:{LIMIT[node][tier]},{y}) {{{100 * v / LIMIT[node][tier]:.0f}\,\%}};")
            if not i:
                f.add(*[rf"    \node[plotrow, anchor=east] at ([xshift=-5pt]axis cs:0,{y}) {{{TEX[e]}, {TIER[t]}}};" for (_, t, e), y in zip(rows, ys)],
                      r"    \node[plotname, rotate=90] at ([xshift=-88pt]axis cs:0,2.5) {Decode};",
                      r"    \node[plotname, rotate=90] at ([xshift=-88pt]axis cs:0,6.25) {Prefill};")
            f.add(r"  \end{axis}")
    f.add(*key_row([(r"\draw[membar strong=cHBM] (0,-0.12) rectangle (0.5,0.12);", 0.62, "read from HBM"),
                    (r"\draw[membar strong=cDDR] (0,-0.12) rectangle (0.5,0.12);", 0.62, "read from DDR5"),
                    (r"\draw[memtrack] (0,-0.12) rectangle (0.5,0.12);", 0.62, "up to the read limit of the tier"),
                    ("", 0, r"\%: share of the limit")],
                   "$(p2.south west)!0.5!(p3.south east)+(-1.1,-1.15)$"))
    return f


def topology_effect(c: Campaign) -> Figure:
    f = Figure("topology-effect", "effect of the second socket and of SNC4 on the decode and the prefill rate, one point per workload and model")
    lo, hi = 0.27, 2.75
    ticks = "xtick={0.3,0.5,1,2}, xticklabels={0.3\\texttimes,0.5\\texttimes,1\\texttimes,2\\texttimes}"

    def collect(metric, top, bottom, engine, tiers, **fixed):
        out = []
        for model in ("1B", "8B", "70B"):
            for weights in ("q8", "fp32"):
                for tier in tiers:
                    names = [dict(fixed, sockets=s) for s in (1, 2)] if "sockets" not in top else [dict(fixed)]
                    for common in names:
                        # a row "HBM" holds the models whose decode reads HBM only, on both sides of the ratio
                        if tier == "hybrid":
                            continue
                        out += c.ratios(metric, top, bottom, engine=engine, model=model, weights=weights, tier=tier, **common).values()
        return out

    def row(panel, y, name, metric, values, engine):
        f.plot(panel, f"{name} {metric}", f"cloud={ENGINE_COLOUR[engine]}", [(rnd(v), y) for v in values])
        f.plot(panel, f"{name} {metric} median", f"median tick={ENGINE_COLOUR[engine]}", [(rnd(st.median(values)), y)])

    # (a) second socket
    f.add(rf"  \begin{{semilogxaxis}}[memrows, name=p0, width=3.45cm, height=5.8cm, xmin={lo}, xmax={hi}, ymin=0.4, ymax=12.4, {ticks},",
          r"    title={(a) Second socket}, xlabel={Rate relative to one socket}]")
    layout = [("Decode", "decode", 0), ("Prefill", "prefill", 6.0)]
    f.add(*cards({k: (1 + o, 5.45 + o) if k == "Decode" else (1 + o + .45, 5.9 + o) for k, _, o in layout}, lo, hi))
    f.add(r"    \draw[plotref] (axis cs:1,0.4) -- (axis cs:1,12.4); \draw[plotref] (axis cs:2,0.4) -- (axis cs:2,12.4);",
          r"    \node[plotnote, anchor=south, inner sep=1pt] at (axis cs:1,0.4) {\strut no gain}; \node[plotnote, anchor=south, inner sep=1pt] at (axis cs:2,0.4) {\strut double};")
    for title, metric, off in layout:
        y = off + (0.45 if off else 0)
        for engine in (TL, VL, LL):
            for node in NODES:
                y += 1 if node == "quadrant" else 0.72
                vals = collect(metric, {"sockets": 2}, {"sockets": 1}, engine, ("hbm", "ddr"), node=node)
                row("second socket", rnd(y), f"{engine} {node}", metric, vals, engine)
                f.add(rf"    \node[plotrow, anchor=east, text=plotink!70] at ([xshift=-5pt]axis cs:{lo},{y:.2f}) {{{'Quadrant' if node == 'quadrant' else 'SNC4'}}};")
            f.add(rf"    \node[plotrow, anchor=west] at ([xshift=-91pt]axis cs:{lo},{y - 0.36:.2f}) {{{TEX[engine]}}};")
        f.add(rf"    \node[plotname, rotate=90] at ([xshift=-98pt]axis cs:{lo},{(off + (0.45 if off else 0)) + 3.1:.2f}) {{{title}}};")
    f.add(r"  \end{semilogxaxis}")
    # (b) SNC4 against Quadrant
    f.add(rf"  \begin{{semilogxaxis}}[memrows, name=p1, at={{(p0.south east)}}, xshift=2.95cm, width=3.2cm, height=5.8cm, xmin=0.42, xmax=1.75, ymin=0.4, ymax=12.4,",
          r"    xtick={0.5,0.75,1,1.5}, xticklabels={0.5\texttimes,0.75\texttimes,1\texttimes,1.5\texttimes},",
          r"    title={(b) SNC4}, xlabel={Rate relative to Quadrant}]")
    rows = [("decode", TL, ("hbm",), "HBM"), ("decode", TL, ("ddr",), "DDR5"), ("decode", VL, ("hbm",), "HBM"), ("decode", LL, ("hbm",), "HBM"),
            ("prefill", TL, ("hbm",), "HBM"), ("prefill", TL, ("ddr",), "DDR5"), ("prefill", VL, ("hbm",), "HBM"), ("prefill", LL, ("hbm",), "HBM")]
    pos = [1.1, 2.45, 3.8, 5.15, 7.5, 8.85, 10.2, 11.55]
    f.add(*cards({"d": (1, 5.45), "p": (7.45, 11.9)}, 0.42, 1.75))
    hbm = rnd(LIMIT["snc4"]["hbm"] / LIMIT["quadrant"]["hbm"], 3)
    f.add(r"    \draw[plotref] (axis cs:1,0.4) -- (axis cs:1,12.4);", rf"    \draw[plotref, cHBM] (axis cs:{hbm},0.4) -- (axis cs:{hbm},5.9);",
          rf"    \node[plotnote, anchor=south west, inner sep=1pt, xshift=-9pt] at (axis cs:{hbm},0.4) {{\strut HBM read limit}};")
    for (metric, engine, tiers, label), y in zip(rows, pos):
        vals = collect(metric, {"node": "snc4"}, {"node": "quadrant"}, engine, tiers)
        row("SNC4", y, f"{engine} {label}", metric, vals, engine)
        f.add(rf"    \node[plotrow, anchor=east] at ([xshift=-5pt]axis cs:0.42,{y}) {{{TEX[engine]}, {label}}};")
    f.add(r"  \end{semilogxaxis}")
    f.add(*key_row([(dot_key("cloud=engtl") + r"\draw plot[median tick=engtl, samples at={0}] (0.3,0);", 0.48, r"\enginename{}"),
                    (dot_key("cloud=engvllm") + r"\draw plot[median tick=engvllm, samples at={0}] (0.3,0);", 0.48, "vLLM"),
                    (dot_key("cloud=englcpp") + r"\draw plot[median tick=englcpp, samples at={0}] (0.3,0);", 0.48, "llama.cpp"),
                    ("", 0, "point: one workload of one model, bar: median")],
                   "$(p0.south west)!0.5!(p1.south east)+(-1.4,-1.15)$"))
    return f


def one_socket_70b(c: Campaign) -> Figure:
    f = Figure("snc4-concurrent-tiers", "70B Q8_0 on one socket: decode rate by placement and the read bandwidth it takes from each tier")
    rows = [(TL, "ddr", "DDR5 only"), (TL, "hybrid", "split of the packed copies"), (VL, "hybrid", "page interleave"), (LL, "hybrid", "page interleave")]
    ys = {n: [o + k for k in range(1, 5)] for n, o in (("quadrant", 0), ("snc4", 4.6))}
    spans = {NODE[n]: (y[0], y[-1]) for n, y in ys.items()}
    common = "height=4.5cm, ymin=0.4, ymax=9.1, /pgf/bar width=8.5pt"
    f.add(rf"  \begin{{axis}}[memrows, name=p0, width=3.3cm, xmin=0, xmax=8.6, {common}, xtick={{0,2,4,6,8}}, title={{(a) Decode rate}}, xlabel={{Tokens/s}}, xbar, /pgf/bar shift=0pt]")
    f.add(*cards(spans, 0, 8.6))
    for n in NODES:
        for (e, t, l), y in zip(rows, ys[n]):
            v = rnd(c.cell(n, e, "70B", "q8", t, 1)["decode"], 3)
            f.plot("decode rate", f"{n} {e} {l}", ("membar strong=" if e == TL and t == "hybrid" else "membar=") + ENGINE_COLOUR[e], [(v, y)])
            f.add(rf"    \node[plotvalue, anchor=west] at ([xshift=1pt]axis cs:{v},{y}) {{{v:.2f}}};",
                  rf"    \node[plotrow, anchor=east] at ([xshift=-5pt]axis cs:0,{y}) {{{TEX[e]}, {l}}};")
        f.add(rf"    \node[plotname, rotate=90] at ([xshift=-153pt]axis cs:0,{sum(spans[NODE[n]]) / 2}) {{{NODE[n].split()[0]}}};")
    f.add(r"  \end{axis}")
    f.add(rf"  \begin{{axis}}[memrows, name=p1, at={{(p0.south east)}}, xshift=0.5cm, width=3.75cm, xmin=0, xmax=660, {common}, xtick={{0,200,400,600}}, title={{(b) Where decode reads}}, xlabel={{Read bandwidth (GB/s)}}, xbar, /pgf/bar shift=0pt]")
    f.add(*cards(spans, 0, 660))
    hbm, ddr = [], []
    for n in NODES:
        for (e, t, _), y in zip(rows, ys[n]):
            r = c.cell(n, e, "70B", "q8", t, 1)
            h, d = round(r["hbm_gbps"]), round(r["ddr_gbps"])
            hbm.append((h, y)); ddr.append((d, y))
            f.add(rf"    \node[plotvalue, anchor=west] at ([xshift=1pt]axis cs:{h + d},{y}) {{{h + d}}};")
    # the DDR5 part is what the full bar shows beyond the HBM bar drawn over it
    f.plot("read bandwidth", "HBM and DDR5", "membar=cDDR", [(h + d, y) for (h, y), (d, _) in zip(hbm, ddr)])
    f.plot("read bandwidth", "HBM", "membar=cHBM", [p for p in hbm if p[0]])
    f.add(r"  \end{axis}")
    f.add(*key_row([(r"\draw[membar=cHBM] (0,-0.12) rectangle (0.5,0.12);", 0.62, "read from HBM"),
                    (r"\draw[membar=cDDR] (0,-0.12) rectangle (0.5,0.12);", 0.62, "read from DDR5"), ("", 0, "number: sum of both tiers")], "$(p1.south)+(-2.3,-1.15)$"))
    return f


def ttft_phases(c: Campaign) -> Figure:
    f = Figure("ttft-phases", "TTFT and prefill rate against prompt length, 8B Q8_0 in HBM, Quadrant, by engine and socket count")
    xs = (128, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536)
    series = [(e, s) for e in (LL, VL, TL) for s in (1, 2)]
    value = {(e, s): [(x, st.median(v)) for x in xs if (v := c.ttft.get(("quadrant", e, "8B", "q8", "hbm", s, x)))] for e, s in series}
    ticks = "log basis x=2, xtick={128,1024,8192,65536}, xticklabels={128,1024,8192,65536}, xlabel={Prompt length (tokens)}, xmin=100, xmax=82000"
    panels = [("p0", "loglogaxis", "", "(a) Time to first token", "ylabel={Seconds}, ymin=0.03, ymax=300, ytick={0.1,1,10,100}, yticklabels={0.1,1,10,100}", lambda x, t: rnd(t)),
              ("p1", "semilogxaxis", "at={(p0.south east)}, xshift=1.75cm, ", "(b) Prefill rate", "ylabel={Prompt tokens/s}, ymin=0, ymax=6500, ytick={0,2000,4000,6000}", lambda x, t: rnd(x / t))]
    for name, env, place, title, opts, fn in panels:
        f.add(rf"  \begin{{{env}}}[memlines, name={name}, {place}width=4.45cm, height=4.6cm, {ticks}, {opts}, title={{{title}}}]",
              r"    \fill[plotink!5] (rel axis cs:0,0) rectangle ({axis cs:1024,1}|-{rel axis cs:0,1});",
              (r"    \node[plotnote, anchor=north west] at (rel axis cs:0.01,0.99) {starts\\differ too\\much to\\compare};" if name == "p0" else ""))
        for e, s in series:
            pts = [(x, fn(x, t)) for x, t in value[e, s]]
            mark = ENGINE_DOT[e] if s == 2 else {TL: "open dot=engtl", VL: "open square dot=engvllm", LL: "open dot=englcpp"}[e]
            f.plot(title[4:], f"{e} {s}S", f"{ENGINE_COLOUR[e]}, line width=1.2pt, {mark}", pts)
        if name == "p1":
            end = {k: (v[-1][0], fn(*v[-1])) for k, v in value.items()}
            for (e, s), dy, txt in (((VL, 2), 7, "vLLM"), ((TL, 2), 9, r"\enginename{}"), ((LL, 2), -8, "llama.cpp")):
                at = {VL: (8192, end[VL, 2][1]), TL: end[TL, 2], LL: end[LL, 2]}[e]
                f.add(rf"    \node[plotvalue, anchor=west, font=\scriptsize\sffamily\bfseries, text={ENGINE_COLOUR[e]}!80!black, xshift=4pt] at (axis cs:{at[0]},{at[1]}) {{{txt}}};")
        f.add(rf"  \end{{{env}}}")
    f.add(*key_row([(line_key("engtl", "dot=engtl"), 0.62, r"\enginename{}"), (line_key("engvllm", "square dot=engvllm"), 0.62, "vLLM"),
                    (line_key("englcpp", "diamond dot=englcpp"), 0.62, "llama.cpp"),
                    (dot_key("open dot=plotink"), 0.18, "one socket"), (dot_key("dot=plotink"), 0.18, "two sockets")],
                   "$(p0.south west)!0.5!(p1.south east)+(-0.3,-1.15)$"))
    return f


def decode_context(c: Campaign) -> Figure:
    f = Figure("decode-8b-context", "decode rate and TPOT of TinyLlama.c against the prompt length, 8B Q8_0, 128 output tokens")
    xs = (128, 2048, 8192, 16384, 32768, 65536)
    rates = (10, 20, 50, 100)
    for i, s in enumerate((1, 2)):
        place = "" if not i else "at={(p0.south east)}, xshift=1.55cm, "
        f.add(rf"  \begin{{loglogaxis}}[memlines, name=p{i}, {place}width=4.8cm, height=5.0cm, log basis x=2, xmin=100, xmax=82000, ymin=12, ymax=140,",
              r"    xtick={128,2048,16384,65536}, xticklabels={128,2048,16384,65536}, ytick={20,50,100}, yticklabels={20,50,100}, xlabel={Prompt length (tokens)},",
              rf"    title={{({'ab'[i]}) {'One socket' if s == 1 else 'Two sockets'}}}{', ylabel={Decode rate (tokens/s)}' if not i else ''}]")
        for tier in ("hbm", "ddr"):
            col = "cHBM" if tier == "hbm" else "cDDR"
            for node in NODES:
                pts = [(x, rnd(st.median(c.decode[(node, TL, "8B", "q8", tier, s, x, 128)]))) for x in xs]
                mark = f"dot={col}" if node == "quadrant" else f"open dot={col}"
                dash = "" if node == "quadrant" else ", dash pattern=on 4pt off 2.5pt"
                f.plot(f"{s}S", f"{tier} {node}", f"{col}, line width=1.2pt{dash}, {mark}", pts)
                if node == "quadrant":
                    f.add(rf"    \node[plotvalue, anchor=north west, inner sep=0pt, yshift=-6pt, font=\scriptsize\sffamily\bfseries, text={col}!90!black] at (axis cs:128,{pts[0][1]}) {{{TIER[tier]}}};")
        f.add(*[rf"    \node[plotnote, anchor=west] at (axis cs:82000,{r}) {{{1000 / r:g}}};" for r in (20, 50, 100)])
        if i:
            f.add(r"    \node[plotrow, rotate=90, font=\footnotesize\sffamily] at ([xshift=25pt]rel axis cs:1,0.5) {TPOT (ms per token)};")
        f.add(r"  \end{loglogaxis}")
    f.add(*key_row([(line_key("plotink", "dot=plotink"), 0.62, "Quadrant"),
                    (r"\draw[plotink, line width=1.2pt, dash pattern=on 4pt off 2.5pt] (0,0) -- (0.5,0); \draw plot[open dot=plotink, only marks, samples at={0}] (0.25,0);", 0.62, "SNC4")],
                   "$(p0.south west)!0.5!(p1.south east)+(0,-1.15)$"))
    return f


def settings_round(c: Campaign) -> Figure:
    f = Figure("settings-round", "decode and prefill rate of TinyLlama.c with one setting changed, relative to the setting of the main campaign; medians and ranges of three starts",
               "settings-cells.csv", "2284e35 (benchmark harness, settings round)")
    lines = [x for x in (c.folder / "settings-cells.csv").read_text(encoding="utf-8").splitlines() if not x.startswith("#")]
    starts = defaultdict(list)
    for r in csv.DictReader(lines):
        case = tuple(r[k] for k in ("node", "model", "weights", "tier", "sockets", "prompt"))
        value = {"cores": r["cores_per_socket"], "prefill batch": r["prefill_batch"]}.get(r["setting"], "")
        starts[case, r["setting"], value].append((float(r["decode"]), 1 / float(r["ttft"])))
    groups = [("Cores", "main: 56", [("cores", n, n) for n in ("52", "48", "40", "28")]),
              ("Batch", "main: 1024", [("prefill batch", n, n) for n in ("256", "512", "2048")]),
              ("Rank per", "main: domain", [("rank unit", "", "socket")]),
              ("Prefill", "main: FP32", [("BF16 prefill", "", "BF16")])]
    y, rows, spans = 0.0, [], []
    for name, main, changes in groups:
        first = y + 1
        for setting, value, label in changes:
            y += 1
            rows.append((rnd(y), setting, value, label))
        spans.append((name, main, first, y))
        y += 0.55
    ymax, lo, hi = rnd(y), 0.55, 1.1
    ticks = [0.6, 0.7, 0.8, 0.9, 1]
    colour = lambda tier, sockets: {"ddr": "cDDR", "hbm": "cHBM"}.get(tier, "cHBM" if sockets == "2" else "plotink")
    for i, title in enumerate(("Decode rate", "Prefill rate")):
        place = "" if not i else "at={(p0.south east)}, xshift=0.6cm, "
        f.add(rf"  \begin{{axis}}[memrows, name=p{i}, {place}width=4.75cm, height=6.0cm, xmin={lo}, xmax={hi}, ymin=0.4, ymax={ymax},",
              rf"    xtick={{{','.join(map(str, ticks))}}}, xticklabels={{{','.join(f'{v:g}' + chr(92) + 'texttimes' for v in ticks)}}}, title={{({'ab'[i]}) {title}}}, xlabel={{Relative to the main setting}}]",
              *cards({n: (a, b) for n, _, a, b in spans}, lo, hi),
              rf"    \draw[plotref] (axis cs:1,0.4) -- (axis cs:1,{ymax});")
        dots = defaultdict(list)
        for y, setting, value, label in rows:
            beyond = []
            for (case, s, v), got in sorted(starts.items()):
                if (s, v) != (setting, value):
                    continue
                node, _, _, tier, sockets, _ = case
                base = st.median(x[i] for x in starts[case, "main", ""])
                rates = sorted(x[i] / base for x in got)
                if rates[0] > hi:
                    beyond.append(st.median(rates))
                    f.printed.append(f"{title}, {label} {' '.join(case)}: {rnd(beyond[-1])}")
                    continue
                at, col = rnd(y + (0.18 if node == "snc4" else -0.18)), colour(tier, sockets)
                f.spread(title, f"{label} {' '.join(case)}", f"{col}!55", (st.median(rates), at), (rnd(rates[0]), at), (rnd(rates[-1]), at), 135.2 / (hi - lo))
                dots[node, col].append((rnd(st.median(rates)), at))
            if beyond:
                f.add(rf"    \draw[plotink!75, line width=0.8pt, -{{Stealth[length=4pt]}}] (axis cs:1.02,{y}) -- (axis cs:{hi - 0.012},{y});",
                      rf"    \node[plotvalue, anchor=east] at (axis cs:0.99,{y}) {{{min(beyond):.1f}\texttimes{{}} to {max(beyond):.1f}\texttimes}};")
        for (node, col), points in sorted(dots.items()):
            f.plot(title, f"{NODE[node]} {col}", f"only marks, {'dot' if node == 'quadrant' else 'open dot'}={col}", points)
        if not i:
            f.add(*[rf"    \node[plotrow, anchor=east] at ([xshift=-5pt]axis cs:{lo},{y}) {{{label}}};" for y, _, _, label in rows])
            for name, main, a, b in spans:
                f.add(rf"    \node[plotname, anchor=west] at ([xshift=-90pt, yshift=4.5pt]axis cs:{lo},{(a + b) / 2:.2f}) {{{name}}};",
                      rf"    \node[plotnote, anchor=west, inner sep=0pt] at ([xshift=-90pt, yshift=-5pt]axis cs:{lo},{(a + b) / 2:.2f}) {{{main}}};")
        f.add(r"  \end{axis}")
    f.add(*key_row([(dot_key("dot=cHBM"), 0.18, "decode from HBM"), (dot_key("dot=cDDR"), 0.18, "from DDR5"), (dot_key("dot=plotink"), 0.18, "from both"),
                    (dot_key("dot=plotink!55") + r"\draw plot[open dot=plotink!55, only marks, samples at={0}] (0.55,0);", 0.73, "Quadrant, SNC4"),
                    (RANGE_KEY, 0.62, "range of the starts")],
                   "$(p0.south west)!0.5!(p1.south east)+(-1.0,-1.15)$"))
    return f


def cache_against_flat(c: Campaign) -> Figure:
    f = Figure("cache-against-flat", "decode rate of TinyLlama.c in Cache mode and with the best Flat placement, relative to Flat mode in DDR5 alone, by case")
    f.source, f.figure_file = "data/thesis/ch6/cache-against-flat.csv", "thesis/figures/tiers/cache-against-flat.tex"
    f.data_file = "data/thesis/ch6/plot-cache-against-flat.csv"
    lines = (c.folder.parent / "ch6/cache-against-flat.csv").read_text(encoding="utf-8").splitlines()
    cases = list(csv.DictReader(x for x in lines if not x.startswith("#")))
    lo, hi, y = 0, 2.3, 0.0
    spans, body, dots = {}, [], defaultdict(list)
    gaps, starts = [], []
    for title, inside in (("Weights fit in HBM", True), ("Weights exceed HBM", False)):
        y += 1
        top = y
        body.append(rf"    \node[plotname, anchor=west] at ([xshift=-118pt]axis cs:{lo},{y:.2f}) {{{title}}};")
        for r in cases:
            size, cache, best = float(r["weights_gib"]), float(r["cache"]), float(r["flat_best"])
            if (size <= 64) != inside:
                continue
            y += 1
            at = rnd(y)
            gaps.append([(cache, at), (best, at)])
            starts.append(((cache, at), (float(r["cache_min"]), at), (float(r["cache_max"]), at)))
            dots["Cache mode"].append((cache, at))
            dots["best with HBM" if r["flat_counterpart"] != "DDR5 only" else "best is DDR5"].append((best, at))
            name = r["case"].replace("_", r"\_") + (", 1S" if r["sockets"] == "one" else ", 2S")
            body += [rf"    \node[plotrow, anchor=west] at ([xshift=-118pt]axis cs:{lo},{at}) {{{name}}};",
                     rf"    \node[plotrow, anchor=east, text=plotink!70] at ([xshift=-7pt]axis cs:{lo},{at}) {{{size:.0f}\,GiB}};",
                     rf"    \node[plotvalue, anchor=west] at ([xshift=4pt]axis cs:{best},{at}) {{$-${100 * (1 - cache / best):.0f}\,\%}};"]
        spans[title] = (top, y)
        y += 0.55
    ymax = rnd(y + 0.05)
    f.add(rf"  \begin{{axis}}[memrows, name=p0, width=8.0cm, height=5.6cm, xmin={lo}, xmax={hi}, ymin=0.4, ymax={ymax},",
          r"    xtick={0,0.5,1,1.5,2}, xticklabels={0,0.5\texttimes,1\texttimes,1.5\texttimes,2\texttimes}, xlabel={Decode rate relative to DDR5 alone in Flat mode}]",
          *cards(spans, lo, hi),
          rf"    \draw[cDDR, line width=0.8pt, dash pattern=on 4pt off 2.5pt] (axis cs:1,0.4) -- (axis cs:1,{ymax});",
          r"    \node[plotnote, anchor=south, inner sep=2pt, text=cDDR!90!black] at (axis cs:1,0.4) {DDR5 alone};",
          rf"    \node[plotnote, anchor=south east, inner sep=2pt] at ([xshift=-5pt]axis cs:{lo},0.4) {{weights per socket}};", *body)
    for pair in gaps:
        f.plot("decode", "gap", "plotink!25, line width=3.2pt", pair)
    for case in starts:
        f.spread("decode", "Cache mode", "plotink", *case, 227.6 / (hi - lo))
    f.plot("decode", "best Flat placement, with HBM", "only marks, dot=cHBM", dots["best with HBM"])
    f.plot("decode", "best Flat placement, DDR5 alone", "only marks, dot=cDDR", dots["best is DDR5"])
    f.plot("decode", "Cache mode", "only marks, dot=plotink", dots["Cache mode"])
    f.add(r"  \end{axis}")
    f.add(*key_row([(dot_key("dot=plotink"), 0.18, "Cache mode"), (dot_key("dot=cHBM"), 0.18, "best Flat placement"),
                    (r"\draw[plotink!25, line width=3.2pt] (0,0) -- (0.5,0);", 0.62, r"\%: Cache mode against the best"), (RANGE_KEY, 0.62, "range of the starts")],
                   "$(p0.south)+(-1.6,-1.15)$"))
    return f


FIGURES = (decode_by_tier, tier_effect, token_intervals, achieved_bandwidth, topology_effect, one_socket_70b, ttft_phases, decode_context, settings_round,
           cache_against_flat)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", type=Path, default=Path(__file__).resolve().parent.parent)
    root = ap.parse_args().root
    campaign = Campaign(root / "data/thesis/campaign/cells.csv")
    for draw in FIGURES:
        draw(campaign).write(root)


if __name__ == "__main__":
    main()
