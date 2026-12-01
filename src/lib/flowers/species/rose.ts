// Roses and peonies: a spiral of petals, tight at the heart and reflexed at the rim.
import { Color, Matrix4 } from "three";
import { clamp01, lerp, rng, smooth, type Pose, type Sheet } from "../sheets.ts";
import { D, type Species } from "./types.ts";

const GOLDEN = 137.5 * D;

export type RosePalette = { deep: string; heart: string; body: string; warm: string; glow: string; lip: string };

export const ROSE: Record<"blush" | "wine" | "cream" | "mauve" | "peony", RosePalette> = {
  blush: { deep: "#b02f58", heart: "#ea5f86", body: "#fcd3da", warm: "#fdd2b4", glow: "#fbe8d2", lip: "#fff3ec" },
  wine: { deep: "#2e0410", heart: "#7d0f2a", body: "#a81c3c", warm: "#c2314f", glow: "#cf4a66", lip: "#e87a90" },
  cream: { deep: "#c59a5c", heart: "#f1d39c", body: "#fff4e0", warm: "#ffe6d2", glow: "#ffffff", lip: "#ffffff" },
  mauve: { deep: "#5a2a5e", heart: "#a8689e", body: "#e2bcd8", warm: "#f1cbd6", glow: "#f6e0ec", lip: "#fdf2f8" },
  peony: { deep: "#b54a68", heart: "#f08aa6", body: "#fbc9d6", warm: "#fde0d6", glow: "#fff0ea", lip: "#fff8f4" },
};

type Shape = { petals: number; midTilt: number; tipTilt: number; cup: number; ruffle: number; wild: number };
const ROSE_SHAPE: Shape = { petals: 30, midTilt: 48, tipTilt: 108, cup: 2.4, ruffle: 0.04, wild: 1 };
const PEONY_SHAPE: Shape = { petals: 40, midTilt: 42, tipTilt: 84, cup: 1.9, ruffle: 0.12, wild: 2.2 };

// Narrow claw at the base, widest two thirds up, blunt top (the droop rounds its shoulders).
const petalOutline = (v: number) =>
  v < 0.62 ? 0.2 + 0.8 * Math.pow(Math.sin(((v / 0.62) * Math.PI) / 2), 1.15) : 1 - 0.3 * Math.pow((v - 0.62) / 0.38, 2.4);
const sepalOutline = (v: number) => (0.55 + 0.45 * Math.sin((Math.min(v / 0.3, 1) * Math.PI) / 2)) * Math.pow(1 - v, 0.7);

