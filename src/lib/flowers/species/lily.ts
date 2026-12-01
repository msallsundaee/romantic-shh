// Lilies: six long tepals that curl right back, and a spray of stamens.
import { Color, Matrix4 } from "three";
import { rng, smooth, type Pose, type Sheet } from "../sheets.ts";
import { D, type Species } from "./types.ts";

export type LilyPalette = { throat: string; stripe: string; body: string; edge: string };

export const LILY: Record<"stargazer" | "white", LilyPalette> = {
  stargazer: { throat: "#c8d46a", stripe: "#c2185b", body: "#f06a9c", edge: "#fff0f6" },
  white: { throat: "#c9d86e", stripe: "#f6e9b8", body: "#fffaf0", edge: "#ffffff" },
};

const tepalOutline = (v: number) => Math.max(0.2 * (1 - v), Math.pow(Math.sin(Math.PI * Math.pow(v, 0.8)), 0.7));
// A thread that swells into an anther at its end.
const stamenOutline = (v: number) => (v < 0.86 ? 1 : 1 + 2.4 * Math.sin(((v - 0.86) / 0.14) * Math.PI));

export function lily(pal: LilyPalette, seed = 7): Species {
  const r = rng(seed);
  const j = (amount: number) => (r() * 2 - 1) * amount;
  const sheets: Sheet[] = Array.from({ length: 6 }, (_, i) => {
    const inner = i < 3;
    const open: Pose = { len: 1.45 * (1 + j(0.05)), half: inner ? 0.3 : 0.22, r0: 0.03, y0: 0, aB: 18 * D, aM: (48 + j(5)) * D, aT: (150 + j(18)) * D, cup: 0.55, roll: 0 };
    const closed: Pose = { len: 1.2, half: inner ? 0.2 : 0.15, r0: 0.03, y0: 0, aB: 14 * D, aM: 2 * D, aT: -14 * D, cup: 0.14, roll: 0 };
    const m = new Matrix4().makeRotationY((i * 120 + (inner ? 0 : 60)) * D + j(0.06));
    return { open, closed, outline: tepalOutline, droop: 0, spiral: 0.05, ruffle: 0.035, rMin: 1, seed: seed * 100 + i, m: m.elements };
  });
  for (let i = 0; i < 7; i++) {
    const pistil = i === 6;
    const open: Pose = { len: pistil ? 1.1 : 0.95 + j(0.06), half: 0.014, r0: 0.01, y0: 0.02, aB: (pistil ? 0 : 9) * D, aM: (pistil ? 2 : 20 + j(4)) * D, aT: (pistil ? 4 : 38 + j(8)) * D, cup: 0.012, roll: 0 };
    const closed: Pose = { ...open, len: open.len * 0.7, aB: 0, aM: D, aT: 0 };
    sheets.push({ open, closed, outline: stamenOutline, droop: 0, spiral: 0, ruffle: 0, rMin: 1, seed: seed * 100 + 20 + i, m: new Matrix4().makeRotationY(i * 60 * D + 0.5).elements });
  }

  const throat = new Color(pal.throat);
  const stripe = new Color(pal.stripe);
  const body = new Color(pal.body);
  const edge = new Color(pal.edge);
  const thread = new Color("#dfe6b0");
  const anther = new Color("#b5521a");
  return {
    sheets,
    grid: [8, 18],
    delay: (n) => (n < 6 ? 0 : 0.5),
    seconds: 5,
    tint: pal.body,
    reach: 1.15,
    rise: 0.95,
    paint(n, u, v, out) {
      if (n >= 6) {
        out.copy(thread).lerp(anther, n === 12 ? 0 : smooth(0.84, 0.88, v));
        return;
      }
      out.copy(body).lerp(stripe, 0.75 * (1 - smooth(0, 0.3, Math.abs(u))) * (1 - smooth(0.3, 0.95, v))); // a stripe up the middle
      out.lerp(edge, 0.7 * smooth(0.55, 1, Math.abs(u)));
      out.lerp(throat, 1 - smooth(0.02, 0.22, v));
    },
  };
}
