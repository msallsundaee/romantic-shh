// Daisies and dahlias: strap petals rayed around an eye. A daisy has one or two rows lying
// flat; a dahlia has many, each row shorter and more upright than the one outside it.
import { Color, Matrix4 } from "three";
import { rng, smooth, type Pose, type Sheet } from "../sheets.ts";
import { D, type Species } from "./types.ts";

export type DaisyStyle = {
  rays: number; // per row
  rows: number;
  len: number;
  half: number;
  disc: number; // radius of the eye
  pointed: boolean;
  cup: number; // how deeply each ray is channelled: smaller is deeper
  lift: number; // degrees each row stands above the one outside it
  shrink: number; // how much shorter each row is than the one outside it
  base: string; // ray colour at the eye, along its length, and at its tip
  ray: string;
  tip: string;
  centre: string; // the eye, from its middle to its rim
  rim: string;
};

const FLAT = { cup: 0.5, lift: 7, shrink: 0.14, pointed: false };

export const DAISY: Record<"white" | "blush", DaisyStyle> = {
  white: { ...FLAT, rays: 21, rows: 1, len: 0.78, half: 0.085, disc: 0.26, base: "#f2e9a0", ray: "#fffdf6", tip: "#ffffff", centre: "#e9a514", rim: "#ffd84a" },
  blush: { ...FLAT, rays: 24, rows: 2, len: 0.86, half: 0.07, disc: 0.24, base: "#d9577f", ray: "#f7a8c0", tip: "#ffdbe6", centre: "#4a1f1a", rim: "#f0b44a" },
};

export const DAHLIA: Record<"burgundy", DaisyStyle> = {
  burgundy: { rays: 14, rows: 5, len: 0.92, half: 0.16, disc: 0.16, pointed: true, cup: 0.17, lift: 15, shrink: 0.13, base: "#2e0716", ray: "#861a3c", tip: "#c24a68", centre: "#3a0a1c", rim: "#5c1028" },
};

export function daisy(s: DaisyStyle, seed = 5): Species {
  const r = rng(seed);
  const j = (amount: number) => (r() * 2 - 1) * amount;
  const outline = (v: number) =>
    (0.3 + 0.7 * Math.sin((Math.min(v / 0.2, 1) * Math.PI) / 2)) *
    (s.pointed ? (v < 0.5 ? 1 : 1 - Math.pow((v - 0.5) / 0.5, 1.7)) : v < 0.82 ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.82) / 0.18, 2))));

  const sheets: Sheet[] = [];
  const when: number[] = [];
  for (let row = 0; row < s.rows; row++) {
    const inward = s.rows > 1 ? row / (s.rows - 1) : 0; // 0 for the outer row, 1 for the innermost
    for (let i = 0; i < s.rays; i++) {
      const len = s.len * (1 - s.shrink * row) * (1 + j(0.07));
      const open: Pose = {
        len,
        half: s.half * (1 - 0.3 * inward),
        r0: s.disc * (0.82 - 0.45 * inward * (s.rows > 2 ? 1 : 0)),
        y0: 0.025 * row,
        aB: (70 - s.lift * row * 0.8) * D,
        aM: (80 - s.lift * row + j(4)) * D,
        aT: (94 - s.lift * row * 1.25 + j(8)) * D,
        cup: s.cup,
        roll: 0,
      };
      // Shut, the rays stand up and close over the eye.
      const closed: Pose = { len: len * 0.72, half: open.half * 0.8, r0: open.r0, y0: open.y0, aB: 22 * D, aM: -24 * D, aT: -80 * D, cup: 0.2, roll: 0 };
      const m = new Matrix4().makeRotationY(((i + row * 0.5) / s.rays) * Math.PI * 2 + j(0.05));
      sheets.push({ open, closed, outline, droop: 0, spiral: 0, ruffle: 0.012, rMin: 1, seed: seed * 1000 + sheets.length, m: m.elements });
      // A daisy's rays flick open in no order; a dahlia unpacks from the outside in.
      when.push(s.rows > 2 ? inward * 0.8 + r() * 0.2 : r());
    }
  }

  const base = new Color(s.base);
  const ray = new Color(s.ray);
  const tip = new Color(s.tip);
  return {
    sheets,
    grid: [4, 10],
    delay: (n) => when[n],
    seconds: s.rows > 2 ? 5 : 3.4,
    tint: s.ray,
    reach: s.disc + s.len,
    rise: s.rows > 2 ? 0.55 : 0.3,
    disc: { radius: s.disc, centre: s.centre, rim: s.rim },
    paint(n, u, v, out) {
      out.copy(base).lerp(ray, smooth(0.02, 0.4, v)).lerp(tip, 0.6 * smooth(0.55, 1, v));
      out.multiplyScalar(0.9 + 0.1 * smooth(0, 0.6, Math.abs(u)) + 0.05 * Math.sin(n * 4.7)); // a crease down the middle
    },
  };
}
