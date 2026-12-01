import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { content } from "@/content";
import { ease, fadeOut, line, lines } from "./motion";
import styles from "./ui.module.css";

// Not a dialog: the letter is written straight onto the night beside the bouquet.
export function Letter({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => ref.current?.focus({ preventScroll: true }), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const { greeting, paragraphs, signature } = content.letter;
  return (
    <motion.article
      ref={ref}
      tabIndex={-1}
      aria-labelledby="letter-greeting"
      className={styles.letter}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={fadeOut}
      transition={{ duration: 0.6, ease }}
    >
      <div className={styles.scroll}>
        <motion.div className={styles.page} variants={lines} initial="hidden" animate="show">
          <motion.h2 id="letter-greeting" className={styles.greeting} variants={line}>
            {greeting}
          </motion.h2>
          {paragraphs.map((text) => (
            <motion.p key={text} variants={line}>
              {text}
            </motion.p>
          ))}
          <motion.p className={styles.signature} variants={line}>
            {signature}
          </motion.p>
          <motion.button type="button" className={styles.primary} onClick={onClose} variants={line}>
            {content.letterClose}
          </motion.button>
        </motion.div>
      </div>
    </motion.article>
  );
}
