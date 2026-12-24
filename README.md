<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/header-dark.svg">
    <img src="assets/header.svg" alt="Memory-Tier-Aware LLM Inference on HBM-Equipped CPUs: Characterisation, Placement and a Purpose-Built Engine. MSc thesis by Lucian Dorin Crainic, Sapienza University of Rome." width="100%">
  </picture>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="assets/badges/license.svg" height="30"></a>
  <img alt="Status: work in progress" src="assets/badges/status.svg" height="30">
  <img alt="LaTeX: sapthesis" src="assets/badges/latex.svg" height="30">
  <img alt="Build: Tectonic" src="assets/badges/tectonic.svg" height="30">
  <img alt="Tasks: Invoke" src="assets/badges/invoke.svg" height="30">
</p>

<p align="center">
  <a href="https://github.com/LucianCrainic/TinyLlama.c"><img alt="Engine: TinyLlama.c" src="assets/badges/tinyllama.svg" height="30"></a>
  <a href="https://github.com/struggling-student/hw-bench"><img alt="Hardware: HW Bench" src="assets/badges/hw-bench.svg" height="30"></a>
  <a href="https://github.com/struggling-student/benchmark"><img alt="Inference: Benchmark" src="assets/badges/benchmark.svg" height="30"></a>
</p>

<p align="center">
  <a href="thesis/"><b>Thesis</b></a> ·
  <a href="slides/"><b>Slides</b></a> ·
  <a href="https://luciancrainic.github.io/MSc-Thesis/"><b>Interactive model</b></a> ·
  <a href="bibliography/references.bib"><b>Bibliography</b></a>
</p>

---

## What this thesis argues

> [!NOTE]
> **Work in progress.** This section is deliberately empty until the
> experimental phase produces results. Writing the argument here before
> measuring it would be stating a conclusion the work has not yet earned.

**To do**

- [ ] State the argument, once there is a measured result to state it from
- [ ] Summarise the final research questions and what each one settled
- [ ] Record the headline numbers and where they sit against related work

The theoretical background, platform description and provisional
methodology live in the [`thesis/`](thesis/thesis.tex).

## Building

Requires [Tectonic](https://tectonic-typesetting.github.io/) and
[Invoke](https://www.pyinvoke.org/):

```bash
brew install tectonic && pip install -r requirements.txt
```

Then, from the repository root:

| Command | Builds |
|---|---|
| `inv thesis` | `build/thesis.pdf` — the thesis |
| `inv slides` | `build/slides.pdf` — the defence deck |
| `inv all` | Both of the above |
| `inv list` | Lists every buildable document |
| `inv clean` | Removes `build/` |

Add `--open-pdf` to any single-document task to open the result on success, and
every PDF lands in `build/`; nothing is ever written back into the source tree.

## License

[MIT](LICENSE) © Lucian D. Crainic
