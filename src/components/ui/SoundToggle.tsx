import { useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { content } from "@/content";
import { getMuted, subscribeMuted, toggleMute } from "@/lib/sound";
import { ease } from "./motion";
import styles from "./ui.module.css";

const getServerMuted = () => false;

/** Quiet sound control in the upper corner once the bouquet has opened. */
export function SoundToggle() {
  const muted = useSyncExternalStore(subscribeMuted, getMuted, getServerMuted);

  return (
    <motion.button
      type="button"
      className={styles.sound}
      data-muted={muted}
      aria-label={muted ? content.soundUnmute : content.soundMute}
      onClick={toggleMute}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1, delay: 0.5, ease }}
    >
      <span className={styles.bars} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
    </motion.button>
  );
}
