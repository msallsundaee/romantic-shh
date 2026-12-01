"use client";

import { Fragment, useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { COLLAR, STEMS, TIE } from "@/lib/flowers/bouquet";
import { RACHIS, leafSheets, paintLeaf } from "@/lib/flowers/greenery";
import { clamp01, lerp, smooth } from "@/lib/flowers/sheets";
import type { Species } from "@/lib/flowers/species/types";
import { burst } from "./atmosphere";
import { eyeMaterial, leafMaterial, petalMaterial, stemMaterial } from "./materials";
import type { SceneProps } from "./Scene";
import { sheetGeometry } from "./sheetGeometry";
import { Wrap } from "./Wrap";

/* ── The timeline, in seconds from the moment it is opened ────────────────── */
const LEAVES = { from: 0.2, gap: 0.15, seconds: 3.5 }; // the greenery loosens first
const BLOOM = { from: 0.7, gap: 0.42 }; // then the flowers open in turn, from the middle outward

const TILT = 0.12; // the bouquet is offered a little toward the viewer

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2);
const UP = new THREE.Vector3(0, 1, 0);
const v = new THREE.Vector3();

/** The domed eye of a daisy or dahlia, darker at its heart. */
function eyeGeometry({ radius, centre, rim }: NonNullable<Species["disc"]>) {
  const g = new THREE.SphereGeometry(radius, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.42, 1);
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const a = new THREE.Color(centre);
  const b = new THREE.Color(rim);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++)
    c.lerpColors(a, b, smooth(0.3, 0.95, Math.hypot(p.getX(i), p.getZ(i)) / radius))
      .multiplyScalar(0.75 + 0.5 * Math.abs(Math.sin(i * 12.9898))) // mottled, like packed seeds
      .toArray(colors, i * 3);
  return g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

type Props = Omit<SceneProps, "letter" | "finale">;

