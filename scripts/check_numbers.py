#!/usr/bin/env python3
"""Check the numerals of Chapters 4-9 against the numbers ledger.

Usage: python3 scripts/check_numbers.py [--root DIR] [--check] [--strict] [--explain]

Without --check the script also writes docs/planning/NUMBERS-LEDGER.csv.
"""
from __future__ import annotations

import argparse
import csv
import io
import re
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Callable, Optional, Sequence

import texscan
from texscan import LineIndex, Span

OUTPUT = "docs/planning/NUMBERS-LEDGER.csv"
LEDGER_DIR = "data/thesis/ledger"
FRAGMENT_COLUMNS = ["value", "unit", "file", "source", "job", "kind", "tree", "note"]
OUTPUT_COLUMNS = ["value", "unit", "file:line", "source", "job", "kind", "tree", "note"]
KINDS = ("measured", "modelled", "derived")
NOT_FOUND = "NOT FOUND"

REF_MACROS = ("label|ref|eqref|secref|figref|tabref|eqnref|chapref|appref"
              "|pageref|autoref|cref|Cref|nameref|cite|citep|citet|citeauthor|citeyear|citealp")
GRAPHIC_ENVS = ("tikzpicture", "axis", "semilogxaxis", "semilogyaxis", "loglogaxis")
TABULAR_SPECS = {"tabular": "m", "tabular\\*": "mm", "tabularx": "mm", "tabulary": "mm",
                 "longtable": "m"}
MATH_ENVS = ("equation", "equation*", "align", "align*", "gather", "gather*",
             "displaymath", "math", "eqnarray", "eqnarray*")
TABLE_ENVS = ("table", "table*", "longtable", "tabular", "tabularx", "tabular*", "tabulary")

NUMERAL = re.compile(r"\d+(?:(?:\{,\}|\\,)\d{3}(?!\d))*(?:\.\d+)?")
LENGTH = re.compile(r"(?<![\w.])(?:\d+(?:\.\d+)?|\.\d+)"
                    r"(?:(?:cm|mm|pt|em|ex)(?![A-Za-z])|\s*\\(?:linewidth|textwidth)(?![A-Za-z]))")
ROW_SKIP = re.compile(r"\\\\\s*\[[^\]]*\]")
COLOUR_MIX = re.compile(r"!\d+(?:\.\d+)?")


# --------------------------------------------------------------- exemptions

@dataclass(frozen=True)
class Exemption:
    key: str
    doc: str
    apply: Optional[Callable[[str, Sequence["re.Pattern[str]"]], list[Span]]]


def _call_spans(text: str, pattern: str, spec: str) -> list[Span]:
    return [(c.start, c.end) for c in texscan.find_calls(text, pattern, spec)]


def ex_graphics(text: str, allow: Sequence["re.Pattern[str]"]) -> list[Span]:
    return [(e.begin, e.end) for n in GRAPHIC_ENVS for e in texscan.find_envs(text, n)]


def ex_references(text: str, allow: Sequence["re.Pattern[str]"]) -> list[Span]:
    return _call_spans(text, REF_MACROS, "oom")


def ex_files(text: str, allow: Sequence["re.Pattern[str]"]) -> list[Span]:
    return _call_spans(text, "input", "m") + _call_spans(text, "includegraphics", "om")


def ex_placeholder_options(text: str, allow: Sequence["re.Pattern[str]"]) -> list[Span]:
    spans = []
    for name, spec in (("tbd", "o"), ("phtodo", "om")):
        for call in texscan.find_calls(text, name, spec):
            # A \phtodo is a planning note that the final build rejects, so its
            # whole text is exempt, not only its tag.
            spans += [arg.span for arg in call.args if arg]
    return spans


def ex_phfigure(text: str, allow: Sequence["re.Pattern[str]"]) -> list[Span]:
    spans = []
    for call in texscan.find_calls(text, "phfigure", "mmmm"):
        spans += [call.args[i].span for i in (0, 1, 3) if call.args[i]]
    return spans


def ex_lengths(text: str, allow: Sequence["re.Pattern[str]"]) -> list[Span]:
    return [m.span() for m in LENGTH.finditer(text)] + [m.span() for m in ROW_SKIP.finditer(text)]


def ex_layout_macros(text: str, allow: Sequence["re.Pattern[str]"]) -> list[Span]:
    return _call_spans(text, r"vspace\*?|hspace\*?", "m")


