/**
 * Icons.  General ones come from Lucide (ISC licence).  The ones for this machine are
 * drawn here on the same 24-unit grid, because their shape is the explanation:
 * Quadrant is one box around four tiles, SNC4 is four boxes.
 */
import {
  ArrowLeft, ArrowRight, BookOpen, Box, ChartColumn, CircleDashed, CircleQuestionMark, Cog, Combine, Cpu, FileText, Flag, Gauge, Grid3x3,
  HardDriveDownload, History, LayoutGrid, Lightbulb, MapPin, MemoryStick, Moon, Pause, PenLine, Play, RotateCcw, Route, Ruler,
  SlidersHorizontal, StepBack, StepForward, Sun, Target, Timer, TriangleAlert, type IconNode,
} from "lucide";
import { svg } from "./dom";

type Shape = [tag: string, attributes: Record<string, string | number>];

const box = (x: number, y: number, width: number, height: number, rx = 1): Shape => ["rect", { x, y, width, height, rx }];
const solid = (x: number, y: number, size: number): Shape =>
  ["rect", { x, y, width: size, height: size, rx: 0.5, fill: "currentColor", stroke: "none" }];
const path = (d: string): Shape => ["path", { d }];

const ICONS = {
  processor: Cpu,
  engine: Cog,
  cores: Grid3x3,
  tiles: LayoutGrid,
  everything: Box,
  /** Dies piled on a base. */
  hbm: [box(6, 3, 12, 3.6), box(6, 8.6, 12, 3.6), box(6, 14.2, 12, 3.6), path("M3 21h18")],
  ddr: MemoryStick,
  bridges: [box(2.5, 7, 6.5, 10), box(15, 7, 6.5, 10), path("M9 12h6")],
  oneSocket: [box(6, 4, 12, 16), solid(10, 10, 4)],
  twoSockets: [box(2, 5, 7.5, 14), box(14.5, 5, 7.5, 14), solid(4.25, 10.5, 3), solid(16.75, 10.5, 3), path("M9.5 8.5h5M9.5 15.5h5")],
  /** Two memories next to each other, or one in front of the other. */
  flat: [box(2.5, 9, 6.5, 7), box(12.5, 4, 9, 16)],
  cache: [box(2.5, 8.5, 9, 7), path("M7.5 5.5V5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-12a1 1 0 0 1-1-1v-.5")],
  quadrant: [box(3, 3, 18, 18, 2), solid(6.75, 6.75, 4), solid(13.25, 6.75, 4), solid(6.75, 13.25, 4), solid(13.25, 13.25, 4)],
  snc4: [
    box(2.5, 2.5, 8.5, 8.5), box(13, 2.5, 8.5, 8.5), box(2.5, 13, 8.5, 8.5), box(13, 13, 8.5, 8.5),
    solid(5.25, 5.25, 3), solid(15.75, 5.25, 3), solid(5.25, 15.75, 3), solid(15.75, 15.75, 3),
  ],
  bandwidth: Gauge,
  latency: Timer,
  distance: Ruler,
  compare: ChartColumn,
  write: PenLine,
  read: BookOpen,
  placement: MapPin,
  together: Combine,
  load: HardDriveDownload,
  race: Flag,
  question: CircleQuestionMark,
  choose: SlidersHorizontal,
  state: History,
  hit: Target,
  text: FileText,
  finding: Lightbulb,
  warning: TriangleAlert,
  placeholder: CircleDashed,
  back: ArrowLeft,
  next: ArrowRight,
  sun: Sun,
  moon: Moon,
  pause: Pause,
  play: Play,
  stepBack: StepBack,
  stepForward: StepForward,
  reset: RotateCcw,
  follow: Route,
} satisfies Record<string, IconNode | Shape[]>;

export type IconName = keyof typeof ICONS | "github";

/** GitHub's own mark, from Octicons (MIT licence). */
const GITHUB = "M10.226 17.284c-2.965-.36-5.054-2.493-5.054-5.256 0-1.123.404-2.336 1.078-3.144-.292-.741-.247-2.314.09-2.965.898-.112 2.111.36 2.83 1.01.853-.269 1.752-.404 2.853-.404 1.1 0 1.999.135 2.807.382.696-.629 1.932-1.1 2.83-.988.315.606.36 2.179.067 2.942.72.854 1.101 2 1.101 3.167 0 2.763-2.089 4.852-5.098 5.234.763.494 1.28 1.572 1.28 2.807v2.336c0 .674.561 1.056 1.235.786 4.066-1.55 7.255-5.615 7.255-10.646C23.5 6.188 18.334 1 11.978 1 5.62 1 .5 6.188.5 12.545c0 4.986 3.167 9.12 7.435 10.669.606.225 1.19-.18 1.19-.786V20.63a2.9 2.9 0 0 1-1.078.224c-1.483 0-2.359-.808-2.987-2.313-.247-.607-.517-.966-1.034-1.033-.27-.023-.359-.135-.359-.27 0-.27.45-.471.898-.471.652 0 1.213.404 1.797 1.235.45.651.921.943 1.483.943.561 0 .92-.202 1.437-.719.382-.381.674-.718.944-.943";

/** Always decoration: the control or the text next to it carries the name. */
export function icon(name: IconName) {
  const shapes = name === "github" ? [path(GITHUB)] : (ICONS[name] as Shape[]);
  return svg("svg", { class: name === "github" ? "icon icon--solid" : "icon", viewBox: "0 0 24 24", "aria-hidden": "true" },
    ...shapes.map(([tag, attributes]) => svg(tag, attributes)));
}