export function Bouquet({ playing, run, startAt = 0, onBloomed, onTouch }: Props) {
  const parts = useMemo(() => {
    const flowers = STEMS.map((stem) => {
      const species = stem.make();
      const curve = new THREE.CatmullRomCurve3(stem.path);
      const head = curve.getPointAt(1);
      return {
        ...stem,
        species,
        head,
        facing: new THREE.Quaternion().setFromUnitVectors(UP, curve.getTangentAt(1)),
        petals: sheetGeometry(species.sheets, ...species.grid, species.paint),
        stalk: new THREE.TubeGeometry(curve, 40, stem.thick ?? 0.026, 6),
        eye: species.disc && eyeGeometry(species.disc),
        twigs: species.twigs && new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(species.twigs, 3)),
        tint: new THREE.Color(species.tint),
        bloomAt: BLOOM.from + stem.rank * BLOOM.gap,
      };
    });
    return {
      flowers,
      bloomedAt: Math.max(...flowers.map((f) => f.bloomAt + f.species.seconds)) + 0.4,
      leaves: COLLAR.map((_, i) => sheetGeometry(leafSheets(i + 1), 8, 24, paintLeaf)),
      rachis: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(RACHIS.map((p) => new THREE.Vector3(...p))), 12, 0.012, 5),
      hip: new THREE.SphereGeometry(0.1, 14, 10),
      spike: new THREE.CylinderGeometry(0.012, 0.018, 1, 6).translate(0, 0.5, 0),
    };
  }, []);

  const plant = useRef<THREE.Group>(null!);
  const heads = useRef<THREE.Group[]>([]);
  const leaves = useRef<THREE.Group[]>([]);
  // Per-run state: the clock, and for each flower whether it has opened and how long since it was touched.
  const state = useRef({ t: 0, done: false, flowers: STEMS.map(() => ({ open: false, touch: 1 })) });

  useEffect(() => {
    state.current = { t: startAt, done: false, flowers: STEMS.map(() => ({ open: false, touch: 1 })) };
  }, [run, startAt]);

  useFrame(({ clock }, dt) => {
    const s = state.current;
    if (playing) s.t += Math.min(dt, 0.05);
    const t = s.t;
    const now = clock.elapsedTime; // the bouquet breathes even while it waits in the dark

    plant.current.rotation.set(TILT + Math.sin(now * 0.43) * 0.01, Math.sin(now * 0.12) * 0.14, Math.sin(now * 0.6) * 0.012);

    parts.flowers.forEach((f, i) => {
      const mine = s.flowers[i];
      const head = heads.current[i];
      head.quaternion.copy(f.facing).multiply(nod.setFromAxisAngle(Z, Math.sin(now * 0.7 + i * 1.7) * 0.035)); // each nods to its own rhythm

      // A touch makes a flower draw in, swell, and let go again.
      if (mine.touch < 1) mine.touch = Math.min(1, mine.touch + dt / 1.3);
      const squeeze = Math.sin(Math.PI * mine.touch);
      head.scale.setScalar(f.scale * (1 + 0.1 * squeeze));

      // It opens in its own time and its own way.
      const bloom = clamp01((t - f.bloomAt) / f.species.seconds);
      f.petals.pose((n) => ease(clamp01((bloom - f.species.delay(n) * 0.5) / 0.5)) * (1 - 0.08 * squeeze));
      if (bloom >= 1 && !mine.open) {
        mine.open = true;
        // A few petals as it finishes — unless we skipped straight here.
        if (t - f.bloomAt - f.species.seconds < 0.3) burst(head.localToWorld(v.set(0, f.species.rise * 0.6, 0)), f.tint, 8);
      }
    });

    COLLAR.forEach((leaf, i) => {
      const k = ease(clamp01((t - LEAVES.from - i * LEAVES.gap) / LEAVES.seconds));
      const group = leaves.current[i];
      // Already leafy while it waits; opening only loosens it.
      group.scale.setScalar(leaf.size * (0.8 + 0.2 * k));
      group.rotation.z = lerp(leaf.pitch + 0.3, leaf.pitch, k);
      parts.leaves[i].pose(() => 0.7 + 0.3 * k);
    });

    if (!s.done && t >= parts.bloomedAt) {
      s.done = true;
      onBloomed();
    }
  });

  const touch = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    const f = parts.flowers[i];
    if (e.delta > 6 || !f.id || !state.current.flowers[i].open) return; // a drag is not a tap, and a bud has nothing to say yet
    e.stopPropagation(); // only the nearest flower answers
    state.current.flowers[i].touch = 0;
    burst(heads.current[i].localToWorld(v.set(0, f.species.rise * 0.6, 0)), f.tint, 14);
    onTouch(f.id, { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY });
  };

  return (
    <group ref={plant}>
      {parts.flowers.map((f, i) => (
        <Fragment key={i}>
          <mesh geometry={f.stalk} material={stemMaterial} castShadow frustumCulled={false} />
          <group
            position={f.head}
            ref={(group) => {
              if (group) heads.current[i] = group;
            }}
          >
            <mesh geometry={parts.hip} material={stemMaterial} position-y={-0.07} scale={[1, 1.5, 1]} />
            {f.species.stalk && <mesh geometry={parts.spike} material={stemMaterial} scale={[1, f.species.stalk, 1]} />}
            {f.twigs && (
              <lineSegments geometry={f.twigs}>
                <lineBasicMaterial color="#34452c" />
              </lineSegments>
            )}
            {f.eye && <mesh geometry={f.eye} material={eyeMaterial} castShadow />}
            <mesh geometry={f.petals.geometry} material={f.species.leafy ? leafMaterial : petalMaterial} castShadow receiveShadow frustumCulled={false} />
            {/* What a tap actually lands on. */}
            {f.id && (
              <mesh visible={false} position-y={f.species.rise * 0.5} scale={[f.species.reach, Math.max(f.species.rise * 0.6, 0.3), f.species.reach]} onClick={touch(i)}>
                <sphereGeometry args={[1, 10, 8]} />
              </mesh>
            )}
          </group>
        </Fragment>
      ))}

      {COLLAR.map((leaf, i) => (
        <group key={i} position={[TIE.x + Math.cos(leaf.turn) * leaf.out, TIE.y + leaf.up, TIE.z + Math.sin(leaf.turn) * leaf.out]} rotation={[0, -leaf.turn, 0]}>
          <group
            ref={(group) => {
              if (group) leaves.current[i] = group;
            }}
          >
            <mesh geometry={parts.rachis} material={stemMaterial} castShadow />
            <mesh geometry={parts.leaves[i].geometry} material={leafMaterial} castShadow receiveShadow frustumCulled={false} />
          </group>
        </group>
      ))}

      <Wrap />
    </group>
  );
}

const Z = new THREE.Vector3(0, 0, 1);
const nod = new THREE.Quaternion();
