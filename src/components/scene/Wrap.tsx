"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { TIE } from "@/lib/flowers/bouquet";
import { smooth, type Pose, type Sheet } from "@/lib/flowers/sheets";
import { paperMaterial } from "./materials";
import { Ribbon } from "./Ribbon";
import { sheetGeometry } from "./sheetGeometry";

const D = Math.PI / 180;
const GRIP = 0.4; // how wide the paper is gathered round the stems
const TIED = -0.42; // where the ribbon goes round, below the frill

// The shapes a florist cuts: a sheet stood upright and pinched at the grip, a square set on
// its corner, and a short frill.
const upright = (v: number) => 0.2 + 0.8 * smooth(0, 0.3, v);
const onCorner = (v: number) => Math.max(0.05, 1 - Math.abs(2 * v - 1));
const frill = (v: number) => (0.55 + 0.45 * smooth(0, 0.5, v)) * (v > 0.9 ? 1 - (v - 0.9) * 2.5 : 1); // straight sides, corners clipped

type Paper = {
  outline: (v: number) => number;
  turn: number; // where its middle stands: 0 is behind the flowers, + toward the left, π in front
  roll?: number; // tipped sideways in its own plane
  len: number;
  half: number;
  lean: [number, number, number]; // degrees out from upright at the grip, middle and top
  cup: number; // 1 wraps the stems; larger lies flatter
  pleats: [number, number];
  ruffle: number;
  tone: number; // 0 blush … 1 white tissue
  y0?: number;
  r0?: number;
};

// Every sheet radiates from the grip, as a real wrap does. Nothing stands in front of the flowers.
const PAPERS: Paper[] = [
  // Two tall sheets behind, offset so both sets of corners show.
  { outline: upright, turn: 0.24, roll: -0.11, len: 4.1, half: 1.7, lean: [10, 18, 24], cup: 2.8, pleats: [3, 0.015], ruffle: 0, tone: 0.15 },
  { outline: upright, turn: -0.28, roll: 0.14, len: 3.85, half: 1.65, lean: [10, 19, 26], cup: 2.8, pleats: [3, 0.015], ruffle: 0, tone: 0 },
  // A sheet of tissue between them and the flowers.
  { outline: upright, turn: 0, len: 3.5, half: 1.45, lean: [8, 16, 22], cup: 2.5, pleats: [4, 0.015], ruffle: 0, tone: 1 },
  // A square on its corner at each side: its edge climbs away from the grip and frames the lower flowers.
  { outline: onCorner, turn: 1.7, len: 3.0, half: 1.35, lean: [28, 44, 52], cup: 1.8, pleats: [2, 0.02], ruffle: 0, tone: 0.05 },
  { outline: onCorner, turn: -1.75, len: 2.9, half: 1.3, lean: [28, 45, 54], cup: 1.8, pleats: [2, 0.02], ruffle: 0, tone: 0.2 },
  // The gather: a ring of clean-cut paper folding out over the grip, two layers, each set a little further out.
  ...[0, 1.25, -1.25, 2.5, -2.5].map((offset): Paper => ({
    outline: frill,
    turn: Math.PI + offset,
    len: 1.4,
    half: 1.05,
    lean: [30, 52, 70],
    cup: 1,
    pleats: [2, 0.03],
    ruffle: 0,
    tone: 0.1,
    r0: 0.34,
  })),
  ...[0.62, -0.62, 1.88, -1.88].map((offset): Paper => ({
    outline: frill,
    turn: Math.PI + offset,
    len: 1.1,
    half: 0.85,
    lean: [36, 60, 80],
    cup: 1,
    pleats: [2, 0.025],
    ruffle: 0,
    tone: 0.85,
    r0: 0.4,
  })),
  // Below the ribbon the paper is wrapped right round the stems.
  { outline: () => 1, turn: 0, len: 1.5, half: (Math.PI + 0.3) * 0.52, lean: [9, 2, -7], cup: 1, pleats: [11, 0.015], ruffle: 0, tone: 0.1, y0: -1.5, r0: GRIP },
];

const sheet = (p: Paper, i: number): Sheet => {
  const pose: Pose = { len: p.len, half: p.half, r0: p.r0 ?? 0.3, y0: p.y0 ?? -0.05, aB: p.lean[0] * D, aM: p.lean[1] * D, aT: p.lean[2] * D, cup: p.cup, roll: 0 };
  return {
    open: pose,
    closed: pose,
    outline: p.outline,
    droop: 0,
    spiral: 0.03,
    ruffle: p.ruffle,
    pleats: p.pleats,
    rMin: 0.05,
    rollFrom: 1,
    round: true,
    seed: 70 + i,
    m: new THREE.Matrix4().makeRotationY(Math.PI / 2 + p.turn).multiply(new THREE.Matrix4().makeRotationX(p.roll ?? 0)).elements,
  };
};

const blush = new THREE.Color("#f4c6cd");
const shade = new THREE.Color("#d99aa6");
const white = new THREE.Color("#fff8f3");

/** The paper the bouquet is wrapped in, and the bow that holds it. */
export function Wrap() {
  const { geometry, waist } = useMemo(() => {
    const g = sheetGeometry(PAPERS.map(sheet), 40, 26, (n, u, v, out) => {
      out.copy(shade).lerp(blush, 0.25 + 0.75 * v).lerp(white, PAPERS[n].tone); // deeper toward the gather
      out.multiplyScalar(0.94 + 0.06 * Math.cos(u * Math.PI * PAPERS[n].pleats[0])); // the folds catch the light
      if (Math.abs(u) > 0.93 || (PAPERS[n].outline === upright && v > 0.97)) out.lerp(white, 0.85); // a white border
    });
    g.pose(() => 1);
    // How wide the wrapped stems are where the ribbon goes round, so it sits on the paper.
    const p = g.geometry.attributes.position;
    const from = p.count - 41 * 27; // the sleeve is the last sheet
    let waist = 0;
    for (let i = from; i < p.count; i++) if (Math.abs(p.getY(i) - TIED) < 0.12) waist = Math.max(waist, Math.hypot(p.getX(i), p.getZ(i)));
    return { geometry: g.geometry, waist };
  }, []);

  return (
    <group position={TIE}>
      <mesh geometry={geometry} material={paperMaterial} castShadow receiveShadow frustumCulled={false} />
      {/* Tied on the wrapped stems, clear of the frill above. */}
      <group position-y={TIED}>
        <Ribbon radius={waist + 0.012} />
      </group>
    </group>
  );
}
