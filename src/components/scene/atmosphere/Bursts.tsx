"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { petalGeometry, petalMaterial } from "./petal";
import { frame, glow, measure, middle, widen } from "./shared";

/* ── Sparks ───────────────────────────────────────────────────────────────────
   A firework is a shell of sparks leaving one point at about the same speed. Each spark's whole
   flight is worked out on the graphics card from where and when it started, so nothing is moved
   here frame by frame; and each is drawn as a short run of points along its own recent path,
   which is its trail. The pool is fixed and reused in a ring. */
const SPARKS = 640; // in the air at once, across every firework
const TRAIL = 14; // points per spark: the head and the fading streak behind it
const LAG = 0.011; // seconds between one point of a trail and the next: close enough to read as a line
const POINTS = SPARKS * TRAIL;

const origin = new Float32Array(POINTS * 3);
const velocity = new Float32Array(POINTS * 3);
const spark = new Float32Array(POINTS * 4); // born, life, seconds behind the head, size
const colour = new Float32Array(POINTS * 3);
for (let i = 0; i < POINTS; i++) spark.set([-99, 1, 0, 0], i * 4); // long burnt out

const sparks = new THREE.BufferGeometry()
  .setAttribute("position", new THREE.BufferAttribute(origin, 3))
  .setAttribute("aVelocity", new THREE.BufferAttribute(velocity, 3))
  .setAttribute("aSpark", new THREE.BufferAttribute(spark, 4))
  .setAttribute("aColor", new THREE.BufferAttribute(colour, 3));

const fire = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uScale: glow.uniforms.uScale },
  vertexShader: /* glsl */ `
    attribute vec3 aVelocity;
    attribute vec3 aColor;
    attribute vec4 aSpark;
    uniform float uTime, uScale;
    varying vec3 vColor;
    const float DRAG = 2.3;
    const vec3 SINK = vec3(0.0, -0.55, 0.0); // what every spark ends up doing: drifting down
    void main() {
      float age = uTime - aSpark.x - aSpark.z; // a trail point is the spark, a moment ago
      float left = 1.0 - age / aSpark.y;
      if (age < 0.0 || left <= 0.0) {
        gl_Position = vec4(0.0, 0.0, 2.0, 1.0); // outside the view
        gl_PointSize = 0.0;
        return;
      }
      vec3 p = position + (aVelocity - SINK) * (1.0 - exp(-DRAG * age)) / DRAG + SINK * age;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      float head = 1.0 - aSpark.z / ${(TRAIL * LAG).toFixed(3)}; // 1 at the head, falling toward the tail's end
      gl_PointSize = aSpark.w * (0.3 + 0.7 * head) * uScale / max(-mv.z, 7.0); // stops swelling when the camera moves in close
      vColor = aColor * (1.0 + 0.7 * head * left) * left * sqrt(left) * head * head * 0.75; // hottest at the head, when new
    }`,
  fragmentShader: glow.fragmentShader,
  blending: THREE.AdditiveBlending,
  transparent: true,
  depthWrite: false,
  toneMapped: false,
});

/* ── Petals ───────────────────────────────────────────────────────────────── */
const PETALS = 96;
const pPos = new Float32Array(PETALS * 3);
const pVel = new Float32Array(PETALS * 3);
const pSpin = new Float32Array(PETALS * 4); // axis, speed
const pLife = new Float32Array(PETALS * 2); // seconds left, seconds given
const pSize = new Float32Array(PETALS);

const pool = {
  now: 0,
  spark: 0,
  petal: 0,
  until: 0, // when the last spark in the air burns out
  petals: false,
  mesh: null as THREE.InstancedMesh | null,
  eye: new THREE.Vector3(0, 3, 13),
};
const show = { left: 0, next: 0 }; // the finale's fireworks still to come
const tint = new THREE.Color();
const white = new THREE.Color(1, 1, 1);
const dummy = new THREE.Object3D();
const axis = new THREE.Vector3();
const toEye = new THREE.Vector3();
const spot = new THREE.Vector3();

/** One shell of sparks. `toward` keeps most of it on the viewer's side, for one opening over a flower. */
function shell(at: THREE.Vector3, c: THREE.Color, rays: number, speed: number, life: number, size: number, toward: boolean) {
  for (let n = 0; n < rays; n++) {
    axis.randomDirection();
    if (toward && axis.dot(toEye.subVectors(pool.eye, at)) < 0 && Math.random() < 0.75) axis.negate();
    axis.multiplyScalar(speed * (0.86 + Math.random() * 0.28));
    const lasts = life * (0.75 + Math.random() * 0.5);
    for (let j = 0; j < TRAIL; j++) {
      const i = pool.spark * TRAIL + j;
      at.toArray(origin, i * 3);
      axis.toArray(velocity, i * 3);
      c.toArray(colour, i * 3);
      spark[i * 4] = pool.now;
      spark[i * 4 + 1] = lasts;
      spark[i * 4 + 2] = j * LAG;
      spark[i * 4 + 3] = size;
    }
    pool.spark = (pool.spark + 1) % SPARKS;
  }
  pool.until = Math.max(pool.until, pool.now + life * 1.25 + TRAIL * LAG);
  for (const name in sparks.attributes) sparks.attributes[name].needsUpdate = true;
}

/**
 * A small firework opening over a flower, and a few of its petals let go. `count` scales it:
 * 14 is a proper little firework, 8 a modest one.
 */
