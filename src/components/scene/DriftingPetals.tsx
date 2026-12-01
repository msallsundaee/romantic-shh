"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { petalSheets } from "@/lib/rose/anatomy";
import { rng } from "@/lib/rose/sheets";
import { paintPetal, petalMaterial } from "./materials";
import { sheetGeometry } from "./sheetGeometry";

const COUNT = 11;
const FALL = 10; // height of the column they fall through before coming round again
const dummy = new THREE.Object3D();

/** A few loose petals, far behind the flower, falling slowly through the haze. */
export function DriftingPetals() {
  const mesh = useRef<THREE.InstancedMesh>(null!);

  const { geometry, petals } = useMemo(() => {
    const one = sheetGeometry([petalSheets()[26]], 10, 12, (_n, u, v, out) => paintPetal(26, u, v, out));
    one.pose(() => 1);
    one.geometry.center();
    const r = rng(7);
    const petals = Array.from({ length: COUNT }, () => ({
      x: (r() - 0.5) * 11,
      z: -2 - r() * 5.5,
      offset: r() * FALL,
      fall: 0.05 + r() * 0.07,
      spin: 0.12 + r() * 0.25,
      phase: r() * 6.28,
      size: 0.12 + r() * 0.09,
    }));
    return { geometry: one.geometry, petals };
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    petals.forEach((p, i) => {
      dummy.position.set(p.x + Math.sin(t * 0.2 + p.phase) * 0.5, FALL / 2 - ((p.offset + t * p.fall) % FALL), p.z);
      dummy.rotation.set(t * p.spin + p.phase, t * p.spin * 0.7, p.phase);
      dummy.scale.setScalar(p.size);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geometry, petalMaterial, COUNT]} frustumCulled={false} />;
}