def ex_column_specs(text: str, allow: Sequence["re.Pattern[str]"]) -> list[Span]:
    spans = []
    for env, spec in TABULAR_SPECS.items():
        for m in re.finditer(r"\\begin\s*\{" + env + r"\}", text):
            args, end = texscan.parse_args(text, m.end(), "o" + spec)
            spans.append((m.end(), end))
    return spans


def ex_colour_mix(text: str, allow: Sequence["re.Pattern[str]"]) -> list[Span]:
    return [m.span() for m in COLOUR_MIX.finditer(text)]


def normalised_view(text: str) -> tuple[str, list[Span]]:
    """Text with ``~``, ``\\,``, ``\\_`` and ``\\ `` simplified, plus an offset map."""
    chars: list[str] = []
    origin: list[Span] = []
    i, n = 0, len(text)
    while i < n:
        two = text[i:i + 2]
        if two in ("\\,", "\\ ", "\\;"):
            chars.append(" ")
            origin.append((i, i + 2))
            i += 2
        elif two == "\\_":
            chars.append("_")
            origin.append((i, i + 2))
            i += 2
        else:
            chars.append(" " if text[i] == "~" else text[i])
            origin.append((i, i + 1))
            i += 1
    return "".join(chars), origin


def ex_allowlist(text: str, allow: Sequence["re.Pattern[str]"]) -> list[Span]:
    view, origin = normalised_view(text)
    spans = []
    for pattern in allow:
        for m in pattern.finditer(view):
            if m.end() > m.start():
                spans.append((origin[m.start()][0], origin[m.end() - 1][1]))
    return spans


EXEMPTIONS: tuple[Exemption, ...] = (
    Exemption("comments", "text after an unescaped % (the % src: comments are read separately)", None),
    Exemption("graphics", "content of tikzpicture, axis, semilogxaxis, semilogyaxis and loglogaxis "
              "environments (figure files under thesis/figures/ are never scanned)", ex_graphics),
    Exemption("references", "arguments of \\label \\ref \\eqref \\secref \\figref \\tabref \\eqnref "
              "\\chapref \\appref \\pageref \\autoref \\cref \\Cref \\nameref \\cite \\citep \\citet "
              "\\citeauthor \\citeyear \\citealp", ex_references),
    Exemption("files", "arguments of \\input and \\includegraphics", ex_files),
    Exemption("placeholder-options", "optional argument of \\tbd; tag and text of \\phtodo (a planning note, rejected by the final build)", ex_placeholder_options),
    Exemption("phfigure", "1st, 2nd and 4th arguments of \\phfigure (label, height, missing text)",
              ex_phfigure),
    Exemption("lengths", "numbers followed by cm, mm, pt, em, ex, \\linewidth or \\textwidth, and "
              "\\\\[3pt] row skips", ex_lengths),
    Exemption("layout-macros", "arguments of \\vspace, \\vspace*, \\hspace and \\hspace*", ex_layout_macros),
    Exemption("column-specs", "optional position and column-specification arguments after "
              "\\begin{tabular|tabularx|tabular*|tabulary|longtable}", ex_column_specs),
    Exemption("colour-mixes", "percentages in colour expressions such as black!55", ex_colour_mix),
    Exemption("allow-list", "model, product and cell names matched by scripts/number_allowlist.txt",
              ex_allowlist),
    Exemption("math-constants", "the numerals 0, 1 and 2 standing alone inside maths", None),
    Exemption("math-scripts", "exponents and subscripts inside maths (after ^ or _)", None),
    Exemption("years", "four-digit years 1900-2099 without separator or decimal part "
              "(2048 is excluded because it is a context length)", None),
)


# ----------------------------------------------------------------- allow-list

def load_allowlist(path: Path) -> list["re.Pattern[str]"]:
    patterns = []
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            patterns.append(re.compile(r"(?<![\w.])(?:" + line + r")(?!\w)"))
    return patterns


def find_allowlist(root: Path) -> Path:
    local = root / "scripts" / "number_allowlist.txt"
    return local if local.exists() else Path(__file__).resolve().parent / "number_allowlist.txt"


# ------------------------------------------------------------------ numerals

@dataclass(frozen=True)
class Numeral:
    value: str
    pos: int
    line: int


def visible_text(raw: str, allow: Sequence["re.Pattern[str]"]) -> str:
    """Comment-free text with all exempt regions blanked (length preserved)."""
    text = texscan.mask_comments(raw)
    for exemption in EXEMPTIONS:
        if exemption.apply is not None:
            text = texscan.blank(text, exemption.apply(text, allow))
    return text


