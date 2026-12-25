"""TeX scanning helpers shared by the thesis check scripts.

All helpers work on plain strings.  Comment masking and blanking keep the
length of the text, so offsets found in a masked copy are valid in the
original and line numbers can be derived from the original text.
"""
from __future__ import annotations

import bisect
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable, Optional, Sequence

Span = tuple[int, int]

CHAPTER_GLOBS = (
    "thesis/chapters/0[3-8]-*.tex",
    "thesis/chapters/sections/ch[4-9]-*.tex",
)


# ---------------------------------------------------------------- repository

def default_root() -> Path:
    """Repository root: the parent of the directory holding this module."""
    return Path(__file__).resolve().parent.parent


def chapter_number(rel: str) -> int:
    """Chapter (4-9) a repository-relative chapter file belongs to."""
    path = Path(rel)
    match = re.match(r"ch([4-9])-", path.name)
    if match and path.parent.name == "sections":
        return int(match.group(1))
    match = re.match(r"0([3-8])-", path.name)
    if match:
        return int(match.group(1)) + 1
    raise ValueError(f"not a Chapter 4-9 file: {rel}")


def chapter_files(root: Path) -> list[str]:
    """Repository-relative paths of the Chapter 4-9 files, in document order."""
    found: set[str] = set()
    for pattern in CHAPTER_GLOBS:
        for path in root.glob(pattern):
            if path.is_file():
                found.add(path.relative_to(root).as_posix())

    def key(rel: str) -> tuple[int, int, str]:
        return (chapter_number(rel), 1 if "/sections/" in rel else 0, rel)

    return sorted(found, key=key)


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8")


# ------------------------------------------------------------------ comments

def mask_comments(text: str) -> str:
    """Blank every comment (unescaped ``%`` to end of line); length is kept."""
    out = list(text)
    i, n = 0, len(text)
    while i < n:
        c = text[i]
        if c == "\\":
            i += 2
        elif c == "%":
            j = text.find("\n", i)
            j = n if j < 0 else j
            for k in range(i, j):
                out[k] = " "
            i = j
        else:
            i += 1
    return "".join(out)


def comments_by_line(text: str) -> dict[int, str]:
    """Comment text (after the ``%``) for each 1-based line that has one."""
    result: dict[int, str] = {}
    line, i, n = 1, 0, len(text)
    while i < n:
        c = text[i]
        if c == "\n":
            line += 1
            i += 1
        elif c == "\\":
            if text[i + 1:i + 2] == "\n":
                line += 1
            i += 2
        elif c == "%":
            j = text.find("\n", i)
            j = n if j < 0 else j
            result[line] = text[i + 1:j]
            i = j
        else:
            i += 1
    return result


class LineIndex:
    """Maps character offsets to 1-based line numbers."""

    def __init__(self, text: str) -> None:
        self._starts = [0] + [m.end() for m in re.finditer("\n", text)]

    def line(self, pos: int) -> int:
        return bisect.bisect_right(self._starts, pos)


# ------------------------------------------------------------------- braces

def is_escaped(text: str, pos: int) -> bool:
    """True when the character at ``pos`` is preceded by an odd backslash run."""
    count = 0
    while pos - count - 1 >= 0 and text[pos - count - 1] == "\\":
        count += 1
    return count % 2 == 1


def skip_ws(text: str, pos: int) -> int:
    while pos < len(text) and text[pos].isspace():
        pos += 1
    return pos


def match_brace(text: str, open_pos: int) -> int:
    """Index of the ``}`` closing the ``{`` at ``open_pos``; -1 if unbalanced."""
    depth, i, n = 0, open_pos, len(text)
    while i < n:
        c = text[i]
        if c == "\\":
            i += 2
            continue
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0:
                return i
        i += 1
    return -1


def match_bracket(text: str, open_pos: int) -> int:
    """Index of the ``]`` closing the ``[`` at ``open_pos`` (braces are opaque)."""
    brackets = braces = 0
    i, n = open_pos, len(text)
    while i < n:
        c = text[i]
        if c == "\\":
            i += 2
            continue
        if c == "{":
            braces += 1
        elif c == "}":
            braces -= 1
            if braces < 0:
                return -1
        elif braces == 0 and c == "[":
            brackets += 1
        elif braces == 0 and c == "]":
            brackets -= 1
            if brackets == 0:
                return i
        i += 1
    return -1


