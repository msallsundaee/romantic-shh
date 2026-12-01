import type { Color } from "three";
import type { Sheet } from "../sheets.ts";

/** Colours one vertex: u runs -1..1 across the sheet, v 0..1 from its base to its tip. */
export type Paint = (n: number, u: number, v: number, out: Color) => void;

/** Everything needed to grow one kind of flower. Built at natural size; the bouquet scales it. */
export type Species = {
  sheets: Sheet[];
  grid: [nu: number, nv: number]; // mesh resolution of each sheet
  paint: Paint;
  delay: (n: number) => number; // when sheet n opens within the bloom: 0 first, 1 last
  seconds: number; // how long the bloom takes
  tint: string; // the flower in one colour, for the sparks it throws
  reach: number; // radius of the open flower
  rise: number; // its height above its base
  disc?: { radius: number; centre: string; rim: string }; // the domed eye of a daisy or sunflower
  stalk?: number; // height of a central stalk, for lavender and eucalyptus
  leafy?: boolean; // greenery: lit as leaf, not as petal
  twigs?: Float32Array; // fine line segments, for a spray of blossom
};

export const D = Math.PI / 180;
