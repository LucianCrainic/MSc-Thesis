#!/usr/bin/env python3
"""Draw Figures 7.1, 7.2, 7.3 and 7.5, the plots of the earlier hybrid-memory campaign.

Usage: python3 scripts/hybrid_plots.py [--root DIR]

Reads the transcribed tables in data/thesis/ch6 and data/thesis/ch7 and writes the
pgfplots files under thesis/figures/, each with the plotted values in
data/thesis/ch7/plot-<name>.csv (for check_figure_data.py).  The look and the
helpers are those of campaign_plots.py.  Edit this file, not the output.
"""
from __future__ import annotations

import argparse
import csv
from pathlib import Path

import campaign_plots as cp
from campaign_plots import dot_key, key_row, line_key, rnd

CENTRE = "$(p0.south west)!0.5!(p1.south east)+(0,-1.15)$"


class Figure(cp.Figure):
    def __init__(self, folder: str, name: str, what: str, source: str, commit: str):
        super().__init__(name, what)
        self.folder, self.source, self.commit = folder, source, commit

    def ranges(self, panel, series, colour, points):
        """A thin vertical line from the lowest to the highest repetition of every point."""
        for x, lo, hi in points:
            self.plot(panel, f"{series} range", f"{colour}, line width=0.8pt, forget plot", [(x, lo), (x, hi)])

    def write(self, root: Path):
        rel = f"data/thesis/ch7/plot-{self.name}.csv"
        with open(root / rel, "w", encoding="utf-8") as f:
            f.write(f"# source: {self.source}, drawn by scripts/hybrid_plots.py\n# commit: {self.commit}\n"
                    f"# kind: measured; ratios derived\n# what: {self.what}\n")
            w = csv.writer(f, lineterminator="\n")
            w.writerow(["panel", "series", "x", "y"])
            w.writerows(self.data)
        (root / f"thesis/figures/{self.folder}/{self.name}.tex").write_text(
            f"% fig:{self.name} -- {self.what}\n"
            "% Written by scripts/hybrid_plots.py; edit the script, not this file.\n"
            f"% src: {self.source}, measured\n"
            f"% data: {rel}\n\\begin{{tikzpicture}}\n" + "\n".join(self.code) + "\n\\end{tikzpicture}\n",
            encoding="utf-8")


def table(root: Path, name: str) -> list[dict]:
    lines = (root / "data/thesis" / name).read_text(encoding="utf-8").splitlines()
    return list(csv.DictReader(x for x in lines if not x.startswith("#")))


def label(text, colour, at, anchor="west", shift="xshift=5pt") -> str:
    return (rf"    \node[plotvalue, anchor={anchor}, inner sep=0pt, {shift}, font=\scriptsize\sffamily\bfseries, "
            rf"text={colour}!90!black] at (axis cs:{at[0]},{at[1]}) {{{text}}};")


def raw_bandwidth(root: Path) -> Figure:
    f = Figure("hybrid", "concurrent-raw-bandwidth", "raw read rate of one socket when some cores read DDR5, relative to HBM alone",
               "data/thesis/ch7/concurrent-raw-bandwidth.csv and data/thesis/ch7/snc4-raw-split.csv", "5ddb243 (engine); cfb95f76 (hw-bench)")
    quad = [r for r in table(root, "ch7/concurrent-raw-bandwidth.csv") if r["series"] == "e1_split"]
    snc4 = table(root, "ch7/snc4-raw-split.csv")
    ref = float(quad[0]["median"])
    scaled = lambda r, d: tuple(rnd(float(r[k]) / d) for k in ("median", "min", "max"))
    panels = [("(a) Quadrant node", [(int(r["ddr_cores"]), *scaled(r, ref)) for r in quad], []),
              ("(b) SNC4 node", *([(int(r["ddr_cores"]), *scaled(r, float(r["reference"]))) for r in snc4 if r["layout"] == want]
                                  for want in ("last", "fourth")))]
    for i, (title, line, extra) in enumerate(panels):
        place = "" if not i else "at={(p0.south east)}, xshift=1.1cm, "
        f.add(rf"  \begin{{axis}}[memlines, name=p{i}, {place}width=5.35cm, height=4.6cm, xmin=-1.5, xmax=57.5, ymin=0.3, ymax=1.1,",
              r"    xtick={0,14,28,42,56}, ytick={0.4,0.6,0.8,1}, yticklabels={0.4,0.6,0.8,1.0}, xlabel={Cores that read DDR5 (of 56)},",
              rf"    title={{{title}}}{', ylabel={Read rate (HBM alone = 1)}' if not i else ''}]",
              r"    \draw[plotref, cHBM] (axis cs:-1.5,1) -- (axis cs:57.5,1);")
        for pts in (line, extra):
            f.ranges(title, "split", "plotink", [(x, lo, hi) for x, _, lo, hi in pts])
        f.plot(title, "split", "plotink, line width=1.2pt, dot=plotink", [p[:2] for p in line])
        f.plot(title, "HBM alone", "only marks, dot=cHBM, mark size=3pt", [line[0][:2]])
        f.plot(title, "DDR5 alone", "only marks, dot=cDDR, mark size=3pt", [line[-1][:2]])
        if extra:
            f.plot(title, "every fourth core", "only marks, open dot=plotink, mark size=2.6pt", [p[:2] for p in extra])
        f.add(label("HBM alone", "cHBM", (57.5, 1), "south east", "yshift=3pt"),
              label("DDR5 alone", "cDDR", line[-1][:2], "east", "xshift=-6pt"), r"  \end{axis}")
    f.add(*key_row([(line_key("plotink", "dot=plotink"), 0.62, "neighbouring cores read DDR5"),
                    (dot_key("open dot=plotink, mark size=2.6pt"), 0.2, "every fourth core reads DDR5")], CENTRE))
    return f


