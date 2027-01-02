#!/usr/bin/env python3
"""Recompute the derived numbers of Chapters 1-3 from their inputs.

Usage: python3 scripts/platform_estimates.py [--root DIR] [--check] [--hw-bench DIR]

The script prints every number that Chapters 1-3 derive from the model
dimensions, the measured ceilings and the projection and Cache-mode sweeps:
weight and KV footprints, decode bounds at the read ceiling and at the
projection rate, the two-tier KV estimate and its break-even point, the
nominal references, the Cache-mode conflict model and the UPI reference.

With --check it also verifies that the recomputed values appear in the
chapter files, and exits non-zero when one is missing.  With --hw-bench it
compares the measured inputs copied below with the CSV files of a checkout of
the hw-bench repository.
"""
from __future__ import annotations

import argparse
import csv
import re
import sys
from pathlib import Path

GB = 1e9
GIB = 2.0**30
KIB = 2.0**10

# ------------------------------------------------------------------ inputs

#: Llama 3.1 dimensions (model cards cited in Section 3.6.1).
MODELS = {
    "8B": dict(layers=32, hidden=4096, heads=32, kv_heads=8, head_dim=128,
               ffn=14336, vocab=128256, params=8_030_261_248),
    "70B": dict(layers=80, hidden=8192, heads=64, kv_heads=8, head_dim=128,
                ffn=28672, vocab=128256, params=70_553_706_496),
}
#: Bits per weight, scales included (Section 2.2.2).
FORMATS = {"BF16": 16.0, "Q8_0": 8.5, "Q4_K_M": 4.89}
KV_BYTES = 2  # BF16 KV entries

#: Counted read ceilings per socket, Flat node under Quadrant (Table 3.5), GB/s.
#: hw-bench:data/processed/thesis/principal_memory.csv@3865c21 (552.99, 261.38).
B_HBM, B_DDR = 553.0, 261.0
#: Interface peaks per socket (Table 3.1), GB/s.
PEAK_HBM, PEAK_DDR = 1638.4, 8 * 4800e6 * 8 / GB
#: Nominal compute peaks per socket (Table 3.1), TFLOP/s and TOP/s:
#: 56 cores at 1.9 GHz with 1,024 BF16 or 2,048 INT8 operations per cycle.
PEAK_BF16, PEAK_INT8 = 56 * 1.9e9 * 1024 / 1e12, 56 * 1.9e9 * 2048 / 1e12
#: Measured register-only AMX ceilings (Section 3.5), TFLOP/s and TOP/s.
AMX_BF16, AMX_INT8 = 112.9453, 225.9239
#: Other socket's HBM read by 56 cores (Table 3.5), useful GB/s.
REMOTE_QUADRANT, REMOTE_SNC4 = 46.5, 116.0
#: 256 GiB working set, 112 GiB in HBM and 144 GiB in DDR5, whole node (Table 3.4).
MIXED_NODE = 1015.0

#: Counted traffic of the oneDNN projections, GB/s, by m.
#: Flat node, prepacked weights in both precisions.
#: hw-bench:data/processed/thesis/projection_rooflines.csv, column measured_gbs.
PROJECTION = {
    ("bf16", "hbm"): {1: 362.356, 4: 394.177, 16: 375.833, 32: 337.475, 64: 301.443},
    ("bf16", "ddr"): {1: 243.709, 4: 240.118, 16: 239.892, 32: 233.044, 64: 218.513},
    ("int8", "hbm"): {1: 349.142, 4: 349.634, 16: 344.643, 32: 314.183, 64: 265.758},
    ("int8", "ddr"): {1: 230.927, 4: 230.297, 16: 226.837, 32: 211.706, 64: 193.381},
}

#: The same product at m = 1 on the SNC4 node, one process per domain.
#: hw-bench:data/processed/thesis/projection_snc4.csv, placement split4, column measured_gbs.
PROJECTION_SNC4 = {
    ("bf16", "hbm"): 513.714, ("bf16", "ddr"): 252.994,
    ("int8", "hbm"): 439.922, ("int8", "ddr"): 241.743,
}
#: Its throughput, TFLOP/s and TOP/s (column tops).
PROJECTION_SNC4_TOPS = {
    ("bf16", "hbm"): 0.52466, ("bf16", "ddr"): 0.258,
    ("int8", "hbm"): 0.89982, ("int8", "ddr"): 0.49333,
}

