import { motion } from "framer-motion";
import { content } from "@/content";
import { ease } from "./motion";
import styles from "./ui.module.css";

export function Intro({ onOpen }: { onOpen: () => void }) {
  return (
    // No JS entrance: the words are in the first paint and fade in with CSS.
    <motion.section
      className={styles.intro}
      initial={false}
      exit={{ opacity: 0, filter: "blur(8px)", transition: { duration: 1.2, ease } }}
    >
      <h1 className={styles.opening}>{content.opening}</h1>
      <button type="button" className={styles.open} onClick={onOpen}>
        {content.open}
      </button>
    </motion.section>
  );
}
