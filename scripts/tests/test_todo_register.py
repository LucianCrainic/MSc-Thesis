import subprocess
import sys
import unittest

from support import SCRIPTS, TreeTestCase
import todo_register

CH4 = "thesis/chapters/03-engine-design.tex"
SEC4 = "thesis/chapters/sections/ch4-requirements.tex"
SEC6 = "thesis/chapters/sections/ch6-placement.tex"

CHAPTER4 = r"""\chapter{Engine}\label{chap:engine-design}
% \phtodo{commented out}
Prose with 50\% and \phtodo[SKEL]{Write the {nested \textbf{braces}} paragraph.}
% ph: id=F4.1; block=V1,Q8; blocker=node time; source=K:xengine
\phfigure{fig:roofline}{5cm}{Caption
  text}{Roofline of
  the engine}
\phtodo{Second item without a tag.}
"""

SECTION4 = r"""\section{Requirements}
% ph: id=T4.2; block=Q8; source=hw-bench
\begin{table}[htbp]
\begin{tabular}{lr}
a & \tbd[V1] \\
b & \tbd[V1] \\
c & \tbd[V2] \\
d & \interim{1.5} \\
e & \interim{2.5} \\
\end{tabular}
\caption{Cells.}\label{tab:cells}
\end{table}
\begin{table}\begin{tabular}{l}
x & \tbd \\
\end{tabular}\caption{B}\label{tab:other}\end{table}
Loose \tbd[V9] and \tbd[V9].
"""


class RegisterTests(TreeTestCase):
    def setUp(self):
        super().setUp()
        self.write(CH4, CHAPTER4)
        self.write(SEC4, SECTION4)
        self.rows = todo_register.collect_rows(self.root)
        self.by_id = {r.id: r for r in self.rows}

    def test_phtodo_nested_braces_tag_and_generated_id(self):
        row = self.by_id["TODO-4-1"]
        self.assertEqual(row.tag, "SKEL")
        self.assertEqual(row.missing, "Write the nested braces paragraph.")
        self.assertEqual(row.line, 3)
        self.assertEqual(self.by_id["TODO-4-2"].tag, "\u2014")

    def test_commented_placeholder_is_ignored(self):
        self.assertEqual(sum(1 for r in self.rows if r.tag == "SKEL"), 1)
        self.assertNotIn("commented out", " ".join(r.missing for r in self.rows))

    def test_multiline_phfigure_with_metadata(self):
        row = self.by_id["F4.1"]
        self.assertEqual((row.tag, row.line), ("FIG", 5))
        self.assertEqual(row.missing, "Roofline of the engine")
        self.assertEqual((row.block, row.blocker, row.source), ("V1,Q8", "node time", "K:xengine"))

    def test_tbd_grouped_by_table_and_block(self):
        v1 = self.by_id["T4.2:V1"]
        self.assertEqual((v1.tag, v1.items, v1.line), ("DATA", 2, 5))
        self.assertIn("2 cells", v1.missing)
        self.assertIn("lines 5-6", v1.missing)
        self.assertEqual(self.by_id["T4.2:V2"].items, 1)
        self.assertEqual(self.by_id["T4.2:V1"].block, "Q8")
        self.assertEqual(self.by_id["tab:other"].items, 1)

    def test_tbd_outside_table_grouped_per_file_and_block(self):
        row = self.by_id["TBD-ch4-requirements:V9"]
        self.assertEqual(row.items, 2)
        self.assertEqual(row.block, "V9")

    def test_interim_one_row_per_table(self):
        row = self.by_id["T4.2:run"]
        self.assertEqual((row.tag, row.items), ("RUN", 2))
        self.assertIn("measured on an older tree; rerun pending", row.missing)

    def test_order_follows_file_then_line(self):
        files = [r.file for r in self.rows]
        self.assertEqual(files, sorted(files, key=[CH4, SEC4].index))
        lines = [r.line for r in self.rows if r.file == CH4]
        self.assertEqual(lines, sorted(lines))

    def test_chapter_files_of_other_chapters_are_not_scanned(self):
        self.write("thesis/chapters/02-experimental-platform.tex", r"\phtodo{ch3}")
        self.write(SEC6, r"\phtodo{ch6}")
        ids = [r.missing for r in todo_register.collect_rows(self.root)]
        self.assertIn("ch6", ids)
        self.assertNotIn("ch3", ids)

    def test_truncation_and_pipe_escaping(self):
        self.write(CH4, "\\phtodo{" + "x" * 300 + " | pipe}")
        row = [r for r in todo_register.collect_rows(self.root) if r.file == CH4][0]
        self.assertEqual(len(row.missing), 160)
        self.assertTrue(row.missing.endswith("..."))
        self.assertEqual(todo_register.cell("a | b"), "a \\| b")


class CheckModeTests(TreeTestCase):
    def setUp(self):
        super().setUp()
        self.write(CH4, CHAPTER4)
        self.write(SEC4, SECTION4)

    def run_cli(self, *extra):
        return subprocess.run([sys.executable, str(SCRIPTS / "todo_register.py"),
                               "--root", str(self.root), *extra],
                              capture_output=True, text=True)

    def test_output_is_deterministic_and_check_passes(self):
        self.assertEqual(self.run_cli().returncode, 0)
        first = self.read("docs/planning/TODO-REGISTER.md")
        self.assertEqual(self.run_cli().returncode, 0)
        self.assertEqual(first, self.read("docs/planning/TODO-REGISTER.md"))
        self.assertEqual(self.run_cli("--check").returncode, 0)

    def test_check_fails_when_missing_or_stale(self):
        self.assertEqual(self.run_cli("--check").returncode, 1)
        self.run_cli()
        self.write(CH4, CHAPTER4 + "\\phtodo{one more}\n")
        self.assertEqual(self.run_cli("--check").returncode, 1)

    def test_header_has_totals_and_columns(self):
        self.run_cli()
        text = self.read("docs/planning/TODO-REGISTER.md")
        self.assertIn("| id | file:line | tag | what is missing | plan block | blocker | data source |", text)
        self.assertIn("| DATA | 4 | 6 |", text)
        self.assertIn("| 4 | ", text)


if __name__ == "__main__":
    unittest.main()