#: Cache-mode sweep, 56 cores on socket 0: working set (GiB) -> (lookups, fills) in GB/s
#: and measured hit fraction in %.  hw-bench report.cache_capacity_table,
#: cache-ucapacity-20261031T192305Z (the inline data of cache-working-set.tex).
CACHE_SWEEP = {
    8: (546.08, 44.33, 91.88), 16: (517.15, 78.30, 84.86), 24: (451.35, 102.87, 77.23),
    32: (386.17, 113.46, 70.52), 40: (304.33, 111.21, 63.54), 48: (176.89, 77.11, 56.39),
    56: (151.11, 74.93, 50.47), 64: (134.13, 74.44, 44.76), 96: (97.39, 72.60, 25.40),
    128: (81.66, 71.83, 12.11),
}
DDR_PER_SOCKET_GIB, HBM_PER_SOCKET_GIB = 512, 64

#: Counted read ceilings of the SNC4 node, 56 cores (Table 3.5).
SNC4_HBM, SNC4_DDR = 687.0, 266.0

#: Useful Triad rates with 56 cores (24 B per element), from principal_memory.csv
#: (Flat node) and two_modes/cases.csv (SNC4 node).
TRIAD = {"Flat HBM": 554.21, "Flat DDR": 234.86, "SNC4 HBM": 725.26, "SNC4 DDR": 242.76}

#: UPI on the Max 9480 (intelmaxoverview): links, lanes per link, GT/s per lane.
UPI_LINKS, UPI_LANES, UPI_GTS = 4, 24, 16


# ------------------------------------------------------------- derivations

def parameter_count(m: dict) -> int:
    """Parameters of a Llama 3.1 model: untied embedding and output matrices."""
    d, f, kv = m["hidden"], m["ffn"], m["kv_heads"] * m["head_dim"]
    attention = 2 * d * d + 2 * d * kv          # W_Q, W_O and W_K, W_V
    layer = attention + 3 * d * f + 2 * d       # three feed-forward matrices, two norms
    return m["layers"] * layer + d + 2 * m["vocab"] * d


def weights_bytes(model: str, fmt: str) -> float:
    return MODELS[model]["params"] * FORMATS[fmt] / 8


def kv_bytes_per_token(model: str) -> int:
    """kappa = 2 L n_KV d_h s_KV (Equation 2.4 per retained position)."""
    m = MODELS[model]
    return 2 * m["layers"] * m["kv_heads"] * m["head_dim"] * KV_BYTES


def decode_rate(model: str, fmt: str, contexts: list[int], b_w: float, b_kv: float) -> float:
    """Total tokens/s for len(contexts) sequences decoded together (Section 3.6.2)."""
    weights = weights_bytes(model, fmt) / GB
    kv = kv_bytes_per_token(model) * sum(contexts) / GB
    return len(contexts) / (weights / b_w + kv / b_kv)


def kv_share(model: str, fmt: str, contexts: list[int]) -> float:
    weights = weights_bytes(model, fmt)
    kv = kv_bytes_per_token(model) * sum(contexts)
    return kv / (weights + kv)


def cache_hit_model(working_set_gib: float) -> float:
    """A line survives a pass when none of its 7 competitors is in the set."""
    ways = DDR_PER_SOCKET_GIB // HBM_PER_SOCKET_GIB
    return (1 - working_set_gib / DDR_PER_SOCKET_GIB) ** (ways - 1)


def half_up(x: float, digits: int = 0) -> float:
    """Round half away from zero, as the tables do."""
    q = 10**digits
    return int(x * q + 0.5) / q


def fmt_rate(x: float) -> str:
    """Token rates: one decimal below 13, whole numbers above."""
    return f"{half_up(x, 1):.1f}" if x < 12.95 else f"{int(half_up(x))}"


# ------------------------------------------------------------------ report

