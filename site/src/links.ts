import type { IconName } from "./ui/icons";

/** The four repositories of the project. */
export const LINKS: { name: string; what: string; href: string; icon: IconName }[] = [
  { name: "Thesis", what: "Text, figures and this page", icon: "read", href: "https://github.com/LucianCrainic/MSc-Thesis" },
  { name: "TinyLlama.c", what: "The purpose-built engine, in C", icon: "engine", href: "https://github.com/LucianCrainic/TinyLlama.c" },
  { name: "HW Bench", what: "How the hardware was measured", icon: "bandwidth", href: "https://github.com/struggling-student/hw-bench" },
  { name: "Benchmark", what: "LLM inference on HBM and DDR5", icon: "compare", href: "https://github.com/struggling-student/benchmark" },
];
