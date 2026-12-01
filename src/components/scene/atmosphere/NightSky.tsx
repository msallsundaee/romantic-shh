"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { calm, frame, measure, screenQuad, screenVertex } from "./shared";

// Colours here are written as they should appear on screen; this layer is not tone mapped.
const material = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uDpr: { value: 1 },
    uAspect: { value: 1.6 },
    uSpan: { value: 0.15 }, // screen heights per world unit, at the bouquet
    uFoot: { value: new THREE.Vector2(0.5, 0.35) }, // where the bouquet's foot is on screen
  },
  vertexShader: screenVertex,
  fragmentShader: /* glsl */ `
    uniform float uTime, uDpr, uAspect, uSpan;
    uniform vec2 uFoot;
    varying vec2 vUv;

    float hash(vec2 p) {
      vec3 q = fract(vec3(p.xyx) * 0.1031);
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }

    // One star at most per cell, kept clear of the cell's edges so it is never cut.
    vec3 stars(vec2 px, float cell, float density, float size) {
      vec2 id = floor(px / cell);
      if (hash(id + cell) > density) return vec3(0.0);
      vec2 c = (id + 0.22 + 0.56 * vec2(hash(id + 17.0), hash(id + 31.0))) * cell;
      float mag = pow(hash(id + 47.0), 3.0); // most are faint, a few are bright
      float d = length(px - c);
      float r = size * (0.5 + mag);
      float twinkle = 0.8 + 0.2 * sin(uTime * (0.12 + 0.5 * hash(id + 59.0)) + 6.283 * hash(id + 71.0));
      vec3 tint = mix(vec3(1.0), vec3(1.0, 0.93, 0.84), hash(id + 83.0)); // white to warm white, nothing else
      return tint * twinkle * (0.34 + 0.72 * mag) * (smoothstep(r, 0.0, d) + 0.25 * mag * exp(-d * d / (r * r * 8.0)));
    }

    void main() {
      // Near-black, top to bottom: #030305 to #0c0a0e.
      vec3 col = mix(vec3(0.047, 0.039, 0.055), vec3(0.012, 0.012, 0.020), smoothstep(0.0, 0.85, vUv.y));

      // The faintest warmth low behind the bouquet. If it can be pointed at, it is too strong.
      vec2 q = (vUv - uFoot) * vec2(uAspect, 1.35) / uSpan;
      col += vec3(1.0, 0.56, 0.32) * exp(-dot(q, q) / 16.0) * 0.02;

      // Stars thin out toward the horizon.
      vec2 px = gl_FragCoord.xy / uDpr;
      float high = smoothstep(0.0, 0.9, vUv.y);
      vec3 s = stars(px, 23.0, 0.05 + 0.155 * high, 0.95) + stars(px, 51.0, 0.06 + 0.18 * high, 1.35) + stars(px, 127.0, 0.23 * high, 1.9);
      col += s * (0.4 + 0.6 * high);

      col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 200.0; // dither: dark gradients band without it
      gl_FragColor = vec4(col, 1.0);
    }`,
  depthTest: false,
  depthWrite: false,
  toneMapped: false,
});

const foot = new THREE.Vector3();

/** The backdrop: a near-black gradient and a quiet field of stars, in one screen-filling pass. */
export function NightSky() {
  useFrame(({ camera, size, viewport, clock }) => {
    measure(camera, size);
    const u = material.uniforms;
    u.uTime.value = clock.elapsedTime * (calm ? 0.3 : 1);
    u.uDpr.value = viewport.dpr;
    u.uAspect.value = frame.aspect;
    u.uSpan.value = 1 / (2 * camera.position.length() * frame.tan);
    foot.set(0, -1.3, -1).project(camera); // follows the bouquet when the letter pushes it aside
    u.uFoot.value.set(foot.x * 0.5 + 0.5, foot.y * 0.5 + 0.5);
  });
  return <mesh geometry={screenQuad} material={material} renderOrder={-1000} frustumCulled={false} />;
}