def report() -> list[tuple[str, str]]:
    """Print the report and return the (file, snippet) claims to check."""
    claims: list[tuple[str, str]] = []
    ch1 = "thesis/chapters/00-introduction.tex"
    proc = "thesis/chapters/sections/02-xeon-max-processor.tex"
    meas = "thesis/chapters/sections/03c-hardware-measurements.tex"
    llm = "thesis/chapters/sections/03b-platform-llm.tex"

    print("Model dimensions and parameter counts")
    for name, m in MODELS.items():
        n = parameter_count(m)
        ok = "matches" if n == m["params"] else "DIFFERS FROM"
        print(f"  {name}: {n:,} parameters from the dimensions, {ok} the published count")
        if n != m["params"]:
            raise SystemExit(f"parameter count of {name} does not follow from its dimensions")
        print(f"       KV per token, BF16: {kv_bytes_per_token(name) / KIB:.0f} KiB")

    rows = [("Decoder layers & L", "layers"), ("Hidden width &", "hidden"),
            ("Feed-forward width &", "ffn"), ("Attention heads per layer &", "heads"),
            ("KV heads per layer & n_ KV", "kv_heads"), ("Head dimension & d_h", "head_dim"),
            ("Vocabulary &", "vocab"), ("Parameters & n_W", "params")]
    for label, key in rows:
        claims.append((llm, f"{label} & " + " & ".join(f"{m[key]:,}" for m in MODELS.values())))
    claims.append((llm, "KV state per position, BF16 & \\kappa & "
                        + " & ".join(f"{kv_bytes_per_token(n) / KIB:.0f} KiB" for n in MODELS)))

    print("\nNominal references (Table 3.1, interface peaks)")
    ratio = PEAK_HBM / PEAK_DDR
    print(f"  HBM {PEAK_HBM:.1f} GB/s, DDR5 {PEAK_DDR:.1f} GB/s, ratio {ratio:.2f}")
    print(f"  achieved: HBM {100 * B_HBM / PEAK_HBM:.1f}%, DDR5 {100 * B_DDR / PEAK_DDR:.1f}%; "
          f"measured ratio {B_HBM / B_DDR:.2f}")
    print(f"  nominal ridges: BF16 {PEAK_BF16 / PEAK_HBM * 1e3:.1f} / {PEAK_BF16 / PEAK_DDR * 1e3:.1f}, "
          f"INT8 {PEAK_INT8 / PEAK_HBM * 1e3:.1f} / {PEAK_INT8 / PEAK_DDR * 1e3:.1f} (HBM / DDR5)")
    print(f"  measured ridges: BF16 {AMX_BF16 / B_HBM * 1e3:.0f} / {AMX_BF16 / B_DDR * 1e3:.0f}, "
          f"INT8 {AMX_INT8 / B_HBM * 1e3:.0f} / {AMX_INT8 / B_DDR * 1e3:.0f}")
    print(f"  nominal ceilings would raise the bounds {PEAK_HBM / B_HBM:.2f} (HBM) and "
          f"{PEAK_DDR / B_DDR:.2f} (DDR5) times")
    claims += [
        (ch1, f"not the {ratio:.1f} times of the interface peaks"),
        (proc, f"nominal HBM-to-DDR5 ratio {ratio:.1f}"),
        (meas, f"({100 * B_HBM / PEAK_HBM:.0f}% of its interface peak"),
        (meas, f"GB/s for DDR ({100 * B_DDR / PEAK_DDR:.0f}%)"),
        (llm, f"they would be {PEAK_BF16 / PEAK_HBM * 1e3:.1f} and {PEAK_BF16 / PEAK_DDR * 1e3:.0f}, "
              f"and {PEAK_INT8 / PEAK_HBM * 1e3:.0f} and {PEAK_INT8 / PEAK_DDR * 1e3:.0f}"),
        (llm, f"raise the HBM bounds {PEAK_HBM / B_HBM:.1f} times and the DDR bounds "
              f"{PEAK_DDR / B_DDR:.1f} times"),
    ]

    print("\nProjection traffic as a share of the read ceilings (Section 3.5)")
    print("    m   BF16 HBM      BF16 DDR      INT8 HBM      INT8 DDR")
    for m in (1, 4, 16, 32, 64):
        cells = []
        for dtype in ("bf16", "int8"):
            for tier, ceiling in (("hbm", B_HBM), ("ddr", B_DDR)):
                rate = PROJECTION[(dtype, tier)][m]
                cells.append(f"{rate:5.0f} ({100 * rate / ceiling:2.0f}%)")
        print(f"  {m:3d}   " + "   ".join(cells))
    p = {k: v[1] for k, v in PROJECTION.items()}
    claims += [
        (meas, f"{p['bf16', 'ddr']:.0f} GB/s in BF16 and {p['int8', 'ddr']:.0f} GB/s in INT8, "
               f"{100 * p['bf16', 'ddr'] / B_DDR:.0f}% and {100 * p['int8', 'ddr'] / B_DDR:.0f}%"),
        (meas, f"it is {p['bf16', 'hbm']:.0f} and {p['int8', 'hbm']:.0f} GB/s, "
               f"{100 * p['bf16', 'hbm'] / B_HBM:.0f}% and {100 * p['int8', 'hbm'] / B_HBM:.0f}%"),
    ]

    s, t = PROJECTION_SNC4, PROJECTION_SNC4_TOPS
    gain = {d: t[d, "hbm"] / t[d, "ddr"] for d in ("bf16", "int8")}
    print(f"  SNC4, m = 1: HBM {s['bf16', 'hbm']:.0f} and {s['int8', 'hbm']:.0f}, DDR {s['bf16', 'ddr']:.0f} "
          f"and {s['int8', 'ddr']:.0f} GB/s; HBM over DDR {gain['bf16']:.2f} and {gain['int8']:.2f}")
    claims += [
        (meas, f"reads {s['bf16', 'hbm']:.0f} GB/s from HBM in BF16 and {s['int8', 'hbm']:.0f} GB/s in INT8, "
               f"{100 * s['bf16', 'hbm'] / SNC4_HBM:.0f}% and {100 * s['int8', 'hbm'] / SNC4_HBM:.0f}%"),
        (meas, f"on DDR it reads {s['bf16', 'ddr']:.0f} and {s['int8', 'ddr']:.0f} GB/s, "
               f"{100 * s['bf16', 'ddr'] / SNC4_DDR:.0f}% and {100 * s['int8', 'ddr'] / SNC4_DDR:.0f}%"),
        (meas, f"throughput by {gain['bf16']:.2f}\\times in BF16 and {gain['int8']:.2f}\\times in INT8"),
    ]

    print("\nWeights and decode bounds of one socket (Table 3.7), tokens/s")
    print("  model, format     GiB    read HBM / DDR5    projection HBM / DDR5")
    for model in MODELS:
        for fmt in FORMATS:
            w = weights_bytes(model, fmt)
            dtype = "bf16" if fmt == "BF16" else "int8"
            fits = w / GIB <= HBM_PER_SOCKET_GIB
            read = (fmt_rate(B_HBM / (w / GB)), fmt_rate(B_DDR / (w / GB)))
            proj = (fmt_rate(p[dtype, "hbm"] / (w / GB)), fmt_rate(p[dtype, "ddr"] / (w / GB)))
            hbm = f"{read[0]:>5}" if fits else "   --"
            hbm_p = f"{proj[0]:>5}" if fits else "   --"
            print(f"  {model + ' ' + fmt:<14} {w / GIB:6.1f}    {hbm} / {read[1]:<5}      {hbm_p} / {proj[1]}")
            name = f"{model} {fmt}"
            gib = f"{w / GIB:.1f}" if w / GIB < 100 else f"{w / GIB:.0f}"
            if fits:
                claims.append((llm, f"{name} & {gib} &"))
                claims.append((llm, f"& {read[0]} & {proj[0]} & {read[1]} & {proj[1]}"))
            else:
                claims.append((llm, f"{name} & {gib} &"))
                claims.append((llm, f"does not fit & {read[1]} & {proj[1]}"))

    print("\nTwo-tier decode estimate (Section 3.6.2), Q4_K_M weights, BF16 KV, total tokens/s")
    print("  model  contexts     KV share   all HBM   KV in DDR5   weights in DDR5   all DDR5")
    cases = [("1, very short", [0]), ("1 x 8k", [8192]), ("1 x 32k", [32768]),
             ("16 x 8k", [8192] * 16)]
    for model in MODELS:
        w_gib = weights_bytes(model, "Q4_K_M") / GIB
        for label, ctx in cases:
            total_gib = w_gib + kv_bytes_per_token(model) * sum(ctx) / GIB
            rates = [decode_rate(model, "Q4_K_M", ctx, bw, bkv)
                     for bw, bkv in ((B_HBM, B_HBM), (B_HBM, B_DDR), (B_DDR, B_HBM), (B_DDR, B_DDR))]
            cells = [fmt_rate(r) for r in rates]
            share = f"{100 * kv_share(model, 'Q4_K_M', ctx):.0f}%"
            fit = "" if total_gib <= HBM_PER_SOCKET_GIB else f"   (all-HBM needs {total_gib:.0f} GiB)"
            print(f"  {model:<5}  {label:<13} {share:>5}     {cells[0]:>5}     {cells[1]:>5}"
                  f"          {cells[2]:>5}          {cells[3]:>5}{fit}")
            row = "one very short" if not sum(ctx) else label.replace(" x ", " \\(\\times\\) ")
            first = cells[0] if total_gib <= HBM_PER_SOCKET_GIB else "does not fit"
            claims.append((llm, f"{model}, {row} & {share} & {first} & {cells[1]} & "
                                f"{cells[2]} & {cells[3]}"))
    for model in MODELS:
        even = weights_bytes(model, "Q4_K_M") / kv_bytes_per_token(model)
        print(f"  break-even, {model} Q4_K_M: {even:,.0f} retained tokens in total")
    w70 = weights_bytes("70B", "Q4_K_M") / GB
    kv70 = kv_bytes_per_token("70B") * 16 * 8192 / GB
    overlapped = 16 * (MIXED_NODE / 2) / (w70 + kv70)
    print(f"  70B, 16 x 8k at the measured mixed read ({MIXED_NODE / 2:.0f} GB/s per socket): "
          f"{overlapped:.0f} tokens/s")
    claims += [
        (llm, f"would reach about {overlapped:.0f} tokens/s instead of "
              f"{fmt_rate(decode_rate('70B', 'Q4_K_M', [8192] * 16, B_HBM, B_DDR))}"),
        (llm, "about {:,.0f} for the 8B model in Q4_K_M and about {:,.0f} for the 70B model".format(
            *(half_up(weights_bytes(m, "Q4_K_M") / kv_bytes_per_token(m), -3) for m in MODELS))),
    ]

    print("\nCache-mode conflict model (Section 3.4.3): h(W) = (1 - W/512)^7")
    print("  GiB   lookups   fills   hits measured   hits model   difference")
    worst = 0.0
    for gib, (lookups, fills, hit) in CACHE_SWEEP.items():
        model_hit = 100 * cache_hit_model(gib)
        worst = max(worst, abs(hit - model_hit))
        print(f"  {gib:3d}   {lookups:7.0f}  {fills:6.0f}   {hit:10.0f}%   {model_hit:9.0f}%   "
              f"{hit - model_hit:+8.1f}")
    print(f"  largest difference: {worst:.1f} percentage points")
    first_below = min(g for g, (lookups, _, _) in CACHE_SWEEP.items() if lookups < B_DDR)
    print(f"  lookups fall below the DDR5 ceiling ({B_DDR:.0f} GB/s) from {first_below} GiB; "
          f"at 128 GiB they are {100 * CACHE_SWEEP[128][0] / B_DDR:.0f}% of it")

    claims += [
        (meas, f"to {CACHE_SWEEP[48][0]:.0f} GB/s at 48 GiB, {CACHE_SWEEP[64][0]:.0f} GB/s at 64 GiB "
               f"and {CACHE_SWEEP[128][0]:.0f} GB/s at 128 GiB"),
        (meas, "hit fractions of " + ", ".join(f"{CACHE_SWEEP[g][2]:.0f}%" for g in (8, 48, 64))
               + f" and {CACHE_SWEEP[128][2]:.0f}%"),
        (meas, f"From about {first_below} GiB a Cache node therefore reads more slowly"),
        (meas, f"within {worst:.0f} percentage points of the estimate at all ten sizes"),
        (meas, f"from {CACHE_SWEEP[40][0]:.0f} to {CACHE_SWEEP[48][0]:.0f} GB/s, while the hit fraction"),
    ]

    upi = UPI_LINKS * UPI_LANES * UPI_GTS / 8
    print(f"\nUPI reference: {UPI_LINKS} x {UPI_LANES} x {UPI_GTS} / 8 = {upi:.0f} GB/s per direction")
    print(f"  other socket's HBM: {100 * REMOTE_QUADRANT / upi:.0f}% (Quadrant), "
          f"{100 * REMOTE_SNC4 / upi:.0f}% (SNC4 node)")
    q, s4 = 100 * REMOTE_QUADRANT / upi, 100 * REMOTE_SNC4 / upi
    claims += [
        (proc, f"UPI, {UPI_LINKS} links & {upi:.0f} GB/s & ${UPI_LINKS} \\times {UPI_LANES}$ lanes "
               f"$\\times$ {UPI_GTS} GT/s"),
        (meas, f"to {REMOTE_QUADRANT} GB/s, about {q:.0f}% of the {upi:.0f} GB/s"),
        (meas, f"read {REMOTE_SNC4:.0f} GB/s from the other socket's four HBM nodes, "
               f"about {s4:.0f}% of the UPI reference"),
    ]

    shares = {t: [100 * PROJECTION[(d, t)][1] / c for d in ("bf16", "int8")]
              for t, c in (("hbm", B_HBM), ("ddr", B_DDR))}
    proj_row = " / ".join(f"{min(v):.0f}--{max(v):.0f}" for v in shares.values())
    snc4_shares = {t: [100 * PROJECTION_SNC4[(d, t)] / c for d in ("bf16", "int8")]
                   for t, c in (("hbm", SNC4_HBM), ("ddr", SNC4_DDR))}
    snc4_row = " / ".join(f"{min(v):.0f}--{max(v):.0f}" for v in snc4_shares.values())
    hits_row = " / ".join(f"{CACHE_SWEEP[g][2]:.0f}" for g in (16, 64, 128))
    print(f"\nLimits table: projection shares {proj_row}, SNC4 {snc4_row}; Cache hits {hits_row}; "
          f"ratios {B_HBM / B_DDR:.1f} and {SNC4_HBM / SNC4_DDR:.1f}")
    claims += [
        (llm, f"Local HBM read, counted (GB/s) & {B_HBM:.0f} & {SNC4_HBM:.0f} &"),
        (llm, f"Local DDR5 read, counted (GB/s) & {B_DDR:.0f} & {SNC4_DDR:.0f} &"),
        (llm, f"Ratio of HBM to DDR5 & {B_HBM / B_DDR:.1f} & {SNC4_HBM / SNC4_DDR:.1f} &"),
        (llm, f"Other socket's HBM, 56 cores (GB/s) & {REMOTE_QUADRANT} & {REMOTE_SNC4:.0f} &"),
        (llm, f"(% of read ceiling) & {proj_row} & {snc4_row} &"),
        (llm, f"Cache-mode hits at 16 / 64 / 128 GiB (%) & {hits_row} &"),
    ]

    print("\nTriad reference (Table 3.5), useful GB/s: "
          + ", ".join(f"{k} {v:.0f}" for k, v in TRIAD.items()))
    claims.append((meas, "Useful Triad, 56 cores (GB/s) & "
                         + " & ".join(f"{v:.0f}" for v in TRIAD.values())))
    claims.append((meas, f"the Triad rate measured here is {TRIAD['Flat HBM']:.0f} and "
                         f"{TRIAD['Flat DDR']:.0f} GB/s"))
    return claims


