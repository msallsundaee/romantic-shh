import { motion } from "framer-motion";
import { content } from "@/content";
import { ease } from "./motion";
import styles from "./ui.module.css";

/** Quiet candlelit prelude shown from frame zero until the 3D bouquet has painted its first frame. */
export function Prelude() {
  return (
    <motion.div
      role="progressbar"
      aria-label={content.loading}
      className={styles.prelude}
      initial={false}
      exit={{ opacity: 0, scale: 1.03, filter: "blur(6px)" }}
      transition={{ duration: 0.95, ease }}
    >
      <div className={styles.preludeGlow} aria-hidden="true" />

      <svg className={styles.preludeMark} viewBox="0 0 88 104" fill="none" aria-hidden="true">
        {/* Whisper-thin halo ring */}
        <circle className={styles.preludeOrbit} cx="44" cy="42" r="34" pathLength={1} />

        {/* Stem & pair of leaves rising from below */}
        <path
          className={styles.preludeStem}
          d="M44 92 C44 76, 44 64, 44 54"
          pathLength={1}
        />
        <path
          className={styles.preludeLeaf}
          d="M44 76 C35 74, 30 67, 32 60 C38 62, 42 68, 44 76 Z"
          pathLength={1}
        />
        <path
          className={styles.preludeLeaf}
          d="M44 72 C53 70, 58 63, 56 56 C50 58, 46 64, 44 72 Z"
          pathLength={1}
        />

        {/* Cupped outer & inner bud petals */}
        <path
          className={styles.preludePetalOuter}
          d="M44 54 C31 53, 26 40, 33 26 C38 31, 42 39, 44 54 Z"
          pathLength={1}
        />
        <path
          className={styles.preludePetalOuter}
          d="M44 54 C57 53, 62 40, 55 26 C50 31, 46 39, 44 54 Z"
          pathLength={1}
        />
        <path
          className={styles.preludePetalHeart}
          d="M44 54 C36 45, 36 30, 44 19 C52 30, 52 45, 44 54 Z"
          pathLength={1}
        />

        {/* Small warm spark above the bud */}
        <circle className={styles.preludeSpark} cx="44" cy="12" r="1.8" />
      </svg>

      <p className={styles.preludeText} aria-hidden="true">
        {content.loading}
      </p>
    </motion.div>
  );
}
