"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { TIE } from "@/lib/flowers/bouquet";
import type { Pose, Sheet } from "@/lib/flowers/sheets";
import { paperMaterial } from "./materials";
import { Ribbon } from "./Ribbon";
import { sheetGeometry } from "./sheetGeometry";

const D = Math.PI / 180;
const WAIST = -0.1; // where the cone starts, just under the ribbon
const AROUND = Math.PI + 0.32; // each sheet goes right round and overlaps itself at the front

// A sheet of paper rolled into a cone round the stems: it hides them completely, stands
// tall behind the flowers and is cut lower at the front, where they spill over its edge.
const cone = (inner: boolean): Sheet => {
  const tilt = (inner ? 36 : 38) * D;
  const len = inner ? 3.3 : 3.08;
  const r0 = inner ? 0.27 : 0.3;
  const top = r0 + len * Math.sin(tilt);
  const pose: Pose = { len, half: AROUND * top, r0, y0: WAIST, aB: tilt, aM: tilt, aT: tilt, cup: 1, roll: 0 };
  return {
    open: pose,
    closed: pose,
    outline: (v) => (r0 + v * len * Math.sin(tilt)) / top, // as wide as the cone is round, at every height
    droop: inner ? 0.32 : 0.38, // high at the back, scooped low at the front
    spiral: inner ? -0.03 : 0.03, // one end tucks just under the other
    ruffle: inner ? 0.12 : 0.05,
    pleats: inner ? [15, 0.06] : [9, 0.045],
    rMin: 0.05,
    rollFrom: 1,
    round: true,
    seed: inner ? 71 : 70,
    m: new THREE.Matrix4().makeRotationY(Math.PI / 2 + (inner ? 0.6 : 0)).elements, // spine to the back, seam to the front
  };
};

// Below the ribbon the paper is gathered into a narrow sleeve round the stems.
const sleeve = (): Sheet => {
  const pose: Pose = { len: 1.32, half: AROUND * 0.3, r0: 0.23, y0: -1.4, aB: 2 * D, aM: 3 * D, aT: 4 * D, cup: 1, roll: 0 };
  return { open: pose, closed: pose, outline: (v) => 0.78 + 0.22 * v, droop: 0, spiral: 0.03, ruffle: 0.03, pleats: [9, 0.02], rMin: 0.05, rollFrom: 1, round: true, seed: 72, m: new THREE.Matrix4().makeRotationY(Math.PI / 2).elements };
};

const blush = new THREE.Color("#f0d2c6");
const blushShade = new THREE.Color("#c99a90");
const tissue = new THREE.Color("#fdf6ee");

/** The paper the bouquet is wrapped in, and the bow that holds it. */
export function Wrap() {
  const { geometry, waist } = useMemo(() => {
    // 0: the outer cone, 1: the tissue lining it, 2: the sleeve
    const g = sheetGeometry([cone(false), cone(true), sleeve()], 72, 30, (n, u, v, out) => {
      if (n === 1) out.copy(tissue);
      else out.copy(blushShade).lerp(blush, n === 2 ? 0.2 : 0.35 + 0.65 * v); // deeper toward the gather
      out.multiplyScalar(0.94 + 0.06 * Math.cos(u * Math.PI * 9)); // the pleats catch the light
    });
    g.pose(() => 1);
    // How wide the wrap is where the ribbon goes round it.
    const p = g.geometry.attributes.position;
    let waist = 0;
    for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) < 0.08) waist = Math.max(waist, Math.hypot(p.getX(i), p.getZ(i)));
    return { geometry: g.geometry, waist };
  }, []);

  return (
    <group position={TIE}>
      <mesh geometry={geometry} material={paperMaterial} castShadow receiveShadow frustumCulled={false} />
      <Ribbon radius={waist} />
    </group>
  );
}
