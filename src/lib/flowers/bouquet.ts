// The arrangement: which flowers are in the bouquet, and where each one sits.
import { Vector3 } from "three";
import type { FlowerId } from "./ids.ts";
import { DAHLIA, DAISY, daisy } from "./species/daisy.ts";
import { blossoms, eucalyptus } from "./species/filler.ts";
import { lavender } from "./species/lavender.ts";
import { LILY, lily } from "./species/lily.ts";
import { ROSE, peony, rose } from "./species/rose.ts";
import { TULIP, tulip } from "./species/tulip.ts";
import { D, type Species } from "./species/types.ts";

type Entry = {
  id?: FlowerId; // which note it holds; greenery and filler hold none
  make: () => Species;
  scale: number;
  extra?: number; // how much further than its neighbours it stands out
  thick?: number; // stem radius, if not the usual
};

// Arranged the way a florist would: the big soft flowers in the middle, the tall and airy
// ones behind and at the edges, one palette throughout (blush, rose, cream, wine, lilac).
// Listed from the middle outward; the comment says where each one ends up.
const ENTRIES: Entry[] = [
  { id: "blushPeony", make: () => peony(ROSE.peony, 23), scale: 0.6 }, // crown
  { id: "creamRose", make: () => rose(ROSE.cream, 13), scale: 0.54 }, // upper left
  { id: "blushRose", make: () => rose(ROSE.blush, 11), scale: 0.55 }, // upper right
  { id: "dahlia", make: () => daisy(DAHLIA.burgundy, 31), scale: 0.58 }, // front, high
  { make: () => eucalyptus(41), scale: 0.95, extra: 0.25 }, // back left
  { id: "blushTulip", make: () => tulip(TULIP.blush, 3), scale: 0.64, extra: 0.25 }, // right
  { id: "mauveRose", make: () => rose(ROSE.mauve, 14), scale: 0.54 }, // front left
  { id: "lavenderMiddle", make: () => lavender(9), scale: 0.95, extra: 0.45 }, // back
  { id: "pinkLily", make: () => lily(LILY.stargazer, 7), scale: 0.58, extra: 0.1 }, // front right
  { id: "lavenderLeft", make: () => lavender(19), scale: 0.95, extra: 0.35 }, // back left
  { id: "creamTulip", make: () => tulip(TULIP.cream, 4), scale: 0.64, extra: 0.3 }, // back right
  { make: () => blossoms("#f3e6ff", "#c9a2e8", 61), scale: 0.9, extra: 0.1 }, // front left
  { make: () => eucalyptus(42), scale: 0.95, extra: 0.3 }, // back
  { make: () => blossoms("#ffeef2", "#e58aa6", 62), scale: 0.9, extra: 0.1 }, // front right, low
  { id: "plumTulip", make: () => tulip(TULIP.plum, 5), scale: 0.62, extra: 0.2 }, // left
  { id: "lavenderRight", make: () => lavender(29), scale: 0.95, extra: 0.4 }, // back right
  { id: "pinkDaisy", make: () => daisy(DAISY.blush, 6), scale: 0.5 }, // front, low
  { id: "whiteLily", make: () => lily(LILY.white, 8), scale: 0.57, extra: 0.25 }, // back left, tall
  { id: "whiteDaisy", make: () => daisy(DAISY.white, 5), scale: 0.46 }, // right
  { id: "creamPeony", make: () => peony(ROSE.cream, 24), scale: 0.57 }, // front left edge
  { make: () => eucalyptus(43), scale: 0.95, extra: 0.25 }, // back
  { id: "wineRose", make: () => rose(ROSE.wine, 12), scale: 0.52 }, // front right edge
  { make: () => eucalyptus(44), scale: 0.9, extra: 0.15 }, // left edge
];

/** Where the stems are gathered and tied. */
export const TIE = new Vector3(0, -1.6, 0);
const SPREAD = 41 * D; // how far from upright the outermost flowers lean
const LEAN = 18 * D; // the whole dome is tipped toward the front, where the wrap is open
const REACH = 2.6; // from the tie to a flower
const BELOW = 1.75; // length of stem under the tie, inside the wrap
const GOLDEN = 137.5 * D;
const FORWARD = new Vector3(1, 0, 0); // tipping about x brings "up" toward the viewer

/** A direction on the dome above the tie: evenly spread, never in rows. */
const onDome = (i: number, of: number, phase: number) => {
  const polar = Math.acos(1 - ((i + 0.5) / of) * (1 - Math.cos(SPREAD)));
  const turn = i * GOLDEN + phase;
  return new Vector3(Math.sin(polar) * Math.cos(turn), Math.cos(polar), Math.sin(polar) * Math.sin(turn)).applyAxisAngle(FORWARD, LEAN);
};

export const STEMS = ENTRIES.map((entry, rank) => {
  const dir = onDome(rank, ENTRIES.length, 0.8);
  const out = new Vector3(dir.x, 0, dir.z);
  const length = REACH + (entry.extra ?? 0) + 0.25 * dir.y; // the middle stands a little prouder
  const head = TIE.clone().addScaledVector(dir, length);
  const facing = dir.clone().add(new Vector3(0, 0.6, 0)).normalize(); // the last of the stem turns the flower's face up
  const path = [
    TIE.clone().addScaledVector(out, -0.1).setY(TIE.y - BELOW), // the cut end
    TIE.clone().addScaledVector(out, 0.1),
    TIE.clone().addScaledVector(dir, length * 0.5),
    head.clone().addScaledVector(facing, -0.45),
    head,
  ];
  return { ...entry, rank, path };
});

/** Leaves filling the wrap under and between the flowers: two rings, the upper one wider and flatter. */
export const COLLAR = Array.from({ length: 11 }, (_, i) => {
  const upper = i >= 5;
  return {
    turn: upper ? ((i - 5) / 6) * Math.PI * 2 + 0.5 : (i / 5) * Math.PI * 2 + 1.1, // which way it faces
    out: upper ? 0.75 : 0.35, // how far from the middle it grows
    up: upper ? 1.55 : 0.95, // how far above the tie
    pitch: upper ? 0.62 : 0.95, // how upright it stands once open
    size: (upper ? 1.05 : 1.2) + (i % 3) * 0.13,
  };
});
