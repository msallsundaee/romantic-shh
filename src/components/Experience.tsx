"use client";

import dynamic from "next/dynamic";
import { useCallback, useState, useSyncExternalStore } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { content } from "@/content";
import { Caption } from "./ui/Caption";
import { Intro } from "./ui/Intro";
import { Letter } from "./ui/Letter";
import styles from "./Experience.module.css";

const Scene = dynamic(() => import("@/components/scene/Scene"), { ssr: false });

// Development only: /?t=30 skips thirty seconds into the bloom, so the words can be
// edited without sitting through it. In a production build this always returns null.
const subscribe = () => () => {};
const readSkip = () => {
  if (process.env.NODE_ENV !== "development") return null;
  const t = new URLSearchParams(window.location.search).get("t");
  return t === null ? null : Number(t) || 0;
};

export function Experience() {
  const skip = useSyncExternalStore(subscribe, readSkip, () => null);
  const [pressed, setPressed] = useState(false);
  const [bloomed, setBloomed] = useState(false);
  const [touches, setTouches] = useState(0);
  const [letter, setLetter] = useState(false);
  const [returned, setReturned] = useState(false); // back from the letter: skip the slow entrance, restore focus
  const [run, setRun] = useState(0);
  const [veiled, setVeiled] = useState(false); // the stage is faded out between runs

  const opened = pressed || skip !== null;
  const onBloomed = useCallback(() => setBloomed(true), []);

  const touch = () => {
    if (bloomed && !letter && !veiled) setTouches((n) => n + 1);
  };

  const replay = () => {
    setVeiled(true);
    window.setTimeout(() => {
      setRun((n) => n + 1);
      setBloomed(false);
      setTouches(0);
      setLetter(false);
      setReturned(false);
      setVeiled(false);
    }, 900);
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className={styles.root}>
        <div className={styles.light} data-on={opened} style={skip !== null ? { transition: "none" } : undefined} />
        <div className={styles.grain} />
        <div className={styles.stage} data-on={opened && !veiled} role="img" aria-label={content.flowerLabel}>
          <Scene
            playing={opened}
            run={run}
            pulse={touches}
            letter={letter}
            startAt={skip ?? undefined}
            onBloomed={onBloomed}
            onTouch={touch}
          />
        </div>

        <AnimatePresence mode="wait">
          {!opened && <Intro key="intro" onOpen={() => setPressed(true)} />}
          {bloomed && !letter && !veiled && (
            <Caption
              key="caption"
              touches={touches}
              returned={returned}
              onTouch={touch}
              onLetter={() => setLetter(true)}
              onReplay={replay}
            />
          )}
          {letter && (
            <Letter
              key="letter"
              onClose={() => {
                setLetter(false);
                setReturned(true);
              }}
            />
          )}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
