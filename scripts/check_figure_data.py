#!/usr/bin/env python3
"""Compare figure data CSV files with the inline data of the pgfplots figures.

Usage: python3 scripts/check_figure_data.py [--root DIR]

A figure file under thesis/figures/ names its CSV in a comment
``% data: data/thesis/<chapter>/<name>.csv``.  Every numeric value of the CSV
data rows must occur in the inline data of the figure and vice versa.
"""
from __future__ import annotations

import argparse
import csv
import math
import re
import sys
from pathlib import Path
from typing import Optional, Sequence

import texscan

FIGURES_DIR = "thesis/figures"
DATA_COMMENT = re.compile(r"^\s*%\s*data:\s*(\S+)", re.M)
REQUIRED_FIELDS = ("source", "commit", "kind")
NUMBER = re.compile(r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?")
TOLERANCE = 1e-9


# ------------------------------------------------------------------- numbers

def parse_numbers(tokens: Sequence[str]) -> list[float]:
    """Numeric tokens only; names, ``nan`` and ``inf`` are skipped."""
    return [float(t) for t in tokens if NUMBER.fullmatch(t)]


def same(a: float, b: float) -> bool:
    return math.isclose(a, b, rel_tol=TOLERANCE, abs_tol=TOLERANCE)


def missing_from(values: Sequence[float], pool: Sequence[float]) -> list[float]:
    """Values (without repeats) that have no counterpart in ``pool``."""
    out: list[float] = []
    for v in values:
        if not any(same(v, p) for p in pool) and not any(same(v, o) for o in out):
            out.append(v)
    return out


# ----------------------------------------------------------------------- CSV

def read_csv(path: Path) -> tuple[dict[str, str], list[float]]:
    """Provenance fields and the numeric values of the data rows."""
    provenance: dict[str, str] = {}
    body: list[str] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("#"):
            key, sep, value = line[1:].partition(":")
            if sep:
                provenance[key.strip().lower()] = value.strip()
        elif line.strip():
            body.append(line)
    rows = list(csv.reader(body))
    values: list[float] = []
    for row in rows[1:]:
        values += parse_numbers([c.strip() for c in row])
    return provenance, values


# -------------------------------------------------------------------- inline

def _body_after(text: str, rx: "re.Pattern[str]") -> list[str]:
    bodies = []
    for m in rx.finditer(text):
        open_pos = m.end() - 1
        close = texscan.match_brace(text, open_pos)
        if close > open_pos:
            bodies.append(text[open_pos + 1:close])
    return bodies


def table_bodies(text: str) -> list[str]:
    """Bodies of ``table[...] {...}`` and ``\\pgfplotstableread[...]{...}``."""
    rx_table = re.compile(r"(?<![A-Za-z])table\s*(?:\[[^\]]*\])?\s*\{")
    rx_read = re.compile(r"\\pgfplotstableread\s*(?:\[[^\]]*\])?\s*\{")
    bodies = _body_after(text, rx_table) + _body_after(text, rx_read)
    return [b for b in bodies if not re.fullmatch(r"\s*\\[A-Za-z]+\s*", b)]


def coordinate_bodies(text: str) -> list[str]:
    return _body_after(text, re.compile(r"\bcoordinates\s*\{"))


def coordinate_values(body: str) -> list[float]:
    """Values of ``(x,y)`` and ``+- (ex,ey)`` tuples; a zero ``ex`` means no x error."""
    values: list[float] = []
    for m in re.finditer(r"(\+-\s*)?\(([^()]*)\)", body):
        numbers = parse_numbers([t for t in re.split(r"[\s,]+", m.group(2)) if t])
        if m.group(1) and len(numbers) == 2 and numbers[0] == 0:
            numbers = numbers[1:]
        values += numbers
    return values


def inline_values(text: str) -> list[float]:
    """Numeric data values in the table and coordinate bodies of a figure file."""
    values: list[float] = []
    for body in table_bodies(text):
        tokens = re.split(r"\s+|\\\\", body)
        values += parse_numbers([t for t in tokens if t])
    for body in coordinate_bodies(text):
        values += coordinate_values(re.sub(r"\[[^\]]*\]", " ", body))
    return values


# ----------------------------------------------------------------------- run

def figure_files(root: Path) -> list[Path]:
    return sorted((root / FIGURES_DIR).rglob("*.tex")) if (root / FIGURES_DIR).is_dir() else []


def check_figure(root: Path, tex: Path, csv_rel: str) -> list[str]:
    """Error messages for one figure file (empty when it matches its CSV)."""
    name = tex.relative_to(root).as_posix()
    csv_path = root / csv_rel
    if not csv_path.is_file():
        return [f"{name}: data file {csv_rel} does not exist"]
    provenance, csv_values = read_csv(csv_path)
    errors = [f"{csv_rel}: provenance header lacks '{k}:'"
              for k in REQUIRED_FIELDS if not provenance.get(k)]
    inline = inline_values(texscan.mask_comments(texscan.read_text(tex)))
    if not csv_values:
        errors.append(f"{csv_rel}: no numeric data rows")
    if not inline:
        errors.append(f"{name}: no inline data found")
    errors += [f"{name}: CSV value {v:g} ({csv_rel}) is not in the inline data"
               for v in missing_from(csv_values, inline)]
    errors += [f"{name}: inline value {v:g} is not in {csv_rel}"
               for v in missing_from(inline, csv_values)]
    return errors


def run(root: Path) -> tuple[list[str], int]:
    errors: list[str] = []
    checked = 0
    for tex in figure_files(root):
        m = DATA_COMMENT.search(texscan.read_text(tex))
        if not m:
            continue
        checked += 1
        errors += check_figure(root, tex, m.group(1))
    return errors, checked


def main(argv: Optional[Sequence[str]] = None) -> int:
    ap = argparse.ArgumentParser(description="Check figure data against the CSV files.")
    ap.add_argument("--root", type=Path, default=texscan.default_root())
    args = ap.parse_args(argv)
    errors, checked = run(args.root)
    for e in errors:
        print(f"error: {e}")
    print(f"{'FAIL' if errors else 'OK'}: {checked} figures checked, {len(errors)} errors")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