def serial_ladder(root: Path) -> Figure:
    f = Figure("hybrid", "serial-ladder", "decode rate of the 8B model with 32 to 0 whole layers in HBM against the DDR5 share of the bytes read",
               "data/thesis/ch7/serial-ladder.csv and data/thesis/ch7/serial-ladder-32768.csv", "5ddb243")
    for i, (name, context) in enumerate((("serial-ladder", 4096), ("serial-ladder-32768", 32768))):
        rows = table(root, f"ch7/{name}.csv")
        place = "" if not i else "at={(p0.south east)}, xshift=1.1cm, "
        f.add(rf"  \begin{{axis}}[memlines, name=p{i}, {place}width=5.35cm, height=4.6cm, xmin=-3, xmax=100, ymin=0, ymax=86,",
              r"    xtick={0,25,50,75,100}, ytick={0,20,40,60,80}, xlabel={DDR5 share of the bytes read (\%)},",
              rf"    title={{({'ab'[i]}) Context of {context}}}{', ylabel={Decode rate (tokens/s)}' if not i else ''}]")
        for sockets, mark, text in ((2, "dot=engtl", "two sockets"), (1, "open dot=engtl", "one socket")):
            pts = [(float(r["ddr_share_pct"]), float(r["decode_median"]), r["layers"]) for r in rows if int(r["sockets"]) == sockets]
            f.plot(f"d{context}", text, f"engtl, line width=1.2pt, {mark}", [p[:2] for p in pts])
            if sockets == 2:
                f.add(*[rf"    \node[plotnote, anchor=south, inner sep=0pt, yshift=6pt] at (axis cs:{x},{y}) {{{n}}};" for x, y, n in pts[:-1]])
            else:
                f.add(*[rf"    \node[plotnote, anchor=north, inner sep=0pt, yshift=-6pt] at (axis cs:{x},{y}) {{{n}}};" for x, y, n in pts])
        f.add(r"  \end{axis}")
    f.add(*key_row([(line_key("engtl", "dot=engtl"), 0.62, "two sockets"), (line_key("engtl", "open dot=engtl"), 0.62, "one socket"),
                    ("", 0, "small number: layers in HBM, of 32")], CENTRE))
    return f


def rows_vs_serial(root: Path) -> Figure:
    f = Figure("hybrid", "rows-vs-serial", "decode rate of the best row split relative to its reference, per case",
               "data/thesis/ch7/rows-vs-serial.csv", "5ddb243")
    pct = {float(r["bar_position"]): float(r["pct_document"]) for r in table(root, "ch7/rows-vs-serial.csv")}
    groups = [("Everything fits in HBM", "against all in HBM",
               [(1, "8B, 1S, 4096"), (2, "8B, 1S, 32768"), (3, "8B, 2S, 4096"), (4, "8B, 2S, 32768"), (5, "70B, 2S, 32768")]),
              ("The weights spill", "70B, 1S, against whole layers",
               [(6.5, "4096, KV as in the serial layout"), (7.5, "4096, all KV in HBM"),
                (8.5, "32768, KV as in the serial layout"), (9.5, "32768, all KV in HBM")]),
              ("Only the KV state spills", "70B, 2S, against whole layers",
               [(11, "65536, all KV in HBM"), (12, "98304, KV as in the serial layout"), (13, "98304, more KV in HBM"),
                (14, "130816, KV as in the serial layout"), (15, "130816, more KV in HBM")])]
    lo, hi, y, body, spans = -26, 17, 0.0, [], []
    gain, loss = [], []
    for title, sub, rows in groups:
        top = y + 0.35
        y += 1
        body.append(rf"    \node[plotname, anchor=west] at ([xshift=-143pt]axis cs:{lo},{y:.2f}) {{{title}}};")
        body.append(rf"    \node[plotnote, anchor=west] at ([xshift=2pt]axis cs:{lo},{y:.2f}) {{{sub}}};")
        for key, name in rows:
            y += 1
            v = pct[key]
            (gain if v > 0 else loss).append((v, rnd(y)))
            body.append(rf"    \node[plotrow, anchor=east] at ([xshift=-5pt]axis cs:{lo},{y:.2f}) {{{name}}};")
            side = "anchor=west] at ([xshift=2pt]" if v > 0 else "anchor=east] at ([xshift=-2pt]"
            body.append(rf"    \node[plotvalue, {side}axis cs:{v},{y:.2f}) {{{'+' if v > 0 else '$-$'}{abs(v):.1f}}};")
        spans.append((top, y + 0.6))
        y += 0.6
    f.add(rf"  \begin{{axis}}[memrows, name=p0, width=8.2cm, height=8.0cm, xmin={lo}, xmax={hi}, ymin=0.2, ymax={y + 0.1:.2f}, /pgf/bar width=7pt, xbar, /pgf/bar shift=0pt,",
          r"    xtick={-20,-10,0,10}, xticklabels={$-$20,$-$10,0,+10}, xlabel={Decode rate of the row split against its reference (\%)}]")
    f.add(*[rf"    \filldraw[plotcard] (axis cs:{lo},{a:.2f}) rectangle (axis cs:{hi},{b:.2f});" for a, b in spans])
    f.plot("rows", "slower", "membar=plotink", loss)
    f.plot("rows", "faster", "membar strong=engtl", gain)
    f.add(rf"    \draw[plotink, line width=0.8pt] (axis cs:0,{spans[0][0]:.2f}) -- (axis cs:0,{spans[-1][1]:.2f});", *body, r"  \end{axis}")
    return f