def math_spans(text: str) -> list[Span]:
    spans = [(e.body_start, e.body_end) for n in MATH_ENVS for e in texscan.find_envs(text, n)]
    i, n = 0, len(text)
    while i < n:
        c = text[i]
        if c == "\\":
            closer = {"(": "\\)", "[": "\\]"}.get(text[i + 1:i + 2])
            close = text.find(closer, i + 2) if closer else -1
            if close >= 0:
                spans.append((i + 2, close))
                i = close + 2
            else:
                i += 2
        elif c == "$":
            double = text[i + 1:i + 2] == "$"
            start = i + (2 if double else 1)
            close = _find_dollar(text, start, double)
            if close < 0:
                break
            spans.append((start, close))
            i = close + (2 if double else 1)
        else:
            i += 1
    return spans


def _find_dollar(text: str, start: int, double: bool) -> int:
    j = start
    while j < len(text):
        if text[j] == "$" and not texscan.is_escaped(text, j):
            if not double or text[j + 1:j + 2] == "$":
                return j
        j += 1
    return -1


def script_spans(text: str, maths: Sequence[Span]) -> list[Span]:
    """Exponent and subscript groups inside maths."""
    single = re.compile(r"-?\d+(?:\.\d+)?|\\?[A-Za-z]+|.", re.S)
    spans = []
    for a, b in maths:
        for m in re.finditer(r"[\^_]", text[a:b]):
            p = a + m.start()
            if texscan.is_escaped(text, p):
                continue
            j = texscan.skip_ws(text, p + 1)
            if text[j:j + 1] == "{":
                k = texscan.match_brace(text, j)
                spans.append((j, k + 1 if k >= 0 else b))
            elif j < b:
                spans.append(single.match(text, j).span())  # type: ignore[union-attr]
    return spans


def normalise(token: str) -> str:
    return token.replace("{,}", "").replace("\\,", "")


def is_year(token: str, value: str) -> bool:
    return bool(re.fullmatch(r"\d{4}", token)) and 1900 <= int(value) <= 2099 and value != "2048"


def extract_numerals(raw: str, allow: Sequence["re.Pattern[str]"]) -> list[Numeral]:
    """Every checked numeral of ``raw`` (after all exemptions)."""
    text = visible_text(raw, allow)
    index = LineIndex(raw)
    maths = math_spans(text)
    scripts = script_spans(text, maths)
    found = []
    for m in NUMERAL.finditer(text):
        value = normalise(m.group(0))
        if texscan.in_spans(m.start(), scripts):
            continue
        if texscan.in_spans(m.start(), maths) and value in ("0", "1", "2"):
            continue
        if is_year(m.group(0), value):
            continue
        found.append(Numeral(value, m.start(), index.line(m.start())))
    return found


# ------------------------------------------------------------ source comments

SRC = re.compile(r"\s*src\s*:")
SRC_TABLE = re.compile(r"\s*src\s*\(table\)\s*:")


@dataclass(frozen=True)
class TableRegion:
    first: int
    last: int
    table_src: bool


def table_regions(text: str, index: LineIndex, comments: dict[int, str]) -> list[TableRegion]:
    envs = [e for n in TABLE_ENVS for e in texscan.find_envs(text, n)]

    def above(env: texscan.Env) -> bool:
        return bool(SRC_TABLE.match(comments.get(index.line(env.begin) - 1, "")))

    regions = []
    for env in envs:
        inner = [e for e in envs if env.begin <= e.begin and e.end <= env.end]
        regions.append(TableRegion(index.line(env.begin), index.line(env.end - 1),
                                   any(above(e) for e in inner)))
    return regions


def src_violations(raw: str, numerals: Sequence[Numeral]) -> list[tuple[int, list[str]]]:
    """Lines with checked numerals but without an accepted ``% src:`` comment."""
    text = texscan.mask_comments(raw)
    index = LineIndex(raw)
    comments = texscan.comments_by_line(raw)
    regions = table_regions(text, index, comments)

    def has_src(line: int) -> bool:
        return bool(SRC.match(comments.get(line, "")))

    def accepted(line: int) -> bool:
        if has_src(line) or has_src(line + 1):
            return True
        inside = [r for r in regions if r.first <= line <= r.last]
        return any(r.table_src for r in inside) or (bool(inside) and has_src(line - 1))

    by_line: dict[int, list[str]] = {}
    for num in numerals:
        by_line.setdefault(num.line, []).append(num.value)
    return [(line, vals) for line, vals in sorted(by_line.items()) if not accepted(line)]


# --------------------------------------------------------------------- ledger

