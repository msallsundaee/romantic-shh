import { Fragment, useEffect, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { STORY_MOMENTS, type CoupletLine } from "@/lib/lyrics";
import { getSongTime } from "@/lib/sound";
import { ease } from "./motion";
import styles from "./ui.module.css";

type ActiveMoment = {
  index: number;
  mountedSongTime: number;
};

function findMomentIndex(time: number | null): number {
  if (time === null) return -1;
  for (let i = STORY_MOMENTS.length - 1; i >= 0; i--) {
    const m = STORY_MOMENTS[i];
    if (time >= m.at && time < m.until) return i;
  }
  return -1;
}

type WordChunk = {
  script: boolean;
  spaceAfter: boolean;
  /** Whole word for script accents (preserves cursive joins); individual letters for italic serif. */
  glyphs: Array<{ ch: string; delay: number }>;
};

function buildLineChunks(line: CoupletLine, mountedSongTime: number): WordChunk[] {
  const words: Array<{ word: string; script: boolean; spaceAfter: boolean }> = [];

  line.segments.forEach((seg, segIdx) => {
    const trailingSpace = seg.text.endsWith(" ");
    const leadingSpace = seg.text.startsWith(" ");
    const trimmed = seg.text.trim();
    if (!trimmed) return;
    const parts = trimmed.split(/\s+/);
    if (leadingSpace && words.length > 0) {
      words[words.length - 1].spaceAfter = true;
    }
    parts.forEach((word, pIdx) => {
      const isLastInSeg = pIdx === parts.length - 1;
      const hasNextSeg = segIdx < line.segments.length - 1;
      words.push({
        word,
        script: !!seg.script,
        spaceAfter: !isLastInSeg || (trailingSpace && hasNextSeg),
      });
    });
  });

  const writeSpan = line.span ?? 2.1;
  const totalSlots = words.reduce((sum, w) => sum + w.word.length + (w.spaceAfter ? 1 : 0), 0) || 1;
  const step = writeSpan / totalSlots;
  const baseOffset = line.at - mountedSongTime;

  // Pure prefix sums so React Compiler never sees a mutated render-time closure variable.
  return words.map((item, wIdx) => {
    const startSlot = words
      .slice(0, wIdx)
      .reduce((sum, w) => sum + w.word.length + (w.spaceAfter ? 1 : 0), 0);

    if (item.script) {
      return {
        script: true,
        spaceAfter: item.spaceAfter,
        glyphs: [{ ch: item.word, delay: baseOffset + startSlot * step }],
      };
    }

    const chars = Array.from(item.word);
    return {
      script: false,
      spaceAfter: item.spaceAfter,
      glyphs: chars.map((ch, cIdx) => ({
        ch,
        delay: baseOffset + (startSlot + cIdx) * step,
      })),
    };
  });
}

/** GPU-composited storytelling couplets written smoothly letter-by-letter across the night sky. */
export function Lyrics({ active, letter }: { active: boolean; letter: boolean }) {
  const [state, setState] = useState<ActiveMoment>({ index: -1, mountedSongTime: 0 });
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!active) return;
    const tick = () => {
      const now = getSongTime();
      const next = findMomentIndex(now);
      setState((prev) => {
        if (prev.index === next) return prev;
        return { index: next, mountedSongTime: now ?? 0 };
      });
    };
    tick();
    const id = window.setInterval(tick, 120);
    return () => {
      window.clearInterval(id);
      setState({ index: -1, mountedSongTime: 0 });
    };
  }, [active]);

  const moment = active && state.index >= 0 ? STORY_MOMENTS[state.index] : null;
  const secondLineDelay =
    moment && moment.lines.length > 1 ? Math.max(0, moment.lines[1].at - state.mountedSongTime) : null;

  return (
    <div className={styles.lyrics} data-letter={letter} aria-hidden="true">
      <AnimatePresence mode="wait">
        {moment && (
          <motion.div
            key={state.index}
            className={styles.lyricMoment}
            data-stage={moment.stage}
            initial={{ opacity: reduced ? 0 : 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: reduced ? 0 : -6 }}
            transition={{ duration: 0.42, ease }}
          >
            {moment.lines.map((line, lineIdx) => {
              const chunks = buildLineChunks(line, state.mountedSongTime);
              const lineDelay = Math.max(0, line.at - state.mountedSongTime);
              const lineStyle = {
                "--line-delay": `${lineDelay.toFixed(3)}s`,
                ...(lineIdx === 0 && secondLineDelay !== null
                  ? { "--echo-delay": `${secondLineDelay.toFixed(3)}s` }
                  : {}),
              } as CSSProperties;

              return (
                <p
                  key={lineIdx}
                  className={styles.lyricLine}
                  data-echo={lineIdx === 0 && secondLineDelay !== null}
                  style={lineStyle}
                >
                  {chunks.map((chunk, cIdx) => (
                    <Fragment key={cIdx}>
                      <span className={styles.lyricWord}>
                        {chunk.glyphs.map((g, gIdx) => (
                          <span
                            key={gIdx}
                            className={styles.lyricGlyph}
                            data-script={chunk.script}
                            style={{ "--delay": `${g.delay.toFixed(3)}s` } as CSSProperties}
                          >
                            {g.ch}
                          </span>
                        ))}
                      </span>
                      {chunk.spaceAfter ? " " : ""}
                    </Fragment>
                  ))}
                </p>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
