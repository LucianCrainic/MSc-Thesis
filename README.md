<p align="center">
  <img src="assets/header.svg" alt="MSc Thesis — quantized LLM inference on HBM-equipped CPUs" width="100%">
</p>

<p align="center">
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-MIT-800020?style=flat-square"></a>
  <img alt="Status" src="https://img.shields.io/badge/status-work%20in%20progress-d57d1c?style=flat-square">
  <img alt="LaTeX" src="https://img.shields.io/badge/LaTeX-sapthesis-008080?style=flat-square&logo=latex&logoColor=white">
  <img alt="Tectonic" src="https://img.shields.io/badge/build-Tectonic-2b5797?style=flat-square">
  <img alt="Invoke" src="https://img.shields.io/badge/tasks-Invoke-3776AB?style=flat-square&logo=python&logoColor=white">
</p>

<p align="center">
  <a href="thesis/"><b>Thesis</b></a> ·
  <a href="slides/"><b>Slides</b></a> ·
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
