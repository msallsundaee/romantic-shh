"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { smooth, type Pose, type Sheet } from "@/lib/flowers/sheets";
import { ribbonMaterial } from "./materials";
import { sheetGeometry } from "./sheetGeometry";

const D = Math.PI / 180;
const TOWARD = new THREE.Vector3(0, 0, 1); // the bow faces the front

// A strap of satin leaving the knot along `along`, its face to the front. `bulge` is how it
// arcs toward the viewer on the way: [at the knot, in the middle, at the end], in degrees.
const strap = (along: THREE.Vector3, len: number, half: number, bulge: [number, number, number], rest: Partial<Sheet>): Sheet => {
  const pose: Pose = { len, half, r0: 0, y0: 0, aB: bulge[0] * D, aM: bulge[1] * D, aT: bulge[2] * D, cup: 0.5, roll: 0 };
  const y = along.clone().normalize();
  return {
    open: pose,
    closed: pose,
    outline: () => 1,
    droop: 0,
    spiral: 0,
    ruffle: 0.015,
    rMin: 1,
    seed: 80,
    // The sheet's outer side faces the viewer, so its edges curl away and it reads as full, not hollow.
    m: new THREE.Matrix4().makeBasis(TOWARD, y, new THREE.Vector3().crossVectors(TOWARD, y)).elements,
    ...rest,
  };
};

// A wing of the bow: narrow where the knot pinches it, full in the middle, curling back out of sight at the end.
const wing = (side: number) =>
  strap(new THREE.Vector3(side, 0.32, 0), 1.05, 0.26, [38, -8, -165], { outline: (v) => 0.32 + 0.68 * smooth(0, 0.42, v), seed: 81 + side });

// A tail: it falls from the knot, a little to one side, and ends on the slant.
const tail = (side: number) =>
  strap(new THREE.Vector3(side * 0.4, -1, 0), side < 0 ? 1.3 : 1.12, 0.14, [14, -4, 6], { outline: (v) => 0.6 + 0.4 * smooth(0, 0.25, v), slant: side * 0.18, ruffle: 0.02, seed: 85 + side });

/** A satin band round the wrap at `radius`, tied at the front in a bow: two wings, a knot, two tails. */
export function Ribbon({ radius }: { radius: number }) {
  const { band, bow } = useMemo(() => {
    // The band is a strip standing upright and rolled right round the stems.
    const round: Pose = { len: 0.22, half: (Math.PI + 0.1) * radius, r0: radius, y0: -0.11, aB: 0, aM: 0, aT: 0, cup: 1, roll: 0 };
    const hoop: Sheet = { open: round, closed: round, outline: () => 1, droop: 0, spiral: 0, ruffle: 0, rMin: 0.05, rollFrom: 1, round: true, seed: 79, m: new THREE.Matrix4().makeRotationY(Math.PI / 2).elements };
    const white = (_n: number, _u: number, _v: number, out: THREE.Color) => out.set("#ffffff");
    const band = sheetGeometry([hoop], 40, 2, white);
    const bow = sheetGeometry([wing(-1), wing(1), tail(-1), tail(1)], 10, 22, white);
    band.pose(() => 1);
    bow.pose(() => 1);
    return { band: band.geometry, bow: bow.geometry };
  }, [radius]);

  return (
    <>
      <mesh geometry={band} material={ribbonMaterial} castShadow />
      <group position={[0, 0, radius + 0.03]}>
        <mesh geometry={bow} material={ribbonMaterial} castShadow frustumCulled={false} />
        {/* The knot: a short wrap of the same satin, pinching the middle. */}
        <mesh material={ribbonMaterial} rotation-z={Math.PI / 2} scale={[1.1, 1, 0.72]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 0.15, 20]} />
        </mesh>
      </group>
    </>
  );
}