@dataclass(frozen=True)
class LedgerRow:
    fields: dict[str, str]
    fragment: str

    @property
    def file(self) -> str:
        return self.fields["file"]

    @property
    def value(self) -> str:
        return self.fields["value"]


def load_ledger(root: Path) -> tuple[list[LedgerRow], list[str]]:
    rows: list[LedgerRow] = []
    errors: list[str] = []
    for n in range(4, 10):
        rel = f"{LEDGER_DIR}/ch{n}.csv"
        path = root / rel
        if not path.exists():
            continue
        with path.open(encoding="utf-8", newline="") as fh:
            reader = csv.DictReader(fh)
            if reader.fieldnames != FRAGMENT_COLUMNS:
                errors.append(f"{rel}: header must be {','.join(FRAGMENT_COLUMNS)}")
                continue
            for lineno, rec in enumerate(reader, 2):
                if not any((v or "").strip() for v in rec.values()):
                    continue
                fields = {k: (v or "").strip() for k, v in rec.items()}
                if fields["kind"] not in KINDS:
                    errors.append(f"{rel}:{lineno}: kind '{fields['kind']}' is not one of "
                                  + "|".join(KINDS))
                rows.append(LedgerRow(fields, rel))
    return rows, errors


def render_ledger(rows: Sequence[LedgerRow], locations: dict[tuple[str, str], int]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\n")
    writer.writerow(OUTPUT_COLUMNS)
    for row in rows:
        line = locations.get((row.file, row.value))
        loc = f"{row.file}:{line}" if line else NOT_FOUND
        f = row.fields
        writer.writerow([f["value"], f["unit"], loc, f["source"], f["job"], f["kind"],
                         f["tree"], f["note"]])
    return buf.getvalue()


# ----------------------------------------------------------------------- run

@dataclass
class Result:
    errors: list[str]
    warnings: list[str]
    ledger_csv: str
    numerals: int


def run(root: Path, strict: bool = False) -> Result:
    allow = load_allowlist(find_allowlist(root))
    rows, errors = load_ledger(root)
    known = {(r.file, r.value) for r in rows}
    locations: dict[tuple[str, str], int] = {}
    warnings: list[str] = []
    total = 0
    for rel in texscan.chapter_files(root):
        raw = texscan.read_text(root / rel)
        numerals = extract_numerals(raw, allow)
        total += len(numerals)
        for num in numerals:
            locations.setdefault((rel, num.value), num.line)
            if (rel, num.value) not in known:
                errors.append(f"{rel}:{num.line}: numeral '{num.value}' is not in the ledger")
        for line, values in src_violations(raw, numerals):
            errors.append(f"{rel}:{line}: no '% src:' comment for numerals {', '.join(values)}")
    for row in rows:
        if (row.file, row.value) not in locations:
            msg = f"{row.fragment}: value '{row.value}' no longer appears in {row.file}"
            (errors if strict else warnings).append(msg)
    return Result(errors, warnings, render_ledger(rows, locations), total)


def explain() -> str:
    lines = ["Numerals are extracted from the visible text of the Chapter 4-9 files.",
             "Exemptions, in the order applied:"]
    lines += [f"  {i}. {e.key}: {e.doc}" for i, e in enumerate(EXEMPTIONS, 1)]
    return "\n".join(lines)


def main(argv: Optional[Sequence[str]] = None) -> int:
    ap = argparse.ArgumentParser(description="Check Chapter 4-9 numerals against the ledger.")
    ap.add_argument("--root", type=Path, default=texscan.default_root())
    ap.add_argument("--check", action="store_true", help="verify only; write nothing")
    ap.add_argument("--strict", action="store_true",
                    help="treat ledger rows whose value is not found as errors")
    ap.add_argument("--explain", action="store_true", help="list the exemptions and exit")
    args = ap.parse_args(argv)
    if args.explain:
        print(explain())
        print(f"allow-list: {find_allowlist(args.root)}")
        return 0
    result = run(args.root, args.strict)
    target = args.root / OUTPUT
    if args.check:
        current = target.read_text(encoding="utf-8") if target.exists() else None
        if current != result.ledger_csv:
            result.errors.append(f"{OUTPUT} is missing or out of date; run check_numbers.py")
    else:
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(result.ledger_csv, encoding="utf-8")
    for w in result.warnings:
        print(f"warning: {w}")
    for e in result.errors:
        print(f"error: {e}")
    status = "FAIL" if result.errors else "OK"
    print(f"{status}: {result.numerals} numerals checked, {len(result.errors)} errors, "
          f"{len(result.warnings)} warnings")
    return 1 if result.errors else 0


if __name__ == "__main__":
    sys.exit(main())
