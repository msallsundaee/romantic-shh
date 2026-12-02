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

type TimedToken = {
  word: string;
  script: boolean;
  delay: number;
  duration: number;
  spaceAfter: boolean;
};

function buildLineTokens(line: CoupletLine, mountedSongTime: number): TimedToken[] {
  const raw: Array<{ word: string; script: boolean; spaceAfter: boolean }> = [];

  line.segments.forEach((seg, segIdx) => {
    const trailingSpace = seg.text.endsWith(" ");
    const leadingSpace = seg.text.startsWith(" ");
    const trimmed = seg.text.trim();
    if (!trimmed) return;
    const parts = trimmed.split(/\s+/);
    if (leadingSpace && raw.length > 0) {
      raw[raw.length - 1].spaceAfter = true;
    }
    parts.forEach((word, pIdx) => {
      const isLastInSeg = pIdx === parts.length - 1;
      const hasNextSeg = segIdx < line.segments.length - 1;
      raw.push({
        word,
        script: !!seg.script,
        spaceAfter: !isLastInSeg || (trailingSpace && hasNextSeg),
      });
    });
  });

  const writeSpan = line.span ?? 2.1;
  const weights = raw.map((t) => t.word.length + 0.55);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0) || 1;
  const baseOffset = line.at - mountedSongTime;

  return raw.map((token, i) => {
    const before = weights.slice(0, i).reduce((sum, w) => sum + w, 0);
    // Start each word slightly early so the feathered ink tip glides unbroken across spaces.
    const delay = baseOffset + (before / totalWeight) * writeSpan - (i > 0 ? 0.06 : 0);
    const duration = Math.max(0.32, (weights[i] / totalWeight) * writeSpan * 1.18);
    return { ...token, delay, duration };
  });
}

/** Storytelling couplets that write gently into calm, balanced stages around the bouquet. */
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
    const id = window.setInterval(tick, 80);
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
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, filter: "blur(5px)" }}
            transition={{ duration: 0.42, ease }}
          >
            {moment.lines.map((line, lineIdx) => {
              const tokens = buildLineTokens(line, state.mountedSongTime);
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
                  {tokens.map((tok, tokIdx) => (
                    <Fragment key={tokIdx}>
                      <span
                        className={styles.lyricWord}
                        data-script={tok.script}
                        style={
                          {
                            "--delay": `${tok.delay.toFixed(3)}s`,
                            "--dur": `${tok.duration.toFixed(3)}s`,
                          } as CSSProperties
                        }
                      >
                        {tok.word}
                      </span>
                      {tok.spaceAfter ? " " : ""}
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
