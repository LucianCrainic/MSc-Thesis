#!/usr/bin/env python3
"""Generate docs/planning/TODO-REGISTER.md from the placeholders of Chapters 4-9.

Usage: python3 scripts/todo_register.py [--root DIR] [--check]
"""
from __future__ import annotations

import argparse
import re
import sys
from collections import Counter
from dataclasses import dataclass
from pathlib import Path
from typing import Optional, Sequence

import texscan
from texscan import Call, Env, LineIndex

OUTPUT = "docs/planning/TODO-REGISTER.md"
COMMAND = "python3 scripts/todo_register.py"
MAX_TEXT = 160
TABLE_ENVS = ("table", "table*", "longtable")
META_KEYS = ("id", "block", "blocker", "source")
DASH = "\u2014"


@dataclass(frozen=True)
class Row:
    id: str
    file: str
    line: int
    tag: str
    missing: str
    block: str
    blocker: str
    source: str
    chapter: int
    items: int = 1


# ------------------------------------------------------------------ metadata

def parse_metadata(comment: Optional[str]) -> dict[str, str]:
    """Parse the text of a ``% ph: id=...; block=...`` comment (empty if none)."""
    if comment is None:
        return {}
    m = re.match(r"\s*ph:\s*(.*)$", comment)
    if not m:
        return {}
    pieces = re.split(r";\s*(?=(?:" + "|".join(META_KEYS) + r")=)", m.group(1))
    meta = {}
    for piece in pieces:
        key, sep, value = piece.partition("=")
        if sep and key.strip() in META_KEYS:
            meta[key.strip()] = value.strip()
    return meta


def truncate(text: str, limit: int = MAX_TEXT) -> str:
    return text if len(text) <= limit else text[:limit - 3].rstrip() + "..."


# --------------------------------------------------------------------- scan

class FileScan:
    """Placeholders of one chapter file."""

    def __init__(self, root: Path, rel: str) -> None:
        raw = texscan.read_text(root / rel)
        self.rel = rel
        self.chapter = texscan.chapter_number(rel)
        self.text = texscan.mask_comments(raw)
        self.index = LineIndex(raw)
        self.comments = texscan.comments_by_line(raw)
        self.tables = [e for n in TABLE_ENVS for e in texscan.find_envs(self.text, n)]

    def meta_above(self, line: int) -> dict[str, str]:
        return parse_metadata(self.comments.get(line - 1))

    def table_of(self, pos: int) -> Optional[Env]:
        inside = [e for e in self.tables if e.begin <= pos < e.end]
        return min(inside, key=lambda e: e.end - e.begin) if inside else None

    def table_label(self, env: Env) -> str:
        body = self.text[env.body_start:env.body_end]
        labels = [a.text(body).strip()
                  for c in texscan.find_calls(body, "label", "m") for a in c.args if a]
        preferred = [lab for lab in labels if lab.startswith("tab:")]
        found = (preferred or labels or [""])[0]
        return found or f"table@L{self.index.line(env.begin)}"


def phtodo_rows(scan: FileScan) -> list[Row]:
    rows = []
    for n, call in enumerate(texscan.find_calls(scan.text, "phtodo", "om"), 1):
        if is_definition(scan.text, call):
            continue
        opt, body = call.args
        line = scan.index.line(call.start)
        meta = scan.meta_above(line)
        tag = opt.text(scan.text).strip() if opt else ""
        text = texscan.strip_latex(body.text(scan.text)) if body else ""
        rows.append(Row(meta.get("id", f"TODO-{scan.chapter}-{n}"), scan.rel, line,
                        tag or DASH, truncate(text), meta.get("block", ""),
                        meta.get("blocker", ""), meta.get("source", ""), scan.chapter))
    return rows


def phfigure_rows(scan: FileScan) -> list[Row]:
    rows = []
    for call in texscan.find_calls(scan.text, "phfigure", "mmmm"):
        if is_definition(scan.text, call):
            continue
        label, _, _, missing = call.args
        line = scan.index.line(call.start)
        meta = scan.meta_above(line)
        label_text = label.text(scan.text).strip() if label else ""
        what = texscan.strip_latex(missing.text(scan.text)) if missing else ""
        rows.append(Row(meta.get("id", label_text), scan.rel, line, "FIG", truncate(what),
                        meta.get("block", ""), meta.get("blocker", ""),
                        meta.get("source", ""), scan.chapter))
    return rows


def is_definition(text: str, call: Call) -> bool:
    """True for ``\\newcommand{\\phtodo}``-style occurrences."""
    return re.search(r"\\(?:re)?newcommand\s*\{?\s*$", text[max(0, call.start - 30):call.start]) is not None


