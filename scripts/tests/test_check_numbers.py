import subprocess
import sys
import unittest

from support import LEDGER_HEADER, SCRIPTS, TreeTestCase, ledger
import check_numbers as cn

CH = "thesis/chapters/sections/ch5-tiers.tex"
ALLOW = cn.load_allowlist(SCRIPTS / "number_allowlist.txt")


def values(raw: str) -> list[str]:
    return [n.value for n in cn.extract_numerals(raw, ALLOW)]


class ExtractionTests(unittest.TestCase):
    def test_separators_signs_units_and_percentages(self):
        self.assertEqual(values(r"rate 1{,}187\,GB/s, gain +10.4\,\% and 55\%"),
                         ["1187", "10.4", "55"])

    def test_thin_space_thousands(self):
        self.assertEqual(values(r"size 12\,345 B"), ["12345"])

    def test_range_is_two_numerals(self):
        self.assertEqual(values(r"from 0.6--2.0\,GB/s"), ["0.6", "2.0"])

    def test_comment_is_exempt(self):
        self.assertEqual(values("text % 77 hidden\n"), [])
        self.assertEqual(values(r"half is 50\% sure"), ["50"])

    def test_reference_and_citation_arguments(self):
        raw = r"\label{sec:a1} \secref{sec:b2} \figref{f3} \tabref{t4} \eqnref{e5} \chapref{c6} " \
              r"\appref{a7} \ref{r8} \eqref{q9} \cite{k10} \citep[p.~11]{k12} \citet{k13}"
        self.assertEqual(values(raw), [])

    def test_input_and_includegraphics(self):
        self.assertEqual(values(r"\input{figures/f1} \includegraphics[width=3cm]{img2}"), [])

    def test_placeholder_options_but_not_todo_text(self):
        self.assertEqual(values(r"\tbd[V12] \phtodo[Q8]{measure 40 cells} and 7 more"), ["7"])

    def test_phfigure_arguments(self):
        raw = r"\phfigure{fig:r1}{5cm}{Caption with 33 bars}{missing run 44}"
        self.assertEqual(values(raw), ["33"])

    def test_lengths_and_layout(self):
        raw = (r"\begin{tabularx}{\linewidth}{Y p{3cm} r}" "\n"
               r"a & b \\[3pt]" "\n"
               r"\end{tabularx}\vspace{2cm}\hspace*{1.5em}\parbox{0.9\linewidth}{x} 4.8cm .88\textwidth")
        self.assertEqual(values(raw), [])

    def test_graphics_environments(self):
        raw = (r"\begin{tikzpicture}\begin{axis}[xmin=0] 1 2 3 \end{axis}\end{tikzpicture}"
               r"\begin{semilogxaxis} 7 \end{semilogxaxis} and 8")
        self.assertEqual(values(raw), ["8"])

    def test_math_constants_and_scripts(self):
        self.assertEqual(values(r"\(2^{30}\) and \(10^9\) and $x_{12}$ and $0$ and $1.5$ and 2"),
                         ["10", "1.5", "2"])
        self.assertEqual(values(r"\begin{equation} 2^{-10} + 1 + 40 \end{equation}"), ["40"])

    def test_years(self):
        self.assertEqual(values("in 2026 and 1999, but 2048 tokens and 1{,}999"), ["2048", "1999"])

    def test_allow_list_names(self):
        raw = (r"Llama~3.1 8B and 70B on Xeon CPU Max 9480 with Q8_0 and \texttt{Q8\_0}, gs64, BF16, "
               r"AVX-512, 2\,MiB pages, 4 KiB, x86-64, \texttt{d4096}, c14, kv80, "
               r"\texttt{3865c21} then plain 4096 and 14")
        self.assertEqual(values(raw), ["4096", "14"])

    def test_allow_list_does_not_eat_inside_numbers(self):
        self.assertEqual(values("12 MiB and 128B"), ["12"])

    def test_colour_mix(self):
        self.assertEqual(values(r"\textcolor{red!70!black}{x 5}"), ["5"])


class SourceRuleTests(unittest.TestCase):
    def lines(self, raw):
        nums = cn.extract_numerals(raw, ALLOW)
        return [line for line, _ in cn.src_violations(raw, nums)]

    def test_same_line_next_line_and_missing(self):
        raw = ("a 11 % src: r:p@c, job 1, measured, tree t\n"
               "b 22\n"
               "% src: r:p@c, job 1, measured, tree t\n"
               "c 33\n"
               "d 44\n")
        self.assertEqual(self.lines(raw), [4, 5])

    def test_table_row_comment_above(self):
        raw = ("\\begin{table}\n\\begin{tabular}{lr}\n"
               "% src: r:p@c, job 1, measured, tree t\n"
               "a & 11 \\\\\n"
               "b & 22 \\\\\n"
               "\\end{tabular}\n\\end{table}\n")
        self.assertEqual(self.lines(raw), [5])

    def test_table_form_covers_whole_table(self):
        raw = ("% src (table): r:p@c, job 1, measured, tree t\n"
               "\\begin{tabular}{lr}\n"
               "a & 11 \\\\\n"
               "b & 22 \\\\\n"
               "\\end{tabular}\n"
               "outside 33\n")
        self.assertEqual(self.lines(raw), [6])

    def test_table_form_above_begin_table_covers_caption(self):
        raw = ("% src (table): r:p@c, job 1, measured, tree t\n"
               "\\begin{table}\n\\begin{tabular}{lr}\na & 11 \\\\\n\\end{tabular}\n"
               "\\caption{Has 22}\n\\end{table}\n")
        self.assertEqual(self.lines(raw), [])

    def test_exempt_numerals_need_no_source(self):
        self.assertEqual(self.lines("\\label{sec:a1} no numbers 2026\n"), [])


