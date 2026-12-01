// The anatomy of this particular rose: where each petal, sepal and leaflet sits,
// and what it looks like closed and open.
import { Matrix4, Vector3 } from "three";
import { lerp, rng, smooth, type Pose, type Sheet } from "./sheets.ts";

const D = Math.PI / 180;

export const PETALS = 36;
const GOLDEN = 137.5 * D;

// Narrow claw at the base, widest two thirds up, blunt top (the droop rounds its shoulders).
const petalOutline = (v: number) =>
  v < 0.62 ? 0.2 + 0.8 * Math.pow(Math.sin(((v / 0.62) * Math.PI) / 2), 1.15) : 1 - 0.3 * Math.pow((v - 0.62) / 0.38, 2.4);

/** Petal 0 is the innermost; `t` runs 0 → 1 from the heart to the outer guard petals. */
export function petalSheets(): Sheet[] {
  const r = rng(11);
  const j = (amount: number) => (r() * 2 - 1) * amount;
  return Array.from({ length: PETALS }, (_, i) => {
    const t = i / (PETALS - 1);
    const open: Pose = {
      len: lerp(0.72, 1.14, Math.pow(t, 0.8)) * (1 + j(0.06)),
      half: lerp(0.24, 0.68, Math.pow(t, 0.75)) * (1 + j(0.07)),
      r0: lerp(0.012, 0.13, t),
      y0: lerp(0.13, 0, t),
      aB: lerp(42, 68, t) * D,
      aM: (lerp(-6, 48, Math.pow(t, 1.4)) + j(4)) * D,
      aT: (lerp(-12, 108, Math.pow(t, 1.25)) + j(9)) * D,
      cup: lerp(1, 2.4, Math.pow(t, 1.5)),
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
    return { open, closed, outline: petalOutline, droop: 0.15, spiral: 0.14, ruffle: 0.04 * t, rMin: 0.035, seed: 100 + i, m: m.elements };
  });
}

const sepalOutline = (v: number) => (0.55 + 0.45 * Math.sin((Math.min(v / 0.3, 1) * Math.PI) / 2)) * Math.pow(1 - v, 0.7);

/** Five green sepals: they hug the bud, then fold back down the stem. */
export function sepalSheets(): Sheet[] {
  const r = rng(5);
  return Array.from({ length: 5 }, (_, i) => {
    const open: Pose = { len: 0.52, half: 0.14, r0: 0.09, y0: -0.03, aB: 88 * D, aM: (104 + r() * 10) * D, aT: (128 + r() * 25) * D, cup: 1.4, roll: 0 };
    const closed: Pose = { len: 0.74, half: 0.19, r0: 0.095, y0: -0.03, aB: 52 * D, aM: -4 * D, aT: -40 * D, cup: 1.05, roll: 0 };
    const m = new Matrix4().makeRotationY(i * 72 * D + 0.3);
    return { open, closed, outline: sepalOutline, droop: 0, spiral: 0, ruffle: 0.02, rMin: 0.035, seed: 50 + i, m: m.elements };
  });
}

// Ovate, pointed, with a finely toothed edge.
const leafOutline = (v: number) =>
  Math.pow(Math.sin(Math.PI * Math.pow(v, 0.72)), 0.85) * (1 + 0.07 * Math.abs(((v * 12) % 1) - 0.5) * 2);

/** Where the leaflets join the leaf's midrib, in the leaf's own frame (x runs outward). */
export const RACHIS: [number, number, number][] = [
  [0, 0, 0],
  [0.4, 0.105, 0],
  [0.72, 0.125, 0],
  [1, 0.08, 0],
];

/** One compound leaf: a terminal leaflet and two pairs, folded shut and then spread. */
export function leafSheets(seed: number): Sheet[] {
  const r = rng(seed);
  // attach point index, direction, length
  const spec: [number, number, number, number, number][] = [
    [3, 1, -0.06, 0, 0.62],
    [2, 0.5, 0.05, 0.86, 0.5],
    [2, 0.5, 0.05, -0.86, 0.5],
    [1, 0.42, 0.05, 0.9, 0.4],
    [1, 0.42, 0.05, -0.9, 0.4],
  ];
  return spec.map(([at, dx, dy, dz, len], i) => {
    const dir = new Vector3(dx, dy, dz).normalize();
    const top = new Vector3(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
    const x = top.negate(); // the sheet's inner face looks along -x, so that face ends up on top
    const m = new Matrix4().makeBasis(x, dir, new Vector3().crossVectors(x, dir)).setPosition(...RACHIS[at]);
    const open: Pose = { len, half: len * 0.3, r0: 0, y0: 0, aB: -10 * D, aM: (2 + r() * 8) * D, aT: (28 + r() * 16) * D, cup: 0.5, roll: 0 };
    const closed: Pose = { len: len * 0.5, half: len * 0.2, r0: 0, y0: 0, aB: 0, aM: 0, aT: 0, cup: 0.06, roll: 0 };
    return { open, closed, outline: leafOutline, droop: 0, spiral: 0, ruffle: 0.012, rMin: 1, seed: seed * 10 + i, m: m.elements };
  });
}
