"""Shared helpers for the script tests: fixture trees and module import."""
from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent.parent
if str(SCRIPTS) not in sys.path:
    sys.path.insert(0, str(SCRIPTS))

LEDGER_HEADER = "value,unit,file,source,job,kind,tree,note\n"


class TreeTestCase(unittest.TestCase):
    """Test case with a temporary repository root and a file-writing helper."""

    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.root = Path(self._tmp.name)

    def write(self, rel: str, content: str) -> Path:
        path = self.root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
        return path

    def read(self, rel: str) -> str:
        return (self.root / rel).read_text(encoding="utf-8")


def ledger(file: str, *values: str, kind: str = "measured") -> str:
    """Ledger fragment text with one row per value for ``file``."""
    rows = "".join(f"{v},unit,{file},repo:path@abc,job 1,{kind},tree1,\n" for v in values)
    return LEDGER_HEADER + rows