class RunTests(TreeTestCase):
    SRC = "% src: r:p@c, job 1, measured, tree t\n"

    def setUp(self):
        super().setUp()
        self.write(CH, "Rate 1{,}187\\,GB/s and 10.4\\,\\%.\n" + self.SRC)

    def result(self, strict=False):
        return cn.run(self.root, strict)

    def test_missing_numeral_fails(self):
        self.write("data/thesis/ledger/ch5.csv", ledger(CH, "1187"))
        errors = self.result().errors
        self.assertEqual(errors, [f"{CH}:1: numeral '10.4' is not in the ledger"])

    def test_complete_ledger_passes_and_records_location(self):
        self.write("data/thesis/ledger/ch5.csv", ledger(CH, "1187", "10.4"))
        result = self.result()
        self.assertEqual(result.errors, [])
        self.assertIn(f"1187,unit,{CH}:1,", result.ledger_csv)
        self.assertTrue(result.ledger_csv.startswith(
            "value,unit,file:line,source,job,kind,tree,note\n"))

    def test_ledger_entry_for_other_file_does_not_count(self):
        self.write("data/thesis/ledger/ch5.csv", ledger("thesis/chapters/other.tex", "1187", "10.4"))
        self.assertEqual(len(self.result().errors), 2)

    def test_not_found_warning_and_strict_error(self):
        self.write("data/thesis/ledger/ch5.csv", ledger(CH, "1187", "10.4", "999"))
        warn = self.result()
        self.assertEqual((warn.errors, len(warn.warnings)), ([], 1))
        self.assertIn("NOT FOUND", warn.ledger_csv)
        strict = self.result(strict=True)
        self.assertEqual((len(strict.errors), strict.warnings), (1, []))

    def test_bad_kind_and_header_are_errors(self):
        self.write("data/thesis/ledger/ch5.csv",
                   LEDGER_HEADER + f"1187,u,{CH},s,j,guessed,t,\n")
        self.assertTrue(any("kind 'guessed'" in e for e in self.result().errors))
        self.write("data/thesis/ledger/ch5.csv", "value,file\n1,x\n")
        self.assertTrue(any("header must be" in e for e in self.result().errors))

    def test_missing_source_comment_reported_with_line(self):
        self.write(CH, "Rate 1{,}187 here.\n\nMore 10.4.\n")
        self.write("data/thesis/ledger/ch5.csv", ledger(CH, "1187", "10.4"))
        errors = self.result().errors
        self.assertEqual([e.split(": ")[0] for e in errors], [f"{CH}:1", f"{CH}:3"])

    def test_figure_files_are_not_scanned(self):
        self.write("thesis/figures/topic/plot.tex", "\\addplot coordinates {(1,2) (3,4)};\n")
        self.write("data/thesis/ledger/ch5.csv", ledger(CH, "1187", "10.4"))
        self.assertEqual(self.result().errors, [])


class CliTests(TreeTestCase):
    def setUp(self):
        super().setUp()
        self.write(CH, "Rate 1{,}187.\n% src: r:p@c, job 1, measured, tree t\n")
        self.write("data/thesis/ledger/ch5.csv", ledger(CH, "1187"))

    def cli(self, *extra):
        return subprocess.run([sys.executable, str(SCRIPTS / "check_numbers.py"),
                               "--root", str(self.root), *extra], capture_output=True, text=True)

    def test_write_then_check(self):
        self.assertEqual(self.cli("--check").returncode, 1)
        self.assertFalse((self.root / "docs/planning/NUMBERS-LEDGER.csv").exists())
        self.assertEqual(self.cli().returncode, 0)
        first = self.read("docs/planning/NUMBERS-LEDGER.csv")
        self.assertEqual(self.cli().returncode, 0)
        self.assertEqual(first, self.read("docs/planning/NUMBERS-LEDGER.csv"))
        self.assertEqual(self.cli("--check").returncode, 0)

    def test_check_detects_stale_output(self):
        self.cli()
        self.write("data/thesis/ledger/ch5.csv", ledger(CH, "1187").replace("unit", "GB/s"))
        self.assertEqual(self.cli("--check").returncode, 1)

    def test_failure_exit_code_and_explain(self):
        self.write(CH, "Rate 1{,}187 and 5.\n% src: r:p@c, job 1, measured, tree t\n")
        proc = self.cli()
        self.assertEqual(proc.returncode, 1)
        self.assertIn("numeral '5'", proc.stdout)
        explain = self.cli("--explain")
        self.assertEqual(explain.returncode, 0)
        for key in ("comments", "references", "phfigure", "lengths", "years", "allow-list"):
            self.assertIn(key, explain.stdout)


if __name__ == "__main__":
    unittest.main()
