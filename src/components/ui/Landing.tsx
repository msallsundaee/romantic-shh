import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { content } from "@/content";
import { preloadSound, unlockSound } from "@/lib/sound";
import { createHold } from "./hold";
import { ease } from "./motion";
import styles from "./ui.module.css";

export function Landing({ onOpen }: { onOpen: () => void }) {
  const [nudged, setNudged] = useState(false);
  const reduced = useReducedMotion();
  const [hold] = useState(() => createHold({ open: onOpen, tap: () => setNudged(true) }));
  useEffect(() => {
    preloadSound();
    return hold.stop;
  }, [hold]);

  const press = (el: HTMLElement, byItself: boolean) => {
    unlockSound();
    if (reduced) onOpen();
    else hold.press(el, byItself);
  };

  return (
    <motion.section className={styles.landing} initial={false} exit="gone">
      <motion.div className={styles.words} variants={{ gone: { y: -14, opacity: 0, transition: { duration: 0.7, ease } } }}>
        <h1 className={styles.title}>{content.landing.title}</h1>
        <p className={styles.line}>{content.landing.line}</p>
      </motion.div>

      <motion.button
        type="button"
        className={styles.hold}
        variants={{ gone: { scale: 1.8, opacity: 0, transition: { duration: 0.7, ease } } }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          press(e.currentTarget, false);
        }}
        onPointerUp={hold.release}
        onPointerCancel={hold.release}
        onLostPointerCapture={hold.release}
        // Keyboard and assistive tech arrive as a click with no pointer: the ring fills by itself.
        onClick={(e) => e.detail === 0 && press(e.currentTarget, true)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg className={styles.ring} viewBox="0 0 100 100" aria-hidden="true">
          <circle className={styles.track} cx="50" cy="50" r="46" />
          <circle className={styles.fill} cx="50" cy="50" r="46" pathLength={1} />
          <circle className={styles.core} cx="50" cy="50" r="26" />
        </svg>
        <span className={styles.holdLabel}>{nudged ? content.landing.nudge : content.landing.control}</span>
      </motion.button>
    </motion.section>
  );
}
