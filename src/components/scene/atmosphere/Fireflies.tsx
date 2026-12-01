"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { calm, frame, glow, measure, middle, rng, widen } from "./shared";

const COUNT = 10;

// Each firefly: where it lives (x, y as fractions of the frame; how far behind the bouquet) and its temperament.
const r = rng(21);
const flies = Array.from({ length: COUNT }, () => ({
  x: r(),
  y: r(),
  behind: 1.2 + r() * 7, // never in front: nothing here can drift up to the lens when the camera moves in
  phase: r() * 6.28,
  pace: (0.05 + r() * 0.08) * (calm ? 0.35 : 1), // how quickly it wanders
  blink: 0.3 + r() * 0.5,
  size: 0.12 + r() * 0.1,
}));

const position = new Float32Array(COUNT * 3);
const color = new Float32Array(COUNT * 3);
const size = new Float32Array(flies.map((f) => f.size));
const geometry = new THREE.BufferGeometry()
  .setAttribute("position", new THREE.BufferAttribute(position, 3))
  .setAttribute("aColor", new THREE.BufferAttribute(color, 3))
  .setAttribute("aSize", new THREE.BufferAttribute(size, 1));

/** A few dim, warm motes wandering slowly behind the bouquet. */
export function Fireflies() {
  useFrame(({ camera, size: screen, viewport, clock }) => {
    measure(camera, screen);
    const t = clock.elapsedTime;
    glow.uniforms.uScale.value = (screen.height * viewport.dpr) / (2 * frame.tan);

    flies.forEach((f, i) => {
      const o = i * 3;
      const w = t * f.pace;
      const k = widen(f.behind) * 1.05;
      position[o] = (f.x * 2 - 1) * frame.halfW * k + Math.sin(w + f.phase) * 0.9 + Math.sin(w * 2.3 + f.phase * 3) * 0.3;
      position[o + 1] = middle(f.behind) + (f.y * 2 - 1) * frame.halfH * k + Math.sin(w * 1.3 + f.phase * 1.7) * 0.7;
      position[o + 2] = -f.behind + Math.sin(w * 0.8 + f.phase * 2.3) * 0.5;

      // Each breathes its light in and out at its own pace, and now and then goes dark for a while.
      const breath = 0.5 + 0.5 * Math.sin(t * f.blink + f.phase);
      const awake = THREE.MathUtils.smoothstep(Math.sin(t * f.blink * 0.21 + f.phase * 5), -0.6, 0.1);
      const light = (0.2 + 0.8 * breath * breath) * (0.1 + 0.9 * awake) * (0.6 - 0.035 * f.behind);
      color[o] = light;
      color[o + 1] = 0.76 * light;
      color[o + 2] = 0.34 * light;
    });
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aColor.needsUpdate = true;
  });

  return <points geometry={geometry} material={glow} frustumCulled={false} />;
}
