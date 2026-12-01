// Tulips: six broad petals, three inside three, that open into a cup and no further.
import { Color, Matrix4 } from "three";
import { rng, smooth, type Pose, type Sheet } from "../sheets.ts";
import { D, type Species } from "./types.ts";

export type TulipPalette = { base: string; body: string; edge: string };

export const TULIP: Record<"blush" | "cream" | "plum", TulipPalette> = {
  blush: { base: "#e6d79c", body: "#f29bb4", edge: "#ffdbe6" },
  cream: { base: "#d6d08a", body: "#fff1da", edge: "#ffffff" },
  plum: { base: "#250c2a", body: "#6b2a5e", edge: "#b575a8" },
};

// Broad through the middle, drawn to a soft point.
const outline = (v: number) =>
  (0.32 + 0.68 * Math.sin((Math.min(v / 0.5, 1) * Math.PI) / 2)) * (v < 0.5 ? 1 : 1 - 0.78 * Math.pow((v - 0.5) / 0.5, 2.3));

export function tulip(pal: TulipPalette, seed = 3): Species {
  const r = rng(seed);
  const j = (amount: number) => (r() * 2 - 1) * amount;
  const sheets: Sheet[] = Array.from({ length: 6 }, (_, i) => {
    const inner = i < 3;
    const open: Pose = {
      len: (inner ? 0.96 : 1) * (1 + j(0.04)),
      half: 0.4,
      r0: inner ? 0.04 : 0.06,
      y0: 0,
      aB: 62 * D,
      aM: ((inner ? 3 : 9) + j(3)) * D,
      aT: ((inner ? -12 : 0) + j(5)) * D,
      cup: inner ? 1.2 : 1.35,
      roll: 0,
    };
    const closed: Pose = { len: 0.88, half: 0.33, r0: inner ? 0.03 : 0.05, y0: 0, aB: 52 * D, aM: -5 * D, aT: (inner ? -34 : -28) * D, cup: 1.05, roll: 0 };
    const m = new Matrix4().makeRotationY((i * 120 + (inner ? 0 : 60)) * D + j(0.08));
    return { open, closed, outline, droop: 0.06, spiral: 0.1, ruffle: 0.012, rMin: 0.05, seed: seed * 100 + i, m: m.elements };
  });

  const base = new Color(pal.base);
  const body = new Color(pal.body);
  const edge = new Color(pal.edge);
  return {
    sheets,
    grid: [12, 14],
    delay: (n) => (n < 3 ? 0.4 : 0),
    seconds: 4,
    tint: pal.body,
    reach: 0.45,
    rise: 1,
    paint(n, u, v, out) {
      out.copy(base).lerp(body, smooth(0.02, 0.3, v));
      out.multiplyScalar(0.86 + 0.14 * smooth(0, 0.35, Math.abs(u)) + 0.04 * Math.sin(n * 3.1)); // a darker flame up the midrib
      out.lerp(edge, 0.55 * smooth(0.6, 1, Math.max(Math.abs(u) * 0.9, v)));
      const e = 1 + 0.9 * (1 - smooth(0, 0.5, v)); // the cup is deep, and richer inside
      out.setRGB(Math.pow(out.r, e), Math.pow(out.g, e), Math.pow(out.b, e));
    },
  };
}
