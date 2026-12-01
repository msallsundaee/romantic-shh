// Lavender: a spike of tiny florets in whorls, opening from the bottom up.
import { Color, Matrix4 } from "three";
import { lerp, rng, type Pose, type Sheet } from "../sheets.ts";
import { D, type Species } from "./types.ts";

const WHORLS = 13;
const PER_WHORL = 5;
const outline = (v: number) => Math.sin(Math.PI * Math.pow(v, 0.6)) * 0.9 + 0.1;

export function lavender(seed = 9): Species {
  const r = rng(seed);
  const sheets: Sheet[] = [];
  for (let w = 0; w < WHORLS; w++)
    for (let i = 0; i < PER_WHORL; i++) {
      const size = lerp(1, 0.55, w / (WHORLS - 1)) * (0.85 + r() * 0.3);
      const y0 = 0.12 + w * 0.08 + r() * 0.02;
      const open: Pose = { len: 0.14 * size, half: 0.058 * size, r0: 0.014, y0, aB: 70 * D, aM: 42 * D, aT: (12 + r() * 16) * D, cup: 1.3, roll: 0 };
      const closed: Pose = { len: 0.03, half: 0.014, r0: 0.012, y0, aB: 20 * D, aM: 5 * D, aT: 0, cup: 1, roll: 0 };
      const m = new Matrix4().makeRotationY(((i + (w % 2) * 0.5) / PER_WHORL) * Math.PI * 2 + r() * 0.3);
      sheets.push({ open, closed, outline, droop: 0, spiral: 0, ruffle: 0, rMin: 0.03, seed: seed * 1000 + sheets.length, m: m.elements });
    }

  const deep = new Color("#45298a");
  const mid = new Color("#8a68e6");
  const pale = new Color("#cdbcff");
  return {
    sheets,
    grid: [4, 5],
    delay: (n) => Math.floor(n / PER_WHORL) / (WHORLS - 1),
    seconds: 4.5,
    tint: "#9a7cf0",
    reach: 0.22,
    rise: 1.2,
    stalk: 1.16,
    paint(n, _u, v, out) {
      out.copy(deep).lerp(mid, v).lerp(pale, 0.5 * v * v + 0.25 * (n / sheets.length));
      out.multiplyScalar(0.85 + 0.3 * Math.abs(Math.sin(n * 12.9898)));
    },
  };
}
