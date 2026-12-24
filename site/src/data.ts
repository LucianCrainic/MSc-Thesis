import raw from "./data/measurements.json";

export interface Measurement { value: number; printed: string; unit: string; src: string }
export type Key = keyof typeof raw.values;

export const measured = (key: Key): Measurement => raw.values[key];
export const curves = raw.curves as unknown as Record<keyof typeof raw.curves, [number, number][]>;
export const cache = raw.cache;
export const sources = raw.sources;

/** Interface peaks of one socket (thesis, table of nominal peaks). */
export const PEAK = { hbm: 1638.4, ddr: 307.2, upi: 192 };

const grouped = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });
/** As printed in the thesis, with a thousands separator. */
export const printed = (key: Key) => grouped.format(Number(measured(key).printed));
export const whole = (value: number) => grouped.format(value < 20 ? Math.round(value * 10) / 10 : Math.round(value));

export function at(curve: [number, number][], x: number) {
  const point = curve.find(([px]) => px === x);
  if (!point) throw new Error(`no measurement at ${x}`);
  return point[1];
}
