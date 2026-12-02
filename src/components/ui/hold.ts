import { signals } from "@/components/scene/signals";
import { setHoldSound } from "@/lib/sound";

const FILL = 1.3; // seconds of holding before it opens
const DRAIN = 0.45; // seconds to empty again after letting go
const TAP = 0.3; // let go below this level and it was a tap, not a hold

/** The press-and-hold behind the landing control: it fills while held and drains when let go. */
export function createHold(on: { open: () => void; tap: () => void }) {
  let control: HTMLElement | null = null;
  let down = false;
  let auto = false;
  let v = 0;
  let raf = 0;
  let last = 0;

  const tick = (now: number) => {
    // Real seconds, so a slow phone holds no longer than a fast one. A frame can be stamped
    // earlier than the press that started the loop, hence the floor.
    const dt = Math.min(Math.max(0, (now - last) / 1000), 0.25);
    last = now;
    v = Math.min(1, Math.max(0, v + (down || auto ? dt / FILL : -dt / DRAIN)));
    control?.style.setProperty("--v", v.toFixed(3)); // the ring and its glow follow this
    signals.charge = v < 1 ? v : 0; // the sky gathers toward the control as this rises, and lets go when it opens
    setHoldSound(signals.charge);
    raf = 0;
    if (v >= 1) on.open();
    else if (down || auto || v > 0) raf = requestAnimationFrame(tick);
  };

  return {
    /** `byItself`: no finger is holding it (keyboard, screen reader), so it runs to the end alone. */
    press(el: HTMLElement, byItself: boolean) {
      control = el;
      if (byItself) auto = true;
      else down = true;
      if (!raf && v < 1) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    },
    release() {
      if (!down) return;
      down = false;
      if (v < TAP && !auto) on.tap();
    },
    stop() {
      cancelAnimationFrame(raf);
      signals.charge = 0;
      setHoldSound(0);
    },
  };
}
