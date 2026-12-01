"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PETALS, RACHIS, leafSheets, petalSheets, sepalSheets } from "@/lib/rose/anatomy";
import { clamp01, lerp } from "@/lib/rose/sheets";
import { leafMaterial, paintLeaf, paintPetal, paintSepal, petalMaterial, stemMaterial } from "./materials";
import { sheetGeometry } from "./sheetGeometry";

/* ── The timeline, in seconds ─────────────────────────────────────────────── */
const GROW = [0.3, 6.5]; // the stem rises, carrying the bud
const LEAF_UNFOLD = 5; // each leaf, from the moment the stem passes it
const SEPALS = [8.5, 13.5]; // the green sepals let go of the bud
const BLOOM = [10, 25]; // outer petals first, the heart last
const BLOOMED_AT = 25.5;

const STEM = new THREE.CatmullRomCurve3(
  [
    [1.6, -9.2, 0.4], // far below the frame, so its cut end is never seen
    [1.15, -6, 0.35],
    [0.62, -3.9, 0.3],
    [0.16, -2.1, 0.06],
    [-0.06, -0.8, -0.17],
    [0, 0, 0], // the flower sits here, tipped a little toward the viewer
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
);
const STEM_SEGMENTS = 160;
const SPROUT = 0.6; // how far up the stem the bud already is when it first comes into view
const STEM_SIDES = 8;

/** Where each leaf joins the stem (0 = foot, 1 = flower), which way it faces, how big. */
const LEAVES = [
  { at: 0.65, turn: -0.5, size: 0.95 },
  { at: 0.757, turn: 3.6, size: 1 },
  { at: 0.832, turn: 0.9, size: 0.72 },
];

/** The stem as a tube that thins toward the flower. */
function taperedStem() {
  const tube = new THREE.TubeGeometry(STEM, STEM_SEGMENTS, 0.036, STEM_SIDES);
  const p = tube.attributes.position;
  const v = new THREE.Vector3();
  const centre = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const along = Math.floor(i / (STEM_SIDES + 1)) / STEM_SEGMENTS;
    STEM.getPointAt(along, centre);
    p.setXYZ(i, ...v.fromBufferAttribute(p, i).sub(centre).multiplyScalar(lerp(1.35, 0.8, along)).add(centre).toArray());
  }
  return tube;
}

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2);
const unease = (p: number) => (p < 0.5 ? Math.cbrt(p / 4) : 1 - Math.cbrt((1 - p) / 4));
const UP = new THREE.Vector3(0, 1, 0);
const tangent = new THREE.Vector3();

export type RoseProps = {
  playing: boolean;
  run: number;
  pulse: number;
  startAt?: number;
  onBloomed: () => void;
  onTouch: () => void;
};

export function Rose({ playing, run, pulse, startAt = 0, onBloomed, onTouch }: RoseProps) {
  const parts = useMemo(
    () => ({
      petals: sheetGeometry(petalSheets(), 20, 24, paintPetal),
      sepals: sheetGeometry(sepalSheets(), 8, 16, paintSepal),
      leaves: LEAVES.map((_, i) => sheetGeometry(leafSheets(i + 1), 8, 24, paintLeaf)),
      stem: taperedStem(),
      rachis: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(RACHIS.map((p) => new THREE.Vector3(...p))), 12, 0.012, 5),
      hip: new THREE.SphereGeometry(0.105, 20, 14),
    }),
    [],
  );

  const plant = useRef<THREE.Group>(null!);
  const head = useRef<THREE.Group>(null!);
  const leaves = useRef<THREE.Group[]>([]);
  const clock = useRef({ t: 0, breath: 1, done: false });

  useEffect(() => {
    clock.current = { t: startAt, breath: 1, done: false };
  }, [run, startAt]);

  useEffect(() => {
    if (pulse) clock.current.breath = 0;
  }, [pulse]);

  useFrame((_, dt) => {
    const c = clock.current;
    if (playing) c.t += Math.min(dt, 0.05);

    // 1. The stem grows into view, the bud riding its tip.
    const grown = lerp(SPROUT, 1, ease(clamp01((c.t - GROW[0]) / (GROW[1] - GROW[0]))));
    parts.stem.setDrawRange(0, Math.ceil(grown * STEM_SEGMENTS) * STEM_SIDES * 6);
    STEM.getPointAt(grown, head.current.position);
    head.current.quaternion.setFromUnitVectors(UP, STEM.getTangentAt(grown, tangent));

    // 2. Each leaf unfolds once the stem has passed it.
    LEAVES.forEach((leaf, i) => {
      const passed = GROW[0] + (GROW[1] - GROW[0]) * unease(clamp01((leaf.at - SPROUT) / (1 - SPROUT))) + 0.15;
      const k = ease(clamp01((c.t - passed) / LEAF_UNFOLD));
      const group = leaves.current[i];
      group.visible = k > 0;
      group.scale.setScalar(leaf.size * (0.05 + 0.95 * k));
      group.rotation.z = lerp(1.35, 0.5, k); // from pressed against the stem to reaching out
      parts.leaves[i].pose(() => k);
    });

    // A touch makes the whole flower draw in a little and let go again.
    if (c.breath < 1) c.breath = Math.min(1, c.breath + dt / 1.8);
    const breath = 1 - 0.05 * Math.sin(Math.PI * c.breath);

    // 3–5. Sepals release, outer petals open, the inner ones follow.
    const released = ease(clamp01((c.t - SEPALS[0]) / (SEPALS[1] - SEPALS[0])));
    parts.sepals.pose(() => released * breath);
    const bloom = clamp01((c.t - BLOOM[0]) / (BLOOM[1] - BLOOM[0]));
    parts.petals.pose((n) => ease(clamp01((bloom - (1 - n / (PETALS - 1)) * 0.5) / 0.5)) * breath);

    if (!c.done && c.t >= BLOOMED_AT) {
      c.done = true;
      onBloomed();
    }

    // It is never quite still.
    plant.current.rotation.set(Math.sin(c.t * 0.43) * 0.008, Math.sin(c.t * 0.12) * 0.2, Math.sin(c.t * 0.6) * 0.012);
  });

  return (
    <group ref={plant}>
      <mesh geometry={parts.stem} material={stemMaterial} castShadow receiveShadow frustumCulled={false} />
      {LEAVES.map((leaf, i) => (
        <group key={i} position={STEM.getPointAt(leaf.at)} rotation={[0, leaf.turn, 0]}>
          <group
            visible={false}
            ref={(group) => {
              if (group) leaves.current[i] = group;
            }}
          >
            <mesh geometry={parts.rachis} material={stemMaterial} castShadow />
            <mesh geometry={parts.leaves[i].geometry} material={leafMaterial} castShadow receiveShadow frustumCulled={false} />
          </group>
        </group>
      ))}
      <group ref={head}>
        <mesh geometry={parts.hip} material={stemMaterial} position-y={-0.09} scale={[1, 1.45, 1]} castShadow />
        <mesh geometry={parts.sepals.geometry} material={leafMaterial} castShadow receiveShadow frustumCulled={false} />
        <mesh geometry={parts.petals.geometry} material={petalMaterial} castShadow receiveShadow frustumCulled={false} />
        {/* What a tap actually lands on; a drag that ends here is not a tap. */}
        <mesh visible={false} position-y={0.4} scale={[1.25, 0.75, 1.25]} onClick={(e) => e.delta < 6 && onTouch()}>
          <sphereGeometry args={[1, 12, 8]} />
        </mesh>
      </group>
    </group>
  );
}
