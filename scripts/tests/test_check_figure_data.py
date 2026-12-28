import subprocess
import sys
import unittest

from support import SCRIPTS, TreeTestCase
import check_figure_data as cfd

CSV = "data/thesis/ch5/rate.csv"
FIG = "thesis/figures/tiers/rate.tex"
HEADER = "# source: hw-bench:results/rate.csv\n# commit: 3865c21\n# kind: measured\n"
CSV_TEXT = HEADER + "cores,rate,sd\n1,16.53,0.002\n2,32.1,0.01\n"


def figure(body: str) -> str:
    return f"% data: {CSV}\n% second head line\n\\begin{{tikzpicture}}\\begin{{axis}}[xmin=0,xmax=60]\n{body}\n\\end{{axis}}\\end{{tikzpicture}}\n"


ADDPLOT = ("\\addplot[thick] table[row sep=\\\\, x=cores, y=rate, y error=sd] {\n"
           " cores rate sd\\\\\n 1 16.53 0.002\\\\\n 2 32.1 0.01\\\\\n};")
READ = ("\\pgfplotstableread[row sep=\\\\]{\n cores rate sd\\\\\n 1 16.53 0.002\\\\\n 2 32.1 0.01\\\\\n}"
        "\\ratedata\n\\addplot table[x=cores,y=rate]{\\ratedata};")
COORDS = "\\addplot coordinates {(1,16.53) +- (0,0.002) (2,32.1) +- (0,0.01)};"


class FigureDataTests(TreeTestCase):
    def check(self, body, csv_text=CSV_TEXT):
        self.write(CSV, csv_text)
        self.write(FIG, figure(body))
        return cfd.run(self.root)

    def test_all_three_inline_forms_match(self):
        for body in (ADDPLOT, READ, COORDS):
            with self.subTest(body=body[:20]):
                errors, checked = self.check(body)
                self.assertEqual((errors, checked), ([], 1))

    def test_csv_value_missing_from_tex(self):
        for body in (ADDPLOT, READ, COORDS):
            with self.subTest(body=body[:20]):
                errors, _ = self.check(body.replace("32.1", "32.2"))
                self.assertEqual(len(errors), 2)
                self.assertTrue(any("CSV value 32.1" in e for e in errors))
                self.assertTrue(any("inline value 32.2" in e for e in errors))

    def test_extra_inline_value_fails(self):
        errors, _ = self.check(ADDPLOT.replace("2 32.1 0.01\\\\", "2 32.1 0.01\\\\\n 3 48 0.1\\\\"))
        self.assertTrue(any("inline value 3 " in e or "inline value 48" in e for e in errors))

    def test_axis_limits_and_ticks_are_not_data(self):
        body = "\\addplot coordinates {(1,16.53) +- (0,0.002) (2,32.1) +- (0,0.01)};\n" \
               "\\draw (0,99) -- (5,77); \\addlegendentry{x 123}"
        self.assertEqual(self.check(body)[0], [])

    def test_tolerance(self):
        errors, _ = self.check(COORDS.replace("16.53", "16.5300000000001"))
        self.assertEqual(errors, [])

    def test_provenance_fields_required(self):
        for field in ("source", "commit", "kind"):
            with self.subTest(field=field):
                text = CSV_TEXT.replace(f"# {field}:", f"# not_{field}:")
                errors, _ = self.check(ADDPLOT, text)
                self.assertEqual(errors, [f"{CSV}: provenance header lacks '{field}:'"])

    def test_missing_csv_and_figures_without_data_comment(self):
        self.write(FIG, figure(ADDPLOT))
        errors, checked = cfd.run(self.root)
        self.assertEqual(checked, 1)
        self.assertIn("does not exist", errors[0])
        self.write("thesis/figures/other.tex", "\\addplot coordinates {(1,2)};")
        self.assertEqual(cfd.run(self.root)[1], 1)

    def test_comment_inside_data_body_is_ignored(self):
        body = ADDPLOT.replace(" 2 32.1", " % 5 999\n 2 32.1")
        self.assertEqual(self.check(body)[0], [])

    def test_cli_exit_codes(self):
        self.check(ADDPLOT)
        cmd = [sys.executable, str(SCRIPTS / "check_figure_data.py"), "--root", str(self.root)]
        self.assertEqual(subprocess.run(cmd, capture_output=True).returncode, 0)
        self.write(CSV, CSV_TEXT.replace("32.1", "40"))
        self.assertEqual(subprocess.run(cmd, capture_output=True).returncode, 1)


if __name__ == "__main__":
    unittest.main()
