import { AnimatePresence, motion } from "framer-motion";
import { content } from "@/content";
import { dissolve, fadeOut, reveal } from "./motion";
import styles from "./ui.module.css";

type Props = {
  touches: number;
  returned: boolean; // coming back from the letter: no slow entrance, focus goes back to its link
  onTouch: () => void;
  onLetter: () => void;
  onReplay: () => void;
};

export function Caption({ touches, returned, onTouch, onLetter, onReplay }: Props) {
  const wait = returned ? 0 : 1.2;
  return (
    <motion.section className={styles.caption} exit={fadeOut}>
      <motion.p className={styles.always} {...reveal(wait)}>
        {content.bloomed}
      </motion.p>

      {/* The hint, then a note for every touch. Both are buttons, so the keyboard can touch the flower too. */}
      <div className={styles.slot} aria-live="polite">
        <AnimatePresence mode="wait">
          {touches === 0 ? (
            <motion.button key="hint" type="button" className={styles.hint} onClick={onTouch} {...reveal(wait + 2.5)} exit={dissolve}>
              {content.hint}
            </motion.button>
          ) : (
            <motion.button key={touches} type="button" className={styles.note} onClick={onTouch} {...reveal()} exit={dissolve}>
              {content.notes[(touches - 1) % content.notes.length]}
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <div className={styles.actions}>
        {touches > 0 && (
          <motion.button type="button" className={styles.link} onClick={onLetter} autoFocus={returned} {...reveal(returned ? 0 : 1)}>
            {content.letterOpen}
          </motion.button>
        )}
        <motion.button type="button" className={styles.link} onClick={onReplay} {...reveal(wait + 2.5)}>
          {content.replay}
        </motion.button>
      </div>
    </motion.section>
  );
}
