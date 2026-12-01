// Pinch and wheel zoom for the bouquet. Plain pointer arithmetic, kept outside React.
import * as THREE from "three";

const MAX = 2.6;
let target = 1;
let level = 1;
const clamp = (z: number) => THREE.MathUtils.clamp(z, 1, MAX);

/** Listen for wheel and two-finger pinch on `el`. Returns the cleanup. */
export function attachZoom(el: HTMLElement, onPinch: (active: boolean) => void) {
  const fingers = new Map<number, { x: number; y: number }>();
  let spread = 0;
  const gap = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const wheel = (e: WheelEvent) => {
    e.preventDefault(); // or a trackpad pinch would zoom the whole page
    target = clamp(target * Math.exp(-e.deltaY * 0.0016));
  };
  const down = (e: PointerEvent) => {
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 2) {
      spread = gap();
      onPinch(true);
    }
  };
  const move = (e: PointerEvent) => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size !== 2) return;
    const now = gap();
    target = clamp((target * now) / spread);
    spread = now;
  };
  const up = (e: PointerEvent) => {
    if (fingers.delete(e.pointerId) && fingers.size === 1) onPinch(false);
  };
  el.addEventListener("wheel", wheel, { passive: false });
  el.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  return () => {
    el.removeEventListener("wheel", wheel);
    el.removeEventListener("pointerdown", down);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
  };
}

/** The eased zoom for this frame: 1 is the whole bouquet, up to 2.6 close in. `hold` eases it back out. */
export function zoomNow(dt: number, hold: boolean) {
  if (hold) target = 1;
  level = THREE.MathUtils.damp(level, target, 7, dt);
  return level;
}