function build(pal: RosePalette, shape: Shape, seed: number): Species {
  const N = shape.petals;
  const r = rng(seed);
  const j = (amount: number) => (r() * 2 - 1) * amount * shape.wild;

  // Petal 0 is the innermost; t runs 0 → 1 from the heart to the outer guard petals.
  const sheets: Sheet[] = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    const open: Pose = {
      len: lerp(0.72, 1.14, Math.pow(t, 0.8)) * (1 + j(0.06)),
      half: lerp(0.24, 0.68, Math.pow(t, 0.75)) * (1 + j(0.07)),
      r0: lerp(0.012, 0.13, t),
      y0: lerp(0.13, 0, t),
      aB: lerp(42, 68, t) * D,
      aM: (lerp(-6, shape.midTilt, Math.pow(t, 1.4)) + j(4)) * D,
      aT: (lerp(-12, shape.tipTilt, Math.pow(t, 1.25)) + j(9)) * D,
      cup: lerp(1, shape.cup, Math.pow(t, 1.5)),
      roll: 5.5 * smooth(0.35, 0.9, t) * (1 + j(0.25)),
    };
    const closed: Pose = {
      len: lerp(0.45, 0.98, t),
      half: lerp(0.16, 0.4, t),
      r0: lerp(0.008, 0.085, t),
      y0: lerp(0.1, 0, t),
      aB: 48 * D,
      aM: -6 * D,
      aT: lerp(-30, -52, t) * D,
      cup: 1,
      roll: 0,
    };
    const m = new Matrix4().makeRotationY(i * GOLDEN + j(7 * D)).multiply(new Matrix4().makeRotationX(j(5 * D)));
    return { open, closed, outline: petalOutline, droop: 0.15, spiral: 0.14, ruffle: shape.ruffle * (0.3 + 0.7 * t), rMin: 0.035, seed: seed * 100 + i, m: m.elements };
  });

  // Five green sepals: they hug the bud, then fold back down the stem.
  for (let i = 0; i < 5; i++) {
    const open: Pose = { len: 0.52, half: 0.14, r0: 0.09, y0: -0.03, aB: 88 * D, aM: (104 + r() * 10) * D, aT: (128 + r() * 25) * D, cup: 1.4, roll: 0 };
    const closed: Pose = { len: 0.74, half: 0.19, r0: 0.095, y0: -0.03, aB: 52 * D, aM: -4 * D, aT: -40 * D, cup: 1.05, roll: 0 };
    sheets.push({ open, closed, outline: sepalOutline, droop: 0, spiral: 0, ruffle: 0.02, rMin: 0.035, seed: seed * 100 + 90 + i, m: new Matrix4().makeRotationY(i * 72 * D + 0.3).elements });
  }

  const c = { deep: new Color(pal.deep), heart: new Color(pal.heart), body: new Color(pal.body), warm: new Color(pal.warm), glow: new Color(pal.glow), lip: new Color(pal.lip) };
  const sepal = new Color("#45652f");
  const sepalTip = new Color("#6f8a48");
  const base = new Color();

  return {
    sheets,
    grid: [16, 18],
    delay: (n) => (n < N ? 1 - n / (N - 1) : 0), // sepals let go first, then the outside in
    seconds: 6,
    tint: pal.heart,
    reach: 1.1,
    rise: 0.95,
    paint(n, u, v, out) {
      if (n >= N) {
        out.copy(sepal).lerp(sepalTip, 0.6 * smooth(0.3, 1, Math.max(Math.abs(u), v)));
        return;
      }
      const t = n / (N - 1);
      const warmth = 0.5 + 0.5 * Math.sin(n * 2.4); // no two petals take the warm tone the same way
      out.copy(c.heart).lerp(c.body, smooth(0.05, 0.7, t)); // richer toward the heart
      out.lerp(c.warm, 0.34 * smooth(0.2, 1, t) * warmth);
      out.multiplyScalar(0.94 + 0.09 * Math.sin(n * 5.3 + 1)); // and each sits a shade apart from its neighbours
      base.copy(c.deep).lerp(out, 0.25 + 0.35 * t);
      out.lerpColors(base, out, smooth(0, 0.6, v)); // deeper where the petal joins the flower
      out.lerp(c.glow, 0.4 * smooth(0.45, 1, v) * t);

      // Light that reaches the depths has bounced off other petals: darker, but richer, never grey.
      const depth = clamp01((1 - smooth(0, 0.6, v)) * (1 - 0.45 * t) + 0.3 * (1 - t) * (1 - t));
      const e = 1 + 1.6 * depth;
      out.setRGB(Math.pow(out.r, e), Math.pow(out.g, e), Math.pow(out.b, e)).multiplyScalar(1 - 0.2 * depth);

      // A pale lip, and only a breath of it down the sides, which roll away from the light.
      const edge = Math.min(1, smooth(0.7, 1, v * v * v) + 0.3 * smooth(0.8, 1, Math.abs(u)));
      out.lerp(c.lip, (0.35 + 0.45 * t) * edge);
    },
  };
}

export const rose = (palette: RosePalette, seed = 11) => build(palette, ROSE_SHAPE, seed);
export const peony = (palette: RosePalette, seed = 23) => build(palette, PEONY_SHAPE, seed);