def group_cells(scan: FileScan, name: str, tag: str) -> list[Row]:
    """Rows for ``\\tbd`` (tag DATA) or ``\\interim`` (tag RUN), grouped."""
    spec = "o" if name == "tbd" else "m"
    groups: dict[tuple[Optional[int], str], list[Call]] = {}
    for call in texscan.find_calls(scan.text, name, spec):
        if is_definition(scan.text, call):
            continue
        table = scan.table_of(call.start)
        block = ""
        if name == "tbd" and call.args[0]:
            block = call.args[0].text(scan.text).strip()
        groups.setdefault((table.begin if table else None, block), []).append(call)
    rows = []
    for (table_begin, block), calls in groups.items():
        rows.append(group_row(scan, name, tag, table_begin, block, calls))
    return rows


def group_row(scan: FileScan, name: str, tag: str, table_begin: Optional[int],
              block: str, calls: list[Call]) -> Row:
    first = scan.index.line(calls[0].start)
    last = scan.index.line(calls[-1].start)
    span = f"line {first}" if first == last else f"lines {first}-{last}"
    count = len(calls)
    if table_begin is not None:
        env = next(e for e in scan.tables if e.begin == table_begin)
        base_line = scan.index.line(env.begin)
        meta = scan.meta_above(base_line)
        base = meta.get("id") or scan.table_label(env)
        where = f"table {scan.table_label(env)}"
    else:
        meta = scan.meta_above(first)
        stem = Path(scan.rel).stem
        base = meta.get("id") or f"TBD-{stem}"
        where = "outside tables"
    if name == "tbd":
        ident = f"{base}:{block}" if block else base
        what = f"{count} cells marked TBD in {where} ({span})"
    else:
        ident = f"{base}:run"
        what = f"{count} interim values in {where} ({span}): measured on an older tree; rerun pending"
    return Row(ident, scan.rel, first, tag, what, meta.get("block", block),
               meta.get("blocker", ""), meta.get("source", ""), scan.chapter, count)


def collect_rows(root: Path) -> list[Row]:
    rows: list[Row] = []
    for rel in texscan.chapter_files(root):
        scan = FileScan(root, rel)
        file_rows = (phtodo_rows(scan) + phfigure_rows(scan)
                     + group_cells(scan, "tbd", "DATA") + group_cells(scan, "interim", "RUN"))
        rows.extend(sorted(file_rows, key=lambda r: r.line))
    return rows


# -------------------------------------------------------------------- output

def cell(text: str) -> str:
    return text.replace("|", "\\|").replace("\n", " ") if text else DASH


def totals(rows: Sequence[Row]) -> list[str]:
    by_tag: Counter[str] = Counter()
    items: Counter[str] = Counter()
    by_chapter: Counter[int] = Counter()
    for r in rows:
        by_tag[r.tag] += 1
        items[r.tag] += r.items
        by_chapter[r.chapter] += 1
    lines = ["| Tag | Rows | Items |", "| --- | --- | --- |"]
    lines += [f"| {t} | {by_tag[t]} | {items[t]} |" for t in sorted(by_tag)]
    lines += ["", "| Chapter | Rows |", "| --- | --- |"]
    lines += [f"| {c} | {by_chapter[c]} |" for c in sorted(by_chapter)]
    return lines


def render(rows: Sequence[Row]) -> str:
    head = [
        "<!-- Generated by scripts/todo_register.py. Do not edit by hand. -->",
        "# TODO register, Chapters 4-9",
        "",
        f"Generated with `{COMMAND}`; verified with `{COMMAND} --check`.",
        "",
        f"{len(rows)} rows. Items counts individual cells or values for DATA and RUN rows.",
        "",
    ]
    table = ["", "| id | file:line | tag | what is missing | plan block | blocker | data source |",
             "| --- | --- | --- | --- | --- | --- | --- |"]
    for r in rows:
        table.append("| " + " | ".join(cell(x) for x in (
            r.id, f"{r.file}:{r.line}", r.tag, r.missing, r.block, r.blocker, r.source)) + " |")
    return "\n".join(head + totals(rows) + table) + "\n"


def main(argv: Optional[Sequence[str]] = None) -> int:
    ap = argparse.ArgumentParser(description="Generate the TODO register for Chapters 4-9.")
    ap.add_argument("--root", type=Path, default=texscan.default_root())
    ap.add_argument("--check", action="store_true",
                    help="exit 1 if the register on disk differs from the generated one")
    args = ap.parse_args(argv)
    rows = collect_rows(args.root)
    content = render(rows)
    target = args.root / OUTPUT
    if args.check:
        current = target.read_text(encoding="utf-8") if target.exists() else None
        if current != content:
            print(f"FAIL: {OUTPUT} is missing or out of date; run `{COMMAND}`")
            return 1
        print(f"OK: {OUTPUT} is up to date ({len(rows)} rows)")
        return 0
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content, encoding="utf-8")
    tags = Counter(r.tag for r in rows)
    print(f"wrote {OUTPUT}: {len(rows)} rows ("
          + ", ".join(f"{t} {n}" for t, n in sorted(tags.items())) + ")")
    return 0


if __name__ == "__main__":
    sys.exit(main())
