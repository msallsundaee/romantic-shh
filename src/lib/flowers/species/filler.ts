// The quiet things between the flowers: eucalyptus, and sprays of small blossom.
import { Color, Matrix4, Quaternion, Vector3 } from "three";
import { lerp, rng, smooth, type Pose, type Sheet } from "../sheets.ts";
import { D, type Species } from "./types.ts";

const NODES = 9;
const roundLeaf = (v: number) => Math.pow(Math.sin(Math.PI * Math.pow(v, 0.85)), 0.55);

/** A sprig of eucalyptus: round silver-green leaves in pairs up a stalk, unfolding from the bottom. */
export function eucalyptus(seed = 41): Species {
  const r = rng(seed);
  const sheets: Sheet[] = [];
  for (let node = 0; node < NODES; node++)
    for (let side = 0; side < 2; side++) {
      const size = lerp(1, 0.6, node / (NODES - 1)) * (0.9 + r() * 0.2);
      const y0 = 0.1 + node * 0.14;
      const open: Pose = { len: 0.3 * size, half: 0.15 * size, r0: 0.012, y0, aB: 35 * D, aM: 55 * D, aT: (62 + r() * 16) * D, cup: 0.6, roll: 0 };
      const closed: Pose = { len: 0.1 * size, half: 0.03 * size, r0: 0.012, y0, aB: 10 * D, aM: 5 * D, aT: 0, cup: 0.05, roll: 0 };
      const m = new Matrix4().makeRotationY(side * Math.PI + (node * Math.PI) / 2 + r() * 0.3);
      sheets.push({ open, closed, outline: roundLeaf, droop: 0, spiral: 0, ruffle: 0.01, rMin: 1, seed: seed * 100 + sheets.length, m: m.elements });
    }

  const shade = new Color("#5f8273");
  const silver = new Color("#b3cbbd");
  return {
    sheets,
    grid: [5, 6],
    delay: (n) => Math.floor(n / 2) / (NODES - 1),
    seconds: 4,
    tint: "#9db5a6",
    reach: 0.32,
    rise: 1.35,
    stalk: 1.3,
    leafy: true,
    paint(n, u, v, out) {
      out.copy(shade).lerp(silver, 0.35 + 0.65 * v * (0.6 + 0.4 * Math.abs(u)));
      out.multiplyScalar(0.88 + 0.2 * Math.abs(Math.sin(n * 7.3)));
    },
  };
}

const smallPetal = (v: number) => Math.pow(Math.sin(Math.PI * Math.pow(v, 0.7)), 0.6);
const UP = new Vector3(0, 1, 0);

/** A spray of small five-petalled blossoms on fine twigs. */
export function blossoms(pale: string, heart: string, seed = 61): Species {
  const r = rng(seed);
  const sheets: Sheet[] = [];
  const when: number[] = [];
  const twigs: number[] = [];
  const COUNT = 11;
  for (let b = 0; b < COUNT; b++) {
    const polar = Math.acos(1 - ((b + 0.5) / COUNT) * 0.55);
    const turn = b * 2.4 + r();
    const dir = new Vector3(Math.sin(polar) * Math.cos(turn), Math.cos(polar), Math.sin(polar) * Math.sin(turn));
    const at = dir.clone().multiplyScalar(0.3 + r() * 0.16);
    twigs.push(0, 0, 0, ...at.toArray());
    const place = new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(UP, dir)).setPosition(at);
    const size = 0.85 + r() * 0.4;
    const start = r();
    for (let i = 0; i < 5; i++) {
      const open: Pose = { len: 0.11 * size, half: 0.05 * size, r0: 0.008, y0: 0, aB: 55 * D, aM: 72 * D, aT: (80 + r() * 10) * D, cup: 0.09, roll: 0 };
      const closed: Pose = { len: 0.04 * size, half: 0.018 * size, r0: 0.006, y0: 0, aB: 10 * D, aM: 0, aT: -10 * D, cup: 0.03, roll: 0 };
      const m = place.clone().multiply(new Matrix4().makeRotationY((i / 5) * Math.PI * 2));
      sheets.push({ open, closed, outline: smallPetal, droop: 0, spiral: 0, ruffle: 0, rMin: 1, seed: seed * 100 + sheets.length, m: m.elements });
      when.push(start);
    }
  }

  const a = new Color(heart);
  const b = new Color(pale);
  return {
    sheets,
    grid: [3, 4],
    delay: (n) => when[n],
    seconds: 3,
    tint: pale,
    reach: 0.5,
    rise: 0.45,
    twigs: new Float32Array(twigs),
    paint(_n, _u, v, out) {
      out.copy(a).lerp(b, smooth(0.05, 0.45, v));
    },
  };
}
