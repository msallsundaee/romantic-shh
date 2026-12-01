"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PETAL_COLORS, petalGeometry, petalMaterial } from "./petal";
import { calm, frame, measure, middle, rng, widen } from "./shared";

const DRIFT = 16; // always in the air
const FALL = 40; // held back for the finale
const COUNT = DRIFT + FALL;

// All of them stay behind the bouquet: none can cross the flowers or come up to the lens when the camera moves in.
const r = rng(7);
const petals = Array.from({ length: COUNT }, (_, i) => {
  const drifting = i < DRIFT;
  const far = drifting ? Math.pow(r(), 1.3) : r() * 0.5; // 0 just behind the bouquet, 1 deep in the night
  return {
    far,
    behind: drifting ? 3 + far * 9 : 1.5 + far * 9,
    x: r(),
    y: r(),
    fall: (0.06 + r() * 0.08) * (calm ? 0.35 : 1), // world units a second, for the ones that drift
    delay: r() * 3.5, // seconds into the finale, for the ones that fall then
    cross: 4 + r() * 1.5, // seconds one of those takes from top to bottom
    sway: 0.2 + r() * 0.4,
    swaySpeed: (0.1 + r() * 0.15) * (calm ? 0.35 : 1),
    spin: (0.15 + r() * 0.35) * (calm ? 0.35 : 1),
    phase: r() * 6.28,
    size: drifting ? 0.09 + r() * 0.08 : 0.1 + r() * 0.08,
    color: PETAL_COLORS[Math.floor(r() * PETAL_COLORS.length)],
  };
});

const dummy = new THREE.Object3D();
const shade = new THREE.Color();
const finale = { due: false, began: -99, over: true };

/** A few loose petals drifting far behind the bouquet, and one gentle fall of them when every note is found. */
export function DriftingPetals({ finale: found }: { finale: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null!);

  useLayoutEffect(() => {
    // The deep ones lose light, which is what puts them far away.
    petals.forEach((p, i) => mesh.current.setColorAt(i, shade.copy(p.color).multiplyScalar(1 - 0.5 * p.far)));
    mesh.current.instanceColor!.needsUpdate = true;
    mesh.current.instanceMatrix.array.fill(0); // the finale's petals wait unseen
  }, []);

  useEffect(() => {
    if (found) finale.due = true;
  }, [found]);

  useFrame(({ camera, size, clock }) => {
    measure(camera, size);
    const t = clock.elapsedTime;
    if (finale.due) Object.assign(finale, { due: false, began: t, over: false });
    const since = t - finale.began;
    const falling = !finale.over;
    if (since > 10) finale.over = true; // one more pass below parks them, then they are left alone

    for (let i = 0; i < (falling ? COUNT : DRIFT); i++) {
      const p = petals[i];
      const halfH = frame.halfH * widen(p.behind) * 1.15;
      const top = middle(p.behind) + halfH;
      let y: number;
      let scale = p.size;
      if (i < DRIFT) y = top - ((p.y * 2 * halfH + t * p.fall) % (2 * halfH));
      else {
        const f = (since - p.delay) / p.cross; // 0 above the frame, 1 below it
        y = top - f * 2 * halfH;
        if (f < 0 || f > 1) scale = 0;
      }
      dummy.position.set((p.x * 2 - 1) * frame.halfW * widen(p.behind) * 1.1 + Math.sin(t * p.swaySpeed + p.phase) * p.sway, y, -p.behind);
      dummy.rotation.set(t * p.spin + p.phase, t * p.spin * 0.6 + p.phase * 2, Math.sin(t * p.swaySpeed + p.phase) * 0.8);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[petalGeometry, petalMaterial, COUNT]} frustumCulled={false} />;
}