# ------------------------------------------------------------------ checks

def visible(tex: str) -> str:
    """Text as printed, roughly: comments, emphasis macros and spacing removed."""
    tex = re.sub(r"(?<!\\)%.*", "", tex)
    tex = re.sub(r"\\multicolumn\{\d+\}\{[^}]*\}", "", tex)
    tex = re.sub(r"\\(tabkey|tabmuted|textbf|emph)\b", "", tex)
    tex = re.sub(r"\\[()]|\\mathrm\b", "", tex)
    tex = tex.replace("\\,", " ").replace("{,}", ",").replace("\\%", "%").replace("\\_", "_")
    tex = re.sub(r"\\\\\[3pt\]|\\tabrowsep|\\tab\w+Row|[{}]", " ", tex)
    return re.sub(r"\s+", " ", tex)


def check_claims(root: Path, claims: list[tuple[str, str]]) -> int:
    missing = 0
    cache: dict[str, str] = {}
    for rel, snippet in claims:
        if rel not in cache:
            cache[rel] = visible((root / rel).read_text(encoding="utf-8"))
        snippet = re.sub(r"\\[()]|\\mathrm\b", "", snippet)
        if re.sub(r"\s+", " ", snippet) not in cache[rel]:
            print(f"MISSING in {rel}: {snippet}")
            missing += 1
    return missing


