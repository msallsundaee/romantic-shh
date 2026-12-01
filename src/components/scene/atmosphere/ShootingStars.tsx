"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { frame, measure, screenQuad, screenVertex } from "./shared";

const SLOTS = 3; // how many can cross the sky at once

const material = new THREE.ShaderMaterial({
  uniforms: {
    uAspect: { value: 1.6 },
    uHead: { value: Array.from({ length: SLOTS }, () => new THREE.Vector2()) },
    uDir: { value: Array.from({ length: SLOTS }, () => new THREE.Vector2(1, 0)) },
    uTail: { value: Array.from({ length: SLOTS }, () => new THREE.Vector2(0.1, 0)) }, // length, brightness
  },
  vertexShader: screenVertex,
  fragmentShader: /* glsl */ `
    uniform float uAspect;
    uniform vec2 uHead[${SLOTS}], uDir[${SLOTS}], uTail[${SLOTS}];
    varying vec2 vUv;
    void main() {
      vec2 p = vec2(vUv.x * uAspect, vUv.y);
      float sum = 0.0;
      for (int i = 0; i < ${SLOTS}; i++) {
        vec2 d = p - uHead[i];
        float along = -dot(d, uDir[i]); // how far behind the head
        float across = abs(d.x * uDir[i].y - d.y * uDir[i].x);
        float f = clamp(1.0 - along / uTail[i].x, 0.0, 1.0) * step(0.0, along);
        float tail = smoothstep(0.0004 + 0.002 * f, 0.0, across) * f * f; // thins and dims to nothing
        sum += (tail * 1.6 + exp(-dot(d, d) / 0.00003)) * uTail[i].y;
      }
      gl_FragColor = vec4(vec3(0.9, 0.94, 1.0) * sum, 1.0);
    }`,
  blending: THREE.AdditiveBlending,
  transparent: true,
  depthWrite: false, // depth-tested at the far plane, so the bouquet stays in front of it
  toneMapped: false,
});

const stars = Array.from({ length: SLOTS }, () => ({ born: -99, life: 1, x: 0, y: 0, dx: 1, dy: 0, travel: 0.4, tail: 0.2 }));
const sky = { next: 6, shower: 0, showerNext: 0 };

function launch(now: number) {
  const s = stars.find((s) => now > s.born + s.life);
  if (!s) return;
  const leftward = Math.random() < 0.5;
  const fall = 0.12 + Math.random() * 0.36; // radians below level, shallow enough to stay in the upper sky
  s.born = now;
  s.life = 0.55 + Math.random() * 0.45;
  s.dx = Math.cos(fall) * (leftward ? -1 : 1);
  s.dy = -Math.sin(fall);
  s.travel = 0.3 + Math.random() * 0.35;
  s.tail = 0.16 + Math.random() * 0.18;
  s.x = frame.aspect * (leftward ? 0.35 + Math.random() * 0.6 : 0.05 + Math.random() * 0.6);
  s.y = 0.7 + Math.random() * 0.27;
}

/** Now and then a star falls. When every note has been found, a whole shower of them. */
export function ShootingStars({ finale }: { finale: boolean }) {
  const mesh = useRef<THREE.Mesh>(null!);

  useEffect(() => {
    if (finale) sky.shower = 10;
  }, [finale]);

  useFrame(({ camera, size, clock }) => {
    measure(camera, size);
    const now = clock.elapsedTime;
    if (sky.shower > 0 && now > sky.showerNext) {
      launch(now);
      sky.shower--;
      sky.showerNext = now + 0.35 + Math.random() * 0.5;
      sky.next = now + 10;
    } else if (now > sky.next) {
      launch(now);
      sky.next = now + 8 + Math.random() * 8;
    }

    const u = material.uniforms;
    u.uAspect.value = frame.aspect;
    let any = false;
    stars.forEach((s, i) => {
      const t = (now - s.born) / s.life;
      const alive = t >= 0 && t <= 1;
      any ||= alive;
      const arc = Math.sin(Math.PI * (alive ? t : 0)); // swells, then burns out
      const gone = s.travel * (1 - (1 - t) * (1 - t)); // fast at first
      u.uHead.value[i].set(s.x + s.dx * gone, s.y + s.dy * gone);
      u.uDir.value[i].set(s.dx, s.dy);
      u.uTail.value[i].set(s.tail * (0.25 + 0.75 * arc), Math.sqrt(arc));
    });
    mesh.current.visible = any; // costs nothing while the sky is quiet
  });

  return <mesh ref={mesh} geometry={screenQuad} material={material} renderOrder={-999} frustumCulled={false} />;
}