export function burst(at: THREE.Vector3, color: THREE.ColorRepresentation, count = 24) {
  // Sparks are a lighter tint of the colour, written as it should appear on screen (they are not tone mapped).
  tint.set(color).lerp(white, 0.3).convertLinearToSRGB();
  shell(at, tint, count * 3, 1.5 + count * 0.05, 1.1, 0.12, true);

  tint.set(color);
  for (let n = Math.round(count / 3); n > 0; n--) {
    const i = pool.petal;
    pool.petal = (i + 1) % PETALS;
    at.toArray(pPos, i * 3);
    axis.randomDirection();
    if (axis.dot(toEye.subVectors(pool.eye, at)) < 0 && Math.random() < 0.75) axis.negate();
    axis.multiplyScalar(0.9 + Math.random() * 1.3).toArray(pVel, i * 3);
    pVel[i * 3 + 1] += 0.4; // a little lift
    axis.randomDirection().toArray(pSpin, i * 4);
    pSpin[i * 4 + 3] = 2 + Math.random() * 3;
    pLife[i * 2] = pLife[i * 2 + 1] = 1.3 + Math.random() * 0.7;
    pSize[i] = 0.11 + Math.random() * 0.08;
    pool.mesh?.setColorAt(i, tint);
  }
  if (pool.mesh?.instanceColor) pool.mesh.instanceColor.needsUpdate = true;
  pool.petals = true;
}

/** The bouquet's colours: blush, rose, wine, lilac, champagne, cream. */
const FINALE = ["#f3c4cf", "#e58aa6", "#a81c3c", "#b9a3e0", "#e9cfa6", "#f4e9dc"];
const BOUQUET = { halfW: 2.5, top: 2.5 }; // the space the flowers take, which the sky fireworks keep out of

/** One of the finale's fireworks: a larger shell with a slower, paler one inside it, in the open sky beside or above the flowers. */
function skyFirework() {
  const reach = Math.min(1, frame.halfW / 4); // smaller on a narrow screen
  const radius = 1.5 * reach;
  const behind = 0.8 + Math.random() * 2.8;
  const edge = frame.halfW * widen(behind) - radius * 0.8; // how far out, and up, one can open and still be seen whole
  const ceiling = middle(behind) + frame.halfH * widen(behind) - radius * 0.8;
  const beside = edge - (BOUQUET.halfW + radius * 0.6); // room at the flowers' sides: a wide screen has it
  const above = ceiling - (BOUQUET.top + radius * 0.35); // room over them: a tall screen has it
  if (beside > 0.2 && (above < 0.2 || Math.random() < 0.7)) {
    const x = BOUQUET.halfW + radius * 0.6 + Math.random() * beside;
    spot.set(Math.random() < 0.5 ? -x : x, THREE.MathUtils.lerp(-1, Math.min(ceiling, 2.6), Math.random()), -behind);
  } else spot.set((Math.random() * 2 - 1) * Math.min(edge, 2.2), ceiling - Math.random() * Math.max(above, 0), -behind);

  tint.set(FINALE[show.left % FINALE.length]).convertLinearToSRGB();
  shell(spot, tint, 54, 3.5 * reach, 1.7, 0.14, false);
  shell(spot, tint.lerp(white, 0.35), 20, 1.7 * reach, 1.3, 0.11, false);
  shell(spot, tint.multiplyScalar(0.12), 1, 0, 0.35, 1.3 * reach, false); // the soft flash it opens with
}

/** Draws whatever is in the air: tap bursts, and the finale's fireworks. Idle, it does nothing at all. */
export function Bursts({ finale }: { finale: boolean }) {
  const points = useRef<THREE.Points>(null!);
  const mesh = useRef<THREE.InstancedMesh>(null!);

  useLayoutEffect(() => {
    pool.mesh = mesh.current;
    mesh.current.instanceMatrix.array.fill(0); // nothing in the air yet
    mesh.current.setColorAt(0, white); // so the first burst does not have to recompile the material
  }, []);

  useEffect(() => {
    if (finale) Object.assign(show, { left: 7, next: 0 });
  }, [finale]);

  useFrame(({ camera, size, viewport, clock }, delta) => {
    measure(camera, size);
    pool.now = clock.elapsedTime;
    pool.eye.copy(camera.position);
    fire.uniforms.uTime.value = pool.now;
    fire.uniforms.uScale.value = (size.height * viewport.dpr) / (2 * frame.tan);

    if (show.left > 0 && pool.now > show.next) {
      if (show.next > 0) skyFirework();
      show.left -= show.next > 0 ? 1 : 0;
      show.next = pool.now + (show.next > 0 ? 0.65 + Math.random() * 0.6 : 0.4); // a beat before the first
    }
    points.current.visible = pool.now < pool.until;

    if (!pool.petals) return;
    const dt = Math.min(delta, 0.05);
    const drag = Math.exp(-1.7 * dt);
    let live = false;
    for (let i = 0; i < PETALS; i++) {
      const o = i * 3;
      const left = (pLife[i * 2] = Math.max(0, pLife[i * 2] - dt));
      if (left > 0) {
        live = true;
        pVel[o + 1] -= 0.9 * dt;
        for (let k = 0; k < 3; k++) {
          pVel[o + k] *= drag;
          pPos[o + k] += pVel[o + k] * dt;
        }
      }
      const age = pLife[i * 2 + 1] - left;
      const f = left / (pLife[i * 2 + 1] || 1);
      dummy.position.fromArray(pPos, o);
      dummy.quaternion.setFromAxisAngle(axis.fromArray(pSpin, i * 4), age * pSpin[i * 4 + 3]);
      dummy.scale.setScalar(pSize[i] * Math.min(1, age * 6) * Math.min(1, f * 2.5)); // eases out, shrinks away
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    pool.petals = live;
  });

  return (
    <>
      <points ref={points} geometry={sparks} material={fire} frustumCulled={false} visible={false} />
      <instancedMesh ref={mesh} args={[petalGeometry, petalMaterial, PETALS]} frustumCulled={false} />
    </>
  );
}
