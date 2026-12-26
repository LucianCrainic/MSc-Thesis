/** Line chart on a logarithmic x axis, with a crosshair that reads every series. */
import { whole } from "../data";
import type { Capacity, Chart } from "../view";
import { h, svg } from "./dom";

const W = 360;
const H = 190;
const PAD = { left: 34, right: 12, top: 12, bottom: 34 };

export function lineChart(chart: Chart) {
  const xs = chart.series[0].points.map(([x]) => x);
  const lo = Math.log2(xs[0]);
  const hi = Math.log2(xs[xs.length - 1]);
  const px = (x: number) => PAD.left + ((Math.log2(x) - lo) / (hi - lo)) * (W - PAD.left - PAD.right);
  const py = (y: number) => H - PAD.bottom - (y / chart.y.max) * (H - PAD.top - PAD.bottom);

  const plot = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `${chart.title}. The values are in the table below.` });
  for (let y = 0; y <= chart.y.max; y += chart.y.step) {
    plot.append(
      svg("line", { class: y ? "grid" : "axis", x1: PAD.left, x2: W - PAD.right, y1: py(y), y2: py(y) }),
      svg("text", { x: PAD.left - 6, y: py(y) + 4, "text-anchor": "end" }, String(y)),
    );
  }
  for (const x of chart.x.ticks) {
    plot.append(svg("text", { x: px(x), y: H - PAD.bottom + 16, "text-anchor": "middle" }, String(x)));
  }
  plot.append(svg("text", { x: W - PAD.right, y: H - 3, "text-anchor": "end" }, chart.x.label));

  if (chart.reference) {
    const { value, label } = chart.reference;
    plot.append(
      svg("line", { class: "reference", x1: PAD.left, x2: W - PAD.right, y1: py(value), y2: py(value) }),
      svg("text", { class: "reference-label", x: W - PAD.right, y: py(value) - 6, "text-anchor": "end" }, label),
    );
  }
  const cursor = svg("line", { class: "cursor", y1: PAD.top, y2: H - PAD.bottom });
  plot.append(cursor);
  for (const s of chart.series) {
    plot.append(svg("polyline", {
      class: `line tone-${s.tone}`, points: s.points.map(([x, y]) => `${px(x)},${py(y)}`).join(" "),
    }));
  }
  const dots = chart.series.map((s) => {
    const dot = svg("circle", { class: `dot tone-${s.tone}`, r: 5 });
    plot.append(dot);
    return dot;
  });

  const reading = h("p", { class: "chart-reading" });
  const read = (x: number) => {
    cursor.setAttribute("x1", String(px(x)));
    cursor.setAttribute("x2", String(px(x)));
    const parts = chart.series.map((s, i) => {
      const y = s.points.find(([p]) => p === x)![1];
      dots[i].setAttribute("cx", String(px(x)));
      dots[i].setAttribute("cy", String(py(y)));
      return h("span", {}, h("i", { class: `key tone-${s.tone}` }), `${s.name} `, h("b", {}, whole(y)));
    });
    reading.replaceChildren(h("span", {}, `${x} ${chart.x.label === "Cores" ? (x === 1 ? "core" : "cores") : chart.x.label}`), ...parts);
  };
  const rest = chart.marker ?? xs[xs.length - 1];
  read(rest);
  plot.addEventListener("pointermove", (e) => {
    const box = plot.getBoundingClientRect();
    const at = (((e as PointerEvent).clientX - box.left) / box.width) * W;
    read(xs.reduce((best, x) => (Math.abs(px(x) - at) < Math.abs(px(best) - at) ? x : best)));
  });
  plot.addEventListener("pointerleave", () => read(rest));

  return h("figure", { class: "chart" }, h("figcaption", {}, chart.title, h("small", {}, chart.y.label)), reading, plot,
    h("div", { class: "unseen" }, chartTable(chart)));
}

/** The curve in numbers, for screen readers. */
function chartTable(chart: Chart) {
  return dataTable(
    [chart.x.label, ...chart.series.map((s) => `${s.name}, ${chart.y.label}`)],
    chart.series[0].points.map(([x], i) => [String(x), ...chart.series.map((s) => whole(s.points[i][1]))]),
  );
}

export function dataTable(head: string[], rows: string[][]) {
  return h("table", {},
    h("thead", {}, h("tr", {}, ...head.map((c) => h("th", { scope: "col" }, c)))),
    h("tbody", {}, ...rows.map(([first, ...rest]) =>
      h("tr", {}, h("th", { scope: "row" }, first), ...rest.map((c) => h("td", { class: /\d/.test(c) ? undefined : "absent" }, c))))),
  );
}

/** What each memory holds, as a filled bar with its parts named underneath. */
export function capacityBars(memories: Capacity[]) {
  return h("div", { class: "capacity" }, ...memories.map((m) => {
    const scale = Math.max(m.limit, m.used);
    return h("figure", { class: `tone-${m.tone}${m.over ? " over" : ""}` },
      h("figcaption", {}, h("b", {}, m.name), ` ${whole(m.used)} of ${whole(m.limit)} GiB`, m.over ? h("em", {}, "too much") : null),
      h("div", { class: "tank", "aria-hidden": "true" },
        ...m.parts.map((p) => h("i", { style: `inline-size: ${(p.gib / scale) * 100}%` })),
        m.over ? h("u", { style: `inset-inline-start: ${(m.limit / scale) * 100}%` }) : null),
      h("p", {}, ...m.parts.map((p) => h("span", {}, `${p.label} `, h("b", {}, whole(p.gib))))));
  }));
}
