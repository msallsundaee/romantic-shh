// The green: compound leaves that sit as a collar under the flowers.
import { Color, Matrix4, Vector3 } from "three";
import { rng, smooth, type Pose, type Sheet } from "./sheets.ts";
import { D, type Paint } from "./species/types.ts";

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

const leafDark = new Color("#2f5633");
const leafGreen = new Color("#4c7a42");
const leafVein = new Color("#86a765");

export const paintLeaf: Paint = (_n, u, v, out) => {
  out.copy(leafDark).lerp(leafGreen, smooth(0, 0.9, Math.abs(u)) * 0.8 + 0.2 * v);
  out.lerp(leafVein, 0.55 * (1 - smooth(0, 0.14, Math.abs(u))) * (1 - 0.6 * v)); // midrib
};
