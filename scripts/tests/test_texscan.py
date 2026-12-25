import unittest

import support  # noqa: F401  (sets sys.path)
import texscan


class MaskingTests(unittest.TestCase):
    def test_comment_masking_keeps_length_and_escaped_percent(self):
        text = "50\\% sure % gone {\nnext \\\\% also gone\n"
        masked = texscan.mask_comments(text)
        self.assertEqual(len(masked), len(text))
        self.assertIn("50\\% sure", masked)
        self.assertNotIn("gone", masked)
        self.assertIn("next", masked)

    def test_comments_by_line(self):
        text = "a % one\nb\nc %src: x\n"
        self.assertEqual(texscan.comments_by_line(text), {1: " one", 3: "src: x"})


class BraceTests(unittest.TestCase):
    def test_nested_and_escaped_braces(self):
        text = r"{a {b \} c} \{ d}x"
        self.assertEqual(texscan.match_brace(text, 0), len(text) - 2)

    def test_unbalanced(self):
        self.assertEqual(texscan.match_brace("{a {b}", 0), -1)

    def test_bracket_ignores_brackets_inside_braces(self):
        text = "[a{]}b]c"
        self.assertEqual(texscan.match_bracket(text, 0), 6)


class MacroTests(unittest.TestCase):
    def test_arguments_across_lines(self):
        text = "\\phfigure{a}\n  {5cm}{cap {x}}\n {missing\n text} tail"
        (call,) = texscan.find_calls(text, "phfigure", "mmmm")
        self.assertEqual([a.text(text) for a in call.args],
                         ["a", "5cm", "cap {x}", "missing\n text"])
        self.assertEqual(text[call.end:], " tail")

    def test_optional_argument_absent_or_present(self):
        text = "\\phtodo{x} \\phtodo[TAG]{y}"
        first, second = texscan.find_calls(text, "phtodo", "om")
        self.assertIsNone(first.args[0])
        self.assertEqual(second.args[0].text(text), "TAG")

    def test_name_boundary_and_escaped_backslash(self):
        text = "\\tbdx \\\\tbd \\tbd"
        calls = texscan.find_calls(text, "tbd", "o")
        self.assertEqual(len(calls), 1)

    def test_environments_nest(self):
        text = "\\begin{a}1\\begin{a}2\\end{a}3\\end{a}"
        envs = texscan.find_envs(text, "a")
        self.assertEqual(len(envs), 2)
        self.assertEqual(text[envs[0].body_start:envs[0].body_end], "1\\begin{a}2\\end{a}3")

    def test_strip_latex(self):
        self.assertEqual(texscan.strip_latex(r"Run \textbf{1{,}000} \% of~it \\ done"),
                         "Run 1,000 % of it done")


class ChapterFileTests(unittest.TestCase):
    def test_chapter_number(self):
        self.assertEqual(texscan.chapter_number("thesis/chapters/03-engine-design.tex"), 4)
        self.assertEqual(texscan.chapter_number("thesis/chapters/08-conclusion.tex"), 9)
        self.assertEqual(texscan.chapter_number("thesis/chapters/sections/ch6-x.tex"), 6)
        with self.assertRaises(ValueError):
            texscan.chapter_number("thesis/chapters/02-experimental-platform.tex")


if __name__ == "__main__":
    unittest.main()
