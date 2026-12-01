// What the pieces of the night have in common.
import * as THREE from "three";

/** Seeded, so it is the same sky on every visit. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The visitor asked for less motion: everything drifts slower. */
export const calm = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The frame the bouquet is composed in, worked out from the screen's shape alone: half its height and
 * width in world units where the bouquet stands, and how far back the camera sits at rest. Because it
 * ignores where the camera actually is, everything placed with it holds still when the camera zooms in.
 */
export const frame = { aspect: 1.6, tan: 0.25, halfH: 3.5, halfW: 5.6, distance: 14, centre: -0.2 };

export function measure(camera: THREE.Camera, size: { width: number; height: number }) {
  frame.tan = Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360);
  frame.aspect = size.width / size.height;
  frame.halfH = Math.max(3.5, 2.5 / frame.aspect); // the bouquet is given about 7 of height, or 5 of width
  frame.halfW = frame.halfH * frame.aspect;
  frame.distance = frame.halfH / frame.tan;
  frame.centre = -0.2 - 0.12 * (2 * frame.halfH - 7); // on a tall screen the bouquet sits above the middle (as in Rig.tsx)
}

/** How much wider the view is `behind` world units past the bouquet than at the bouquet itself. */
export const widen = (behind: number) => (frame.distance + behind) / frame.distance;
/** The middle of the view at that depth: the camera looks slightly down, so it sinks with distance. */
export const middle = (behind: number) => frame.centre - behind * 0.27;

/** A quad that covers the screen whatever the camera is doing, at the very back of the depth range. */
export const screenQuad = new THREE.PlaneGeometry(2, 2);
export const screenVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }`;

/** Soft additive motes; fireflies and sparks share it. `aSize` is a diameter in world units. */
export const glow = new THREE.ShaderMaterial({
  uniforms: { uScale: { value: 1000 } }, // pixels per world unit at a depth of one
  vertexShader: /* glsl */ `
    attribute vec3 aColor;
    attribute float aSize;
    uniform float uScale;
    varying vec3 vColor;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = aSize * uScale / -mv.z;
      vColor = aColor;
    }`,
  fragmentShader: /* glsl */ `
    varying vec3 vColor;
    void main() {
      float r = length(gl_PointCoord - 0.5) * 2.0;
      float halo = exp(-r * r * 5.0) * 0.5 + exp(-r * r * 70.0); // a wide breath of light around a hard little core
      gl_FragColor = vec4(vColor * halo * smoothstep(1.0, 0.55, r), 1.0);
    }`,
  blending: THREE.AdditiveBlending,
  transparent: true,
  depthWrite: false,
  toneMapped: false,
});