def decode_70b_context(root: Path) -> Figure:
    f = Figure("tiers", "decode-70b-context", "decode rate of the 70B model on two sockets against the context, by placement",
               "data/thesis/ch6/decode-70b-context.csv", "5ddb243")
    rows = table(root, "ch6/decode-70b-context.csv")
    get = lambda series, fill: [(int(r["context"]), float(r["median"]), r["layers_weights_kv"].split("/")[-1])
                                for r in rows if r["series"] == series and r["fill"] == fill]
    f.add(r"  \begin{axis}[memlines, name=p0, width=11.8cm, height=5.0cm, xmin=0, xmax=136000, ymin=0, ymax=12,",
          r"    xtick={4096,32768,65536,98304,130816}, xticklabels={4096,32768,65536,98304,130816},",
          r"    x tick label style={font=\scriptsize\sffamily}, ytick={0,2,4,6,8,10}, xlabel={Context (positions filled)}, ylabel={Decode rate (tokens/s)}]",
          r"    \fill[plotink!5] ({axis cs:49152,0}|-{rel axis cs:0,0}) rectangle (rel axis cs:1,1);",
          r"    \node[plotnote, anchor=north] at ({axis cs:92576,0}|-{rel axis cs:0,0.97}) {the KV state no longer fits in HBM};")
    hbm, plan = get("hbm_resident", "real"), get("planner_serial", "synthetic")
    ddr, ddr_long = get("ddr", "real"), get("ddr", "synthetic")
    f.plot("70B 2S", "all in HBM", "cHBM, line width=1.2pt, dot=cHBM", [p[:2] for p in hbm])
    f.plot("70B 2S", "planner layout", "engtl, line width=1.2pt, open square dot=engtl", [p[:2] for p in plan])
    f.plot("70B 2S", "DDR5 alone", "cDDR, line width=1.2pt, dot=cDDR", [p[:2] for p in ddr])
    f.plot("70B 2S", "DDR5 alone, synthetic", "only marks, open dot=cDDR", [p[:2] for p in ddr_long])
    f.add(label("All in HBM", "cHBM", hbm[0][:2], "south west", "yshift=6pt, xshift=1pt"),
          label("DDR5 alone", "cDDR", ddr[0][:2], "north west", "yshift=-15pt, xshift=1pt"),
          label("DDR5 alone", "cDDR", ddr_long[0][:2], "east", "xshift=-6pt"),
          label("Weights in HBM, KV state in both tiers", "engtl", plan[0][:2], "south west", "yshift=20pt, xshift=-14pt"),
          *[rf"    \node[plotnote, anchor=south, inner sep=0pt, yshift=6pt] at (axis cs:{x},{y}) {{{kv} of 80}};" for x, y, kv in plan],
          r"  \end{axis}")
    f.add(*key_row([(dot_key("dot=plotink"), 0.2, "KV state from a prompt"), (dot_key("open dot=plotink"), 0.2, "synthetic KV state"),
                    ("", 0, "small number: KV layers in HBM")], "$(p0.south)+(0,-1.15)$"))
    return f


FIGURES = (raw_bandwidth, serial_ladder, rows_vs_serial, decode_70b_context)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", type=Path, default=Path(__file__).resolve().parent.parent)
    root = ap.parse_args().root
    for draw in FIGURES:
        draw(root).write(root)


if __name__ == "__main__":
    main()
