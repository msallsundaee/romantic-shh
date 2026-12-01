"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { zoomNow } from "./zoom";

const ELEVATION = (15 * Math.PI) / 180; // we look slightly down onto the bouquet
const TALL = 7; // world units of height the bouquet needs on a wide screen
const WIDE = 5; // world units of width it needs on a tall one
const CENTRE = -0.2; // the bouquet's visual middle
const FLOWERS = 0.55; // where the flowers are: zooming in closes on this

/** Frames the bouquet for any screen shape, zooms, and eases it aside while the letter is open. */
export function Rig({ letter = false, still = false }: { letter?: boolean; still?: boolean }) {
  const shift = useRef(0);
  const drop = useRef(0);
  useFrame(({ camera, size }, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const span = 2 * Math.tan((cam.fov * Math.PI) / 360); // visible height per unit of distance
    const far = Math.max(TALL / span, WIDE / (span * aspect));
    const zoom = zoomNow(dt, letter || still);
    const distance = far / zoom;
    const whole = CENTRE - 0.12 * (far * span - TALL); // on tall screens it sits above the middle
    // On a tall landing screen the title sits above the bouquet, so it waits a little lower.
    drop.current = THREE.MathUtils.damp(drop.current, still && aspect < 1 ? 1.1 : 0, 1.6, dt);
    const y = THREE.MathUtils.lerp(whole, FLOWERS, THREE.MathUtils.smoothstep(zoom, 1, 2.2)) + drop.current;
    cam.position.set(0, y + distance * Math.sin(ELEVATION), distance * Math.cos(ELEVATION));
    cam.lookAt(0, y, 0);

    shift.current = THREE.MathUtils.damp(shift.current, letter ? 0.2 : 0, 1.5, dt);
    const wide = aspect > 1;
    cam.setViewOffset(size.width, size.height, wide ? shift.current * size.width : 0, wide ? 0 : shift.current * size.height, size.width, size.height);
  });
  return null;
}