def check_hw_bench(repo: Path) -> int:
    """Compare the copied measurements with the hw-bench CSV files."""
    errors = 0
    with open(repo / "data/processed/thesis/projection_rooflines.csv", newline="") as fh:
        for row in csv.DictReader(fh):
            if row["memory_mode"] != "flat":
                continue
            key, m = (row["dtype"], row["memory"].lower()), int(float(row["m"]))
            if m in PROJECTION.get(key, {}):
                got, want = PROJECTION[key][m], float(row["measured_gbs"])
                if abs(got - want) > 0.001:
                    print(f"DIFFERS: projection {key} m={m}: {got} here, {want} in hw-bench")
                    errors += 1
    with open(repo / "data/processed/thesis/projection_snc4.csv", newline="") as fh:
        for row in csv.DictReader(fh):
            key = (row["dtype"], row["memory"].lower())
            if row["placement"] != "split4":
                continue
            for name, got, tolerance in (("measured_gbs", PROJECTION_SNC4[key], 0.001), ("tops", PROJECTION_SNC4_TOPS[key], 1e-5)):
                if abs(got - float(row[name])) > tolerance:
                    print(f"DIFFERS: SNC4 projection {key} {name}: {got} here, {row[name]} in hw-bench")
                    errors += 1
    with open(repo / "data/processed/thesis/principal_memory.csv", newline="") as fh:
        for row in csv.DictReader(fh):
            want = {"Flat HBM": B_HBM, "Flat DDR": B_DDR}.get(row["configuration"])
            if want is not None and abs(float(row["counted_gbs"]) - want) > 0.5:
                print(f"DIFFERS: {row['configuration']} counted {row['counted_gbs']}, {want} here")
                errors += 1
            want = TRIAD.get(row["configuration"])
            if want is not None and abs(float(row["useful_triad_gbs"]) - want) > 0.01:
                print(f"DIFFERS: {row['configuration']} Triad {row['useful_triad_gbs']}, {want} here")
                errors += 1
    cases = {"q1_triad_hbm_k14_d4_random": TRIAD["SNC4 HBM"],
             "q1_triad_ddr_k14_d4_random": TRIAD["SNC4 DDR"],
             "gfill_read_hbm_remote_k14_d4_random": REMOTE_SNC4}
    with open(repo / "data/processed/two_modes/cases.csv", newline="") as fh:
        for row in csv.DictReader(fh):
            want = cases.get(row["name"])
            if want is not None and abs(float(row["gbs"]) - want) > 0.5:
                print(f"DIFFERS: {row['name']} {row['gbs']}, {want} here")
                errors += 1
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parent.parent)
    parser.add_argument("--check", action="store_true",
                        help="verify that the recomputed values appear in the chapter files")
    parser.add_argument("--hw-bench", type=Path, metavar="DIR",
                        help="checkout of hw-bench to compare the copied measurements with")
    args = parser.parse_args()

    claims = report()
    failures = 0
    if args.hw_bench:
        failures += check_hw_bench(args.hw_bench)
        print(f"\nhw-bench inputs: {'OK' if not failures else 'FAIL'}")
    if args.check:
        missing = check_claims(args.root, claims)
        failures += missing
        print(f"\n{'OK' if not missing else 'FAIL'}: {len(claims)} values checked in the "
              f"chapter files, {missing} missing")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
