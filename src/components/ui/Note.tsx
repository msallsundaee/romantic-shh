import { useEffect, type CSSProperties } from "react";
import { motion } from "framer-motion";
import { content } from "@/content";
import type { FlowerId } from "@/lib/flowers/ids";
import { fadeOut, spring } from "./motion";
import styles from "./ui.module.css";

const STAYS = 5000; // ms
const HEADROOM = 210; // px: closer to the top than this and the tag hangs below the tap instead

/** A paper tag that pops up where a flower was tapped. */
export function Note({ flower, x, y, onDone }: { flower: FlowerId; x: number; y: number; onDone: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, STAYS);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  // About -2..2 degrees, from the letters of its name: always the same for a flower.
  const tilt = (([...flower].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 7) - 3) * 0.7;
  return (
    <motion.div className={styles.note} data-below={y < HEADROOM} style={{ "--x": `${x}px`, "--y": `${y}px` } as CSSProperties} exit={fadeOut}>
      <motion.span className={styles.dot} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={spring} />
      <motion.p className={styles.tag} initial={{ opacity: 0, scale: 0.85, rotate: tilt - 3 }} animate={{ opacity: 1, scale: 1, rotate: tilt }} transition={spring}>
        {content.notes[flower]}
      </motion.p>
    </motion.div>
  );
}
