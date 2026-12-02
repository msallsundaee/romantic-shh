"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PresentationControls } from "@react-three/drei";
import * as THREE from "three";
import { content } from "@/content";
import type { FlowerId } from "@/lib/flowers/ids";
import { Atmosphere } from "./atmosphere";
import { Bouquet } from "./Bouquet";
import { KEY_LIGHT, RIM_LIGHT } from "./materials";
import { Rig } from "./Rig";
import { signals } from "./signals";
import { attachZoom } from "./zoom";

export type SceneProps = {
  /** False on the landing screen: the bouquet waits in the dark, in bud. */
  playing: boolean;
  /** Increment to replay from the very start. */
  run: number;
  /** The letter is open: the bouquet drifts aside (left on wide screens, up on tall ones). */
  letter: boolean;
  /** Every note has been found: the sky answers. */
  finale: boolean;
  /** Development only: seconds to skip into the timeline. */
  startAt?: number;
  /** Fires once the WebGL scene has compiled and drawn its opening frame. */
  onReady?: () => void;
  /** Fires once per run, when the whole bouquet is open. */
  onBloomed: () => void;
  /** A flower was tapped: which one, and where in viewport CSS pixels. */
  onTouch: (flower: FlowerId, at: { x: number; y: number }) => void;
};

const MOON = new THREE.Color("#9fb0e6");
const LANTERN = new THREE.Color("#ffe4cc");

/** Lantern-warm from the front, moon-cool from behind. Before it is opened, only the moon. */
function Lights({ playing }: { playing: boolean }) {
  const key = useRef<THREE.DirectionalLight>(null!);
  const sky = useRef<THREE.HemisphereLight>(null!);
  const lit = useRef(0);
  useFrame(({ scene }, dt) => {
    // Holding the landing control brings the light up; letting go lets it fall again.
    lit.current = THREE.MathUtils.damp(lit.current, playing ? 1 : signals.charge * 0.8, playing ? 1.4 : 7, dt);
    key.current.intensity = THREE.MathUtils.lerp(0.45, 4, lit.current);
    key.current.color.lerpColors(MOON, LANTERN, lit.current); // cool moonlight in the dark, so whites stay white
    sky.current.intensity = THREE.MathUtils.lerp(0.2, 0.85, lit.current);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.04, 0.3, lit.current);
  });
  return (
    <>
      <hemisphereLight ref={sky} args={["#a79ca6", "#5a3a44", 0.12]} />
      <directionalLight
        ref={key}
        position={KEY_LIGHT}
        color="#ffe4cc"
        intensity={0.1}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={3}
      >
        <orthographicCamera attach="shadow-camera" args={[-3.8, 3.8, 3.8, -4.8, 1, 22]} />
      </directionalLight>
      <directionalLight position={RIM_LIGHT} color="#c3c8f0" intensity={1.1} />
    </>
  );
}

/** Wheel and pinch zoom on the canvas. Reports pinching, so a pinch does not also spin the bouquet. */
function Zoom({ onPinch }: { onPinch: (active: boolean) => void }) {
  const canvas = useThree((three) => three.gl.domElement);
  useEffect(() => attachZoom(canvas, onPinch), [canvas, onPinch]);
  return null;
}

/** Reports readiness once two real WebGL frames have painted (after geometry & shader compile). */
function ReadySignal({ onReady }: { onReady?: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    if (frames.current > 2) return;
    frames.current += 1;
    if (frames.current === 2) onReady?.();
  });
  return null;
}

function Scene({ letter, finale, onReady, ...bouquet }: SceneProps) {
  const [pinching, setPinching] = useState(false);

  // Without WebGL the canvas would throw and take the whole page with it; say so instead.
  const supported = useMemo(() => !!document.createElement("canvas").getContext("webgl2"), []);
  useEffect(() => {
    if (!supported) onReady?.();
  }, [supported, onReady]);

  if (!supported)
    return <p style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: "2rem", textAlign: "center" }}>{content.unsupported}</p>;

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.5]}
      camera={{ fov: 28, near: 0.5, far: 80 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping; // keeps the colours true
        gl.toneMappingExposure = 1.1;
      }}
    >
      <color attach="background" args={["#050507"]} />
      <ReadySignal onReady={onReady} />
      <Rig letter={letter} still={!bouquet.playing} />
      <Zoom onPinch={setPinching} />
      <Atmosphere finale={finale} />
      <Lights playing={bouquet.playing} />

      {/* A small painted sky for soft reflections: no image to download. */}
      <Environment resolution={64}>
        <color attach="background" args={["#241a3d"]} />
        <Lightformer form="rect" intensity={3} color="#ffd9b8" position={[-5, 4, 3]} scale={8} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2} color="#8ea2ff" position={[5, 1, -4]} scale={6} target={[0, 0, 0]} />
      </Environment>

      <PresentationControls enabled={!pinching} global speed={1.3} polar={[-0.2, 0.3]} azimuth={[-Infinity, Infinity]}>
        <Bouquet {...bouquet} />
      </PresentationControls>
    </Canvas>
  );
}

export default memo(Scene);
