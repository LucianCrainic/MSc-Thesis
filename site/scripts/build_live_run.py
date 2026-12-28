"""Build src/data/live-run.json: a text as TinyLlama.c wrote it, with the time of every token.

Two recorded runs of the thesis's main measurements, the 70B model on one Quadrant socket with 8-bit weights, 128 tokens
after a prompt of 128: once from both memories and once from DDR5 alone.  Every request of both runs gives the same
tokens, which this script checks.  The first lines, a chapter heading, are left out, and time starts after them.

    python3 site/scripts/build_live_run.py <raw runs of the Quadrant node> <tokenizer.json of Llama 3.1>

The raw runs are not in this repository.  Only words and times are written, nothing about the machine.
"""

import csv
import json
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
CELLS = SITE.parent / "data" / "thesis" / "campaign" / "cells.csv"
OUT = SITE / "src" / "data" / "live-run.json"
RUNS = {"both": "hybrid", "ddr": "ddr"}
FIRST = "The"


def byte_table():
    """The printable characters that stand for bytes in the vocabulary of a GPT-2 style tokenizer."""
    plain = [*range(33, 127), *range(161, 173), *range(174, 256)]
    others = [b for b in range(256) if b not in plain]
    return {chr(b): b for b in plain} | {chr(256 + i): b for i, b in enumerate(others)}


def main():
    raw, tokenizer = Path(sys.argv[1]), Path(sys.argv[2])
    words = {i: w for w, i in json.loads(tokenizer.read_text())["model"]["vocab"].items()}
    table = byte_table()
    rows = csv.DictReader(line for line in CELLS.read_text().splitlines() if not line.startswith("#"))
    rates = {r["tier"]: float(r["decode"]) for r in rows
             if (r["node"], r["engine"], r["model"], r["weights"], r["sockets"], r["prompt"], r["output"], r["in_plan"])
             == ("quadrant", "TinyLlama.c", "70B", "q8", "1", "128", "128", "1")}
    texts, runs = set(), {}
    for name, tier in RUNS.items():
        [run] = raw.glob(f"tinyllama_llama-3.1-70b_q8_{tier}-1s_decode-128x128_*")
        requests = [json.loads(line) for line in (run / "requests.jsonl").read_text().splitlines()]
        texts |= {tuple(r["token_ids"]) for r in requests}

        def rate(r):
            t = r["t_token_ns"]
            return (len(t) - 1) / ((t[-1] - t[0]) / 1e9)
        # The measured request closest to the median that the thesis prints.
        chosen = min((r for r in requests if r["kind"] == "measured"), key=lambda r: abs(rate(r) - rates[tier]))
        if abs(rate(chosen) / rates[tier] - 1) > 0.01:
            sys.exit(f"{run.name}: {rate(chosen):.2f} tokens/s, but the thesis has {rates[tier]:.2f}")
        runs[name] = {"tokensPerSecond": round(rates[tier], 4), "times": chosen["t_token_ns"], "src": run.name}
    if len(texts) != 1:
        sys.exit(f"the requests give {len(texts)} different texts")
    pieces = [bytes(table[c] for c in words[i]).decode() for i in texts.pop()]
    start = next(i for i, p in enumerate(pieces) if p == FIRST)
    for run in runs.values():
        run["times"] = [round((t - run["times"][start]) / 1e9, 3) for t in run["times"][start:]]
    about = "A text written by the engine, and the second at which each token appeared. Written by scripts/build_live_run.py."
    OUT.write_text(json.dumps({"about": about, "pieces": pieces[start:], "runs": runs}, ensure_ascii=False) + "\n")
    print(f"{len(pieces) - start} tokens written to {OUT}")


if __name__ == "__main__":
    main()
