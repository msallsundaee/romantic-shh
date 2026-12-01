"use client";
// TEMPORARY: see page.tsx. Flags: ?finale (after 3 s), ?zoom (camera moved in close), ?bare.
import { useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Atmosphere, burst } from "@/components/scene/atmosphere";
import { Rig } from "@/components/scene/Rig";

// Stand-ins for the flower heads, so occlusion can be judged.
const HEADS: [number, number, number, string][] = [
  [0, 1.7, 0.2, "#f3c4cf"],
  [-1.2, 1.1, 0.8, "#f4e9dc"],
  [1.2, 1.0, 0.8, "#a81c3c"],
  [0.1, 0.5, 1.5, "#e58aa6"],
  [-1.9, 0.6, -0.2, "#e9cfa6"],
  [1.9, 0.8, -0.3, "#b9a3e0"],
  [0.3, 2.1, -0.7, "#e58aa6"],
];

/** The camera as it is when zoomed in: 40% of the distance, looking at the flowers. */
function Close() {
  useFrame(({ camera }) => {
    if (camera.position.length() > 9) camera.position.multiplyScalar(0.4);
    camera.position.y += 0.9;
    camera.lookAt(0, 0.9, 0);
  });
  return null;
}

export default function Bench() {
  const q = new URLSearchParams(window.location.search);
  const [finale, setFinale] = useState(false);

  useEffect(() => {
    // For the screenshot scripts: fire one burst from the face of a chosen head, as the bouquet does.
    (window as unknown as { fire: (i: number, count?: number) => void }).fire = (i, count) => {
      const [x, y, z, color] = HEADS[i];
      burst(new THREE.Vector3(x, y + 0.2, z + 0.6), color, count);
    };
    if (!q.has("finale")) return;
    const id = window.setTimeout(() => setFinale(true), 3000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#030305" }}>
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 28, near: 1, far: 80 }}
        gl={{ antialias: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.toneMappingExposure = 1.1;
        }}
      >
        <Rig />
        {q.has("zoom") && <Close />}
        {!q.has("bare") && <Atmosphere finale={finale} />}
        <hemisphereLight args={["#3b3f8f", "#3a1f3a", 0.7]} />
        <directionalLight position={[-5, 3.4, 2.4]} color="#ffe0c0" intensity={3.6} />
        <directionalLight position={[4, 3, -4]} color="#9fb4ff" intensity={2.4} />
        {HEADS.map(([x, y, z, color], i) => (
          <mesh key={i} position={[x, y, z]}>
            <sphereGeometry args={[0.55, 24, 16]} />
            <meshStandardMaterial color={color} roughness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, -1.9, 0]}>
          <cylinderGeometry args={[0.28, 0.5, 3.4, 16]} />
          <meshStandardMaterial color="#3d5a34" roughness={0.6} />
        </mesh>
      </Canvas>
    </div>
  );
}
