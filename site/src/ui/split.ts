/** A drawing of one matrix: the band of a rank, and the rows of that band that each thread takes. */
import type { Split } from "../view";
import { h, svg } from "./dom";

const SIDE = 112;
const TOP = 22;
const ZOOM = { x: 168, w: 92 };
const OUT = { x: 290, w: 14 };

export function splitFigure({ by, ranks, threads, title, result }: Split) {
  const rows = by === "rows";
  const band = SIDE / ranks;
  const text = (x: number, y: number, content: string, props = {}) => svg("text", { x, y, ...props }, content);
  const lines = Array.from({ length: ranks - 1 }, (_, i) => {
    const at = (i + 1) * band;
    return svg("line", { class: "cut", ...(rows ? { x1: 0, x2: SIDE, y1: TOP + at, y2: TOP + at } : { x1: at, x2: at, y1: TOP, y2: TOP + SIDE }) });
  });
  const strip = SIDE / threads;
  const strips = Array.from({ length: threads }, (_, t) => svg("rect", {
    class: t % 2 ? "strip" : "strip odd", x: ZOOM.x, y: TOP + t * strip, width: ZOOM.w, height: strip,
  }));
  const corner = rows ? [[SIDE, TOP], [SIDE, TOP + band]] : [[band, TOP], [band, TOP + SIDE]];
  const alone = ranks === 1;
  return h("figure", { class: "split" },
    h("figcaption", {}, title),
    svg("svg", { viewBox: "0 0 320 158", role: "img",
      "aria-label": `${title}. Rank 0 has ${alone ? "all of them" : `one of ${ranks} bands`}, and each of its ${threads} threads takes some rows of it. It gets ${result}.` },
      text(0, 14, "Whole matrix"), text(ZOOM.x, 14, `Rank 0, ${threads} threads`), text(320, 14, "Output", { "text-anchor": "end" }),
      svg("rect", { class: "matrix", x: 0, y: TOP, width: SIDE, height: SIDE }),
      svg("rect", { class: "own", x: 0, y: TOP, width: rows ? SIDE : band, height: rows ? band : SIDE }),
      ...lines,
      ...corner.map(([x, y], i) => svg("line", { class: "lens", x1: x, y1: y, x2: ZOOM.x, y2: TOP + i * SIDE })),
      ...strips,
      svg("path", { class: "arrow", d: `M${ZOOM.x + ZOOM.w + 6} ${TOP + SIDE / 2}h16m-5 -5l5 5l-5 5` }),
      svg("rect", { class: "matrix", x: OUT.x, y: TOP, width: OUT.w, height: SIDE }),
      svg("rect", { class: rows || alone ? "whole" : "partial", x: OUT.x, y: TOP, width: OUT.w, height: rows ? band : SIDE }),
      text(320, 152, result, { "text-anchor": "end" })));
}
