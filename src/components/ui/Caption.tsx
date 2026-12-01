import { AnimatePresence, motion } from "framer-motion";
import { content } from "@/content";
import { FLOWER_IDS } from "@/lib/flowers/ids";
import { fadeOut, rise } from "./motion";
import styles from "./ui.module.css";

type Props = {
  found: number;
  returned: boolean; // coming back from the letter: no entrance delay, focus goes back to its button
  onNext: () => void;
  onLetter: () => void;
  onReplay: () => void;
};

export function Caption({ found, returned, onNext, onLetter, onReplay }: Props) {
  const total = FLOWER_IDS.length;
  const all = found === total;
  const letter = found >= content.letterAfter; // the letter is offered early; the hunt goes on
  const wait = returned ? 0 : 0.6;
  return (
    <motion.section className={styles.caption} exit={fadeOut}>
      <AnimatePresence mode="wait">
        <motion.p key={all ? "all" : letter ? "letter" : "open"} className={styles.say} {...rise(wait)} exit={fadeOut}>
          {all ? content.allFound : letter ? content.letterReady : content.bloomed}
        </motion.p>
      </AnimatePresence>
      {!all && (
        <motion.p className={styles.hint} {...rise(wait + 0.4)}>
          {content.hint}
          <small className={styles.zoom}>{content.zoomHint}</small>
        </motion.p>
      )}

      <motion.div className={styles.progress} {...rise(wait + 0.8)}>
        <span className={styles.marks} aria-hidden="true">
          {FLOWER_IDS.map((id, i) => (
            <i key={id} className={styles.mark} data-on={i < found} />
          ))}
        </span>
        <span className={styles.count}>{content.counter(found, total)}</span>
      </motion.div>

      {/* One outlined action at a time. "Next flower" keeps its place in the page when the letter
          takes over as the main one, so a keyboard stepping through the notes never loses focus. */}
      <motion.div className={styles.actions} {...rise(wait + 1)}>
        {letter && (
          <button key="letter" type="button" className={styles.primary} onClick={onLetter} autoFocus={returned}>
            {content.letterOpen}
          </button>
        )}
        {!all && (
          <button key="next" type="button" className={letter ? styles.quiet : styles.primary} onClick={onNext}>
            {content.nextNote}
          </button>
        )}
        <button key="replay" type="button" className={styles.quiet} onClick={onReplay}>
          {content.replay}
        </button>
      </motion.div>
    </motion.section>
  );
}
