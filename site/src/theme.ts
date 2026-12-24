/** Light or dark: the reader's choice if there is one, else the system's.  index.html sets it before the first paint. */
export type Theme = "light" | "dark";
const KEY = "theme";
const system = matchMedia("(prefers-color-scheme: dark)");

export const theme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function stored(): string | null {
  // Private windows and blocked storage throw: the choice then lasts for this visit.
  try { return localStorage.getItem(KEY); } catch { return null; }
}

/** Calls `changed` now, and again whenever the reader or the system switches. */
export function watchTheme(changed: (theme: Theme) => void) {
  const apply = (next: Theme) => {
    document.documentElement.dataset.theme = next;
    changed(next);
  };
  system.addEventListener("change", (e) => { if (!stored()) apply(e.matches ? "dark" : "light"); });
  changed(theme());
  return () => {
    const next = theme() === "dark" ? "light" : "dark";
    try { localStorage.setItem(KEY, next); } catch { /* see above */ }
    apply(next);
  };
}
