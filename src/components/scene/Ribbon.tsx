"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { Pose, Sheet } from "@/lib/flowers/sheets";
import { ribbonMaterial } from "./materials";
import { sheetGeometry } from "./sheetGeometry";

const D = Math.PI / 180;
const flat = { droop: 0, spiral: 0, rMin: 1 };

// A loop of the bow: a strap that leaves the knot sideways, curls up and over, and comes back to it.
const loop = (side: number): Sheet => {
  const pose: Pose = { len: 1.5, half: 0.15, r0: 0.03, y0: 0, aB: 118 * D, aM: -5 * D, aT: -142 * D, cup: 2.5, roll: 0 };
  return {
    ...flat,
    open: pose,
    closed: pose,
    outline: (v) => 0.5 + 0.5 * Math.sin(Math.PI * v), // pinched where it meets the knot
    ruffle: 0.02,
    seed: 80 + side,
    // Out to one side, and laid nearly flat so the band's face shows from the front.
    m: new THREE.Matrix4().makeRotationX(72 * D).multiply(new THREE.Matrix4().makeRotationY(side > 0 ? 0 : Math.PI)).elements,
  };
};

// A tail: a strap that falls from the knot.
const tail = (side: number): Sheet => {
  const pose: Pose = { len: 1.35 - side * 0.14, half: 0.11, r0: 0.03, y0: 0, aB: 105 * D, aM: 156 * D, aT: (172 + side * 5) * D, cup: 0.7, roll: 0 };
  return {
    ...flat,
    open: pose,
    closed: pose,
    outline: (v) => 0.6 + 0.4 * Math.min(1, v * 4),
    droop: 0.1,
    ruffle: 0.07,
    seed: 90 + side,
    m: new THREE.Matrix4().makeRotationY(-Math.PI / 2 + side * 0.42).elements,
  };
};

/** A satin band round the wrap at `radius`, tied in a bow at the front. */
export function Ribbon({ radius }: { radius: number }) {
  const bow = useMemo(() => {
    const g = sheetGeometry([loop(-1), loop(1), tail(-1), tail(1)], 6, 26, (_n, _u, _v, out) => out.set("#ffffff"));
    g.pose(() => 1);
    return g.geometry;
  }, []);

  return (
    <>
      <mesh material={ribbonMaterial} rotation-x={Math.PI / 2} scale={[1, 1, 2.1]} castShadow>
        <torusGeometry args={[radius + 0.012, 0.05, 10, 40]} />
      </mesh>
      <group position={[0, 0, radius + 0.07]}>
        <mesh geometry={bow} material={ribbonMaterial} castShadow frustumCulled={false} />
        <mesh material={ribbonMaterial} scale={[1.15, 1, 0.8]}>
          <sphereGeometry args={[0.095, 14, 10]} />
        </mesh>
      </group>
    </>
  );
}
