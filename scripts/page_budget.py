#!/usr/bin/env python3
"""Compare the pages of each chapter with the page budget of plan v2.

Reads the table-of-contents file of a finished build.  Tectonic keeps it only
with ``--keep-intermediates``:

    cd thesis && tectonic --keep-logs --keep-intermediates --reruns 2 \
        --outdir <dir> thesis.tex
    python3 scripts/page_budget.py --toc <dir>/thesis.toc

The table of contents gives the page on which a chapter starts, so a chapter's
size is the distance to the next chapter in whole pages, blank pages included.
The script fails when the body (Chapters 1-8), Chapters 4-8 together or the
appendices exceed their caps; a single chapter above its own budget is a
warning, since the caps are what the thesis must meet.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

#: Plan v2, section 2 (docs/planning/future-chapters-plan-v2.md).  The former Chapter 8 joined
#: Chapter 6 with its budget less the 2 pages of the dropped concurrency section.
CHAPTER_BUDGET = {"4": 8.5, "5": 5.5, "6": 14.0, "7": 12.0, "8": 4.5}
BODY_CAP = 78
RESULT_CHAPTERS_CAP = 48
APPENDIX_CAP = 8

ENTRY = re.compile(
    r"\\contentsline \{chapter\}\{(?:\\numberline \{(?P<num>[^}]*)\})?(?P<title>.*)\}"
    r"\{(?P<page>\d+)\}\{[^}]*\}%?\s*$"
)


def read_chapters(toc: Path) -> list[tuple[str, str, int]]:
    """Return (number, title, first page) for every chapter-level entry on arabic pages."""
    chapters = []
    for line in toc.read_text(encoding="utf-8").splitlines():
        match = ENTRY.match(line)
        if match:
            chapters.append((match["num"] or "", match["title"], int(match["page"])))
    return chapters


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--toc", type=Path, required=True, help="thesis.toc of a finished build")
    args = parser.parse_args()

    if not args.toc.exists():
        print(f"FAIL: no such file: {args.toc}")
        return 1
    chapters = read_chapters(args.toc)
    if not chapters:
        print(f"FAIL: no chapter entries in {args.toc}")
        return 1

    sizes: dict[str, int] = {}
    warnings = []
    print(f"{'Ch.':<5}{'Start':>6}{'Pages':>7}{'Budget':>8}  Title")
    for (num, title, page), following in zip(chapters, chapters[1:] + [None]):
        if following is None:
            break  # the last entry (bibliography) has no end in the table of contents
        size = following[2] - page
        sizes[num] = size
        budget = CHAPTER_BUDGET.get(num)
        mark = ""
        if budget is not None and size > budget:
            mark = "  over"
            warnings.append(f"chapter {num}: {size} pages against a budget of {budget}")
        print(
            f"{num or '-':<5}{page:>6}{size:>7}{(f'{budget:g}' if budget else ''):>8}  "
            f"{title[:56]}{mark}"
        )

    body = sum(size for num, size in sizes.items() if num.isdigit())
    results = sum(size for num, size in sizes.items() if num in CHAPTER_BUDGET)
    appendices = sum(size for num, size in sizes.items() if num.isalpha())
    errors = []
    for label, value, cap in (
        ("body, Chapters 1-8", body, BODY_CAP),
        ("Chapters 4-8", results, RESULT_CHAPTERS_CAP),
        ("appendices", appendices, APPENDIX_CAP),
    ):
        print(f"{label}: {value} pages (cap {cap})")
        if value > cap:
            errors.append(f"{label}: {value} pages exceed the cap of {cap}")

    for warning in warnings:
        print(f"warning: {warning}")
    for error in errors:
        print(f"error: {error}")
    print("FAIL" if errors else "OK")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