# ------------------------------------------------------------------- macros

@dataclass(frozen=True)
class Arg:
    """A delimited argument: ``open``/``close`` are the delimiter offsets."""

    open: int
    close: int
    optional: bool

    @property
    def span(self) -> Span:
        return (self.open, self.close + 1)

    @property
    def content_span(self) -> Span:
        return (self.open + 1, self.close)

    def text(self, src: str) -> str:
        return src[self.open + 1:self.close]


@dataclass(frozen=True)
class Call:
    name: str
    start: int
    end: int
    args: tuple[Optional[Arg], ...]


def parse_args(text: str, pos: int, spec: str) -> tuple[list[Optional[Arg]], int]:
    """Parse arguments after a macro name; ``spec`` uses 'o' (optional) and 'm'."""
    args: list[Optional[Arg]] = []
    i = pos
    for kind in spec:
        j = skip_ws(text, i)
        if kind == "o":
            close = match_bracket(text, j) if text[j:j + 1] == "[" else -1
            if close >= 0:
                args.append(Arg(j, close, True))
                i = close + 1
            else:
                args.append(None)
        else:
            close = match_brace(text, j) if text[j:j + 1] == "{" else -1
            if close < 0:
                break
            args.append(Arg(j, close, False))
            i = close + 1
    args.extend([None] * (len(spec) - len(args)))
    return args, i


def find_calls(text: str, name_pattern: str, spec: str) -> list[Call]:
    """All calls of the macro whose name matches ``name_pattern`` (a regex)."""
    rx = re.compile(r"\\(?:" + name_pattern + r")(?![A-Za-z@])")
    calls = []
    for m in rx.finditer(text):
        if is_escaped(text, m.start()):
            continue
        args, end = parse_args(text, m.end(), spec)
        calls.append(Call(m.group(0)[1:], m.start(), end, tuple(args)))
    return calls


@dataclass(frozen=True)
class Env:
    name: str
    begin: int
    body_start: int
    body_end: int
    end: int


def find_envs(text: str, name: str) -> list[Env]:
    """All ``\\begin{name}...\\end{name}`` blocks, nesting of equal names handled."""
    n = re.escape(name)
    begin_rx = re.compile(r"\\begin\s*\{" + n + r"\}")
    end_rx = re.compile(r"\\end\s*\{" + n + r"\}")
    events = [(m.start(), m.end(), True) for m in begin_rx.finditer(text)]
    events += [(m.start(), m.end(), False) for m in end_rx.finditer(text)]
    events.sort()
    stack: list[tuple[int, int]] = []
    envs = []
    for start, end, is_begin in events:
        if is_begin:
            stack.append((start, end))
        elif stack:
            b_start, b_end = stack.pop()
            envs.append(Env(name, b_start, b_end, start, end))
    return sorted(envs, key=lambda e: e.begin)


def blank(text: str, spans: Iterable[Span]) -> str:
    """Replace the given spans by spaces (newlines kept); length is kept."""
    out = list(text)
    for start, end in spans:
        for k in range(max(start, 0), min(end, len(out))):
            if out[k] != "\n":
                out[k] = " "
    return "".join(out)


def in_spans(pos: int, spans: Sequence[Span]) -> bool:
    return any(a <= pos < b for a, b in spans)


# ------------------------------------------------------------ plain text

def strip_latex(latex: str) -> str:
    """Rough plain-text rendering of a LaTeX fragment (for report cells)."""
    s = latex.replace("{,}", ",")
    s = re.sub(r"\\\\(\[[^\]]*\])?", " ", s)
    s = re.sub(r"\\[()\[\]]", "", s)
    s = re.sub(r"\\([%&_#$])", r"\1", s)
    s = re.sub(r"\\[,;: ]|~", " ", s)
    s = re.sub(r"\\[A-Za-z]+\*?", "", s)
    s = re.sub(r"[{}$]", "", s)
    return re.sub(r"\s+", " ", s).strip()
