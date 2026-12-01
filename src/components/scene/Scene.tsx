"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, PresentationControls } from "@react-three/drei";
import * as THREE from "three";
import { content } from "@/content";
import { DriftingPetals } from "./DriftingPetals";
import { KEY_LIGHT, RIM_LIGHT } from "./materials";
import { Rose, type RoseProps } from "./Rose";

export type SceneProps = RoseProps & {
  /** The letter is open: the flower drifts aside to make room for it. */
  letter: boolean;
};

const ELEVATION = (22 * Math.PI) / 180; // we look slightly down, into the flower

/** Frames the flower for any screen shape, and eases it aside while the letter is open. */
function Rig({ letter }: { letter: boolean }) {
  const shift = useRef(0);
  useFrame(({ camera, size, scene }, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const span = 2 * Math.tan((cam.fov * Math.PI) / 360); // visible height per unit of distance
    const distance = Math.max(4.7 / span, 3.3 / (span * aspect)); // fit the bloom's height when wide, its width when tall
    const y = 0.4 - 0.1 * distance * span; // the bloom sits a little above centre
    cam.position.set(0, y + distance * Math.sin(ELEVATION), distance * Math.cos(ELEVATION));
    cam.lookAt(0, y, 0);

    shift.current = THREE.MathUtils.damp(shift.current, letter ? 0.2 : 0, 1.5, dt);
    const wide = aspect > 1;
    cam.setViewOffset(size.width, size.height, wide ? shift.current * size.width : 0, wide ? 0 : shift.current * size.height, size.width, size.height);

    const fog = scene.fog as THREE.Fog; // the haze begins just behind the flower
    fog.near = distance + 1.3;
    fog.far = distance + 7.5;
  });
  return null;
}

export default function Scene({ letter, ...rose }: SceneProps) {
  // Without WebGL the canvas would throw and take the whole page with it; say so instead.
  const supported = useMemo(() => !!document.createElement("canvas").getContext("webgl2"), []);
  if (!supported)
    return <p style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: "2rem", textAlign: "center", fontStyle: "italic" }}>{content.unsupported}</p>;

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ fov: 28, near: 1, far: 60 }}
      gl={{ alpha: true, antialias: true }}
      frameloop={rose.playing ? "always" : "demand"}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping; // keeps the pinks pink
        gl.toneMappingExposure = 1.12;
      }}
    >
      <fog attach="fog" args={["#f1e4da", 10, 22]} />
      <Rig letter={letter} />

      <hemisphereLight args={["#ffe9e2", "#f0a8a6", 0.3]} />
      <directionalLight
        position={KEY_LIGHT}
        color="#ffe6cc"
        intensity={4.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={3}
      >
        <orthographicCamera attach="shadow-camera" args={[-2.6, 2.6, 2.6, -3.6, 1, 16]} />
      </directionalLight>
      <directionalLight position={RIM_LIGHT} color="#ffc2ad" intensity={1.8} />

      {/* A small painted sky for soft reflections: no image to download. */}
      <Environment resolution={64} environmentIntensity={0.28}>
        <color attach="background" args={["#f3cfcb"]} />
        <Lightformer form="rect" intensity={3} color="#ffe0bd" position={[-5, 4, 3]} scale={8} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.5} color="#ffc7bb" position={[5, 1, -4]} scale={6} target={[0, 0, 0]} />
      </Environment>

      <PresentationControls global speed={1.3} polar={[-0.3, 0.35]} azimuth={[-Infinity, Infinity]}>
        <Rose {...rose} />
      </PresentationControls>
      <DriftingPetals />
    </Canvas>
  );
}
