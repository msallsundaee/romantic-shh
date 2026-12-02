"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { content } from "@/content";
import { FLOWER_IDS, type FlowerId } from "@/lib/flowers/ids";
import {
  chimeFinale,
  chimeFlower,
  chimeLetterReady,
  fadeOutForReplay,
  openBouquetSound,
  setLetterSound,
} from "@/lib/sound";
import { Caption } from "./ui/Caption";
import { Landing } from "./ui/Landing";
import { Letter } from "./ui/Letter";
import { Lyrics } from "./ui/Lyrics";
import { Note } from "./ui/Note";
import { Prelude } from "./ui/Prelude";
import { SoundToggle } from "./ui/SoundToggle";
import styles from "./Experience.module.css";

const Scene = dynamic(() => import("@/components/scene/Scene"), { ssr: false });

// Development only: /?t=30 skips thirty seconds in, so the words can be edited without
// sitting through the opening. In a production build this always returns null.
const subscribe = () => () => {};
const readSkip = () => {
  if (process.env.NODE_ENV !== "development") return null;
  const t = new URLSearchParams(window.location.search).get("t");
  return t === null ? null : Number(t) || 0;
};

type Popped = { key: number; flower: FlowerId; x: number; y: number };

export function Experience() {
  const skip = useSyncExternalStore(subscribe, readSkip, () => null);
  const [sceneReady, setSceneReady] = useState(false);
  const [minBeat, setMinBeat] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [bloomed, setBloomed] = useState(false);
  const [found, setFound] = useState<FlowerId[]>([]);
  const [note, setNote] = useState<Popped | null>(null);
  const [letter, setLetter] = useState(false);
  const [returned, setReturned] = useState(false); // back from the letter: skip the entrance, restore focus
  const [run, setRun] = useState(0);
  const [veiled, setVeiled] = useState(false); // the stage is faded out between runs

  const ready = (sceneReady && minBeat) || skip !== null;
  const opened = pressed || skip !== null;
  const live = bloomed && !letter && !veiled;
  const onSceneReady = useCallback(() => setSceneReady(true), []);
  const onBloomed = useCallback(() => setBloomed(true), []);
  const dropNote = useCallback(() => setNote(null), []);

  useEffect(() => {
    const beat = window.setTimeout(() => setMinBeat(true), 850);
    // Safety fallback if WebGL rAF is throttled in a background tab.
    const fallback = window.setTimeout(() => setSceneReady(true), 4500);
    return () => {
      window.clearTimeout(beat);
      window.clearTimeout(fallback);
    };
  }, []);

  useEffect(() => {
    if (skip !== null) openBouquetSound(true, skip);
  }, [skip]);

  const reveal = useCallback(
    (flower: FlowerId, at: { x: number; y: number }) => {
      if (!live) return;
      chimeFlower(flower, at.x);
      if (!found.includes(flower)) {
        const nextCount = found.length + 1;
        if (nextCount === FLOWER_IDS.length) chimeFinale();
        else if (nextCount === content.letterAfter) chimeLetterReady();
      }
      setNote({ key: performance.now(), flower, ...at });
      setFound((flowers) => (flowers.includes(flower) ? flowers : [...flowers, flower]));
    },
    [live, found],
  );

  // Keep `<Scene>` from reconciling all 23 meshes whenever `note` or `found` updates on tap.
  const revealRef = useRef(reveal);
  useEffect(() => {
    revealRef.current = reveal;
  }, [reveal]);
  const onTouch = useCallback((flower: FlowerId, at: { x: number; y: number }) => {
    revealRef.current(flower, at);
  }, []);

  // The keyboard's way in: the next note nobody has found yet, shown over the middle of the bouquet.
  const revealNext = () => {
    const next = FLOWER_IDS.find((flower) => !found.includes(flower));
    if (next) reveal(next, { x: window.innerWidth / 2, y: window.innerHeight * 0.4 });
  };

  const replay = () => {
    setVeiled(true);
    fadeOutForReplay();
    window.setTimeout(() => {
      setRun((n) => n + 1);
      setBloomed(false);
      setFound([]);
      setNote(null);
      setLetter(false);
      setReturned(false);
      setVeiled(false);
      setLetterSound(false);
      openBouquetSound(true);
    }, 500);
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className={styles.root}>
        {/* The scene paints its own night, so it is there from the first frame, behind the landing too. */}
        <div className={styles.stage} data-ready={ready} data-veiled={veiled} role="img" aria-label={content.flowerLabel}>
          <Scene
            playing={opened}
            run={run}
            letter={letter}
            finale={found.length === FLOWER_IDS.length}
            startAt={skip ?? undefined}
            onReady={onSceneReady}
            onBloomed={onBloomed}
            onTouch={onTouch}
          />
        </div>

        <AnimatePresence>{!ready && <Prelude key="prelude" />}</AnimatePresence>

        {opened && <Lyrics active={!veiled} letter={letter} />}
        {opened && <SoundToggle />}

        <AnimatePresence mode="wait">
          {ready && !opened && (
            <Landing
              key="landing"
              onOpen={() => {
                setPressed(true);
                openBouquetSound(true);
              }}
            />
          )}
          {live && (
            <Caption
              key="caption"
              found={found.length}
              returned={returned}
              onNext={revealNext}
              onLetter={() => {
                setNote(null);
                setLetter(true);
                setLetterSound(true);
              }}
              onReplay={replay}
            />
          )}
          {letter && (
            <Letter
              key="letter"
              onClose={() => {
                setLetter(false);
                setReturned(true);
                setLetterSound(false);
              }}
            />
          )}
        </AnimatePresence>

        <div aria-live="polite">
          <AnimatePresence>{note && live && <Note key={note.key} flower={note.flower} x={note.x} y={note.y} onDone={dropNote} />}</AnimatePresence>
        </div>
      </main>
    </MotionConfig>
  );
}
