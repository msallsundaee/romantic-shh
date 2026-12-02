import type { FlowerId } from "@/lib/flowers/ids";

// Pitch map in Gmaj9 (G, A, B, D, E, F#) — tuned to harmonize with the song in `public/song.mp3`.
// Deeper, warmer voices for peonies and roses; brighter starlight voices for daisies and lavender.
const FLOWER_NOTES: Record<FlowerId, number> = {
  wineRose: 392.0, // G4
  mauveRose: 440.0, // A4
  blushPeony: 493.88, // B4
  creamPeony: 587.33, // D5
  blushRose: 659.25, // E5
  creamRose: 739.99, // F#5
  dahlia: 587.33, // D5
  plumTulip: 493.88, // B4
  blushTulip: 659.25, // E5
  creamTulip: 783.99, // G5
  pinkLily: 739.99, // F#5
  whiteLily: 880.0, // A5
  pinkDaisy: 987.77, // B5
  whiteDaisy: 1174.66, // D6
  lavenderLeft: 783.99, // G5
  lavenderMiddle: 880.0, // A5
  lavenderRight: 1174.66, // D6
};

const SONG_FULL_GAIN = 0.55;
const SONG_LETTER_GAIN = 0.3;

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let reverbNode: ConvolverNode | null = null;

let songEl: HTMLAudioElement | null = null;
let songGain: GainNode | null = null;
let songFilter: BiquadFilterNode | null = null;
let songPrimed = false;
let songWanted = false;
let inLetter = false;

let holdGain: GainNode | null = null;
let holdFilter: BiquadFilterNode | null = null;
let holdStarted = false;

let muted = false;
let gestureCleanup: (() => void) | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

/** Synthesizes a light stereo room impulse so chimes bloom softly without loading an IR file. */
function buildImpulse(audio: AudioContext) {
  const seconds = 2.1;
  const length = Math.floor(audio.sampleRate * seconds);
  const buffer = audio.createBuffer(2, length, audio.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const decay = Math.pow(1 - i / length, 2.8);
      data[i] = (Math.random() * 2 - 1) * decay * 0.35;
    }
  }
  return buffer;
}

function ensureSongElement() {
  if (typeof window === "undefined" || songEl) return songEl;
  const el = new Audio("/song.mp3");
  el.loop = true;
  el.preload = "auto";
  songEl = el;
  return el;
}

function ensureGraph(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) return ctx;

  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  // Let iOS Safari play on the media channel even when the hardware silent switch is on.
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = "playback";
  } catch {
    // Ignore on browsers without audioSession.
  }

  ctx = new Ctor();
  masterGain = ctx.createGain();
  masterGain.gain.value = muted ? 0 : 1;
  masterGain.connect(ctx.destination);

  reverbNode = ctx.createConvolver();
  reverbNode.buffer = buildImpulse(ctx);
  const reverbGain = ctx.createGain();
  reverbGain.gain.value = 0.32;
  reverbNode.connect(reverbGain);
  reverbGain.connect(masterGain);

  const el = ensureSongElement();
  if (el) {
    songFilter = ctx.createBiquadFilter();
    songFilter.type = "lowpass";
    songFilter.frequency.value = 480;
    songFilter.Q.value = 0.5;

    songGain = ctx.createGain();
    songGain.gain.value = 0;

    const mediaSource = ctx.createMediaElementSource(el);
    mediaSource.connect(songFilter);
    songFilter.connect(songGain);
    songGain.connect(masterGain);
  }

  document.addEventListener("visibilitychange", () => {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    if (document.hidden) {
      masterGain.gain.setTargetAtTime(0, now, 0.08);
      if (songEl && !songEl.paused) songEl.pause();
    } else {
      masterGain.gain.setTargetAtTime(muted ? 0 : 1, now, 0.12);
      if (songWanted && !muted && songEl && songEl.paused) {
        if (ctx.state === "suspended") void ctx.resume();
        void songEl.play().catch(() => {});
      }
    }
  });

  return ctx;
}

function ensureHoldVoices(audio: AudioContext) {
  if (holdStarted || !masterGain || !reverbNode) return;
  holdStarted = true;

  holdFilter = audio.createBiquadFilter();
  holdFilter.type = "lowpass";
  holdFilter.frequency.value = 260;

  holdGain = audio.createGain();
  holdGain.gain.value = 0;

  // Warm Gmaj9 fifth + ninth shimmer while holding the ring.
  for (const [freq, detune, amp] of [
    [196.0, -3, 0.45], // G3
    [293.66, 3, 0.35], // D4
    [440.0, 0, 0.2], // A4
  ] as const) {
    const osc = audio.createOscillator();
    const voiceGain = audio.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.detune.value = detune;
    voiceGain.gain.value = amp;
    osc.connect(voiceGain);
    voiceGain.connect(holdFilter);
    osc.start();
  }

  holdFilter.connect(holdGain);
  holdGain.connect(masterGain);
  holdGain.connect(reverbNode);
}

function playBell(freq: number, opts: { delay?: number; peak?: number; decay?: number; pan?: number } = {}) {
  const audio = ensureGraph();
  if (!audio || !masterGain || !reverbNode || audio.state !== "running") return;

  const { delay = 0, peak = 0.07, decay = 1.9, pan = 0 } = opts;
  const t0 = audio.currentTime + delay;

  const env = audio.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.linearRampToValueAtTime(peak, t0 + 0.014);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);

  const osc1 = audio.createOscillator();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(freq, t0);

  const osc2 = audio.createOscillator();
  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(freq * 2, t0);
  const overtone = audio.createGain();
  overtone.gain.value = 0.14;

  osc1.connect(env);
  osc2.connect(overtone);
  overtone.connect(env);

  if (typeof audio.createStereoPanner === "function") {
    const panner = audio.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-0.65, Math.min(0.65, pan)), t0);
    env.connect(panner);
    panner.connect(masterGain);
    panner.connect(reverbNode);
  } else {
    env.connect(masterGain);
    env.connect(reverbNode);
  }

  osc1.start(t0);
  osc2.start(t0);
  osc1.stop(t0 + decay + 0.05);
  osc2.stop(t0 + decay + 0.05);
}

/** Begin warming up the MP3 network fetch gently in the background. */
export function preloadSound() {
  if (typeof window === "undefined") return;
  const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 300));
  idle(() => {
    ensureSongElement();
  });
}

/** Call synchronously inside a pointerdown / click / keydown user gesture to unlock iOS & Chrome audio. */
export function unlockSound() {
  const audio = ensureGraph();
  if (!audio) return;
  if (audio.state === "suspended") void audio.resume();

  if (songEl && !songPrimed) {
    songPrimed = true;
    if (songGain) songGain.gain.value = 0;
    void songEl
      .play()
      .then(() => {
        if (!songWanted && songEl) {
          songEl.pause();
          songEl.currentTime = 0;
        }
      })
      .catch(() => {
        songPrimed = false;
      });
  }
}

/** Tracks `signals.charge` (0..1) while the landing ring is held down. */
export function setHoldSound(charge: number) {
  if (!ctx || ctx.state !== "running") return;
  ensureHoldVoices(ctx);
  if (!holdGain || !holdFilter) return;

  const now = ctx.currentTime;
  const clamped = Math.max(0, Math.min(1, charge));
  const gain = Math.pow(clamped, 1.35) * 0.06;
  const cutoff = 260 + clamped * 1350;

  holdGain.gain.setTargetAtTime(gain, now, clamped > 0 ? 0.06 : 0.12);
  holdFilter.frequency.setTargetAtTime(cutoff, now, 0.08);
}

function beginSongPlayback(restart: boolean, startAt = 0) {
  const audio = ensureGraph();
  if (!audio || !songEl || !songGain || !songFilter) return;

  setHoldSound(0);

  if (restart) {
    const seek = () => {
      if (!songEl) return;
      try {
        songEl.currentTime = startAt;
      } catch {
        // Ignore if metadata hasn't arrived yet.
      }
    };
    if (songEl.readyState >= 1) seek();
    else if (startAt > 0) songEl.addEventListener("loadedmetadata", seek, { once: true });
  }

  const now = audio.currentTime;
  const targetGain = inLetter ? SONG_LETTER_GAIN : SONG_FULL_GAIN;
  const targetCutoff = inLetter ? 3400 : 20000;

  songGain.gain.cancelScheduledValues(now);
  songGain.gain.setValueAtTime(Math.max(0.0001, songGain.gain.value), now);
  songGain.gain.linearRampToValueAtTime(targetGain, now + 2.8);

  songFilter.frequency.cancelScheduledValues(now);
  songFilter.frequency.setValueAtTime(480, now);
  songFilter.frequency.exponentialRampToValueAtTime(targetCutoff, now + 4.5);

  // Soft opening chord shimmer as the bouquet unwraps.
  [392.0, 493.88, 587.33, 739.99].forEach((freq, i) => {
    playBell(freq, { delay: i * 0.09, peak: 0.045, decay: 2.4, pan: (i - 1.5) * 0.25 });
  });

  if (!muted) {
    void songEl.play().catch(() => {});
  }
}

/** Starts the song and opening shimmer when the bouquet opens (with fallback unlock if skipped in dev). */
export function openBouquetSound(restart = true, startAt = 0) {
  songWanted = true;
  const audio = ensureGraph();
  if (!audio) return;

  if (audio.state === "running") {
    beginSongPlayback(restart, startAt);
    return;
  }

  void audio.resume().then(() => {
    if (audio.state === "running" && songWanted) beginSongPlayback(restart, startAt);
  });

  // If opened without a gesture (e.g. `/?t=30`), start on the very first tap or keypress.
  if (!gestureCleanup && typeof window !== "undefined") {
    const resumeOnGesture = () => {
      gestureCleanup?.();
      unlockSound();
      if (songWanted) beginSongPlayback(restart, startAt);
    };
    window.addEventListener("pointerdown", resumeOnGesture, { once: true, passive: true });
    window.addEventListener("keydown", resumeOnGesture, { once: true });
    gestureCleanup = () => {
      window.removeEventListener("pointerdown", resumeOnGesture);
      window.removeEventListener("keydown", resumeOnGesture);
      gestureCleanup = null;
    };
  }
}

/** Gently fades down during the 500ms veil between replays. */
export function fadeOutForReplay() {
  if (!ctx || !songGain) return;
  const now = ctx.currentTime;
  songGain.gain.cancelScheduledValues(now);
  songGain.gain.setTargetAtTime(0.0001, now, 0.12);
}

/** Plays a flower's unique harmonic chime panned lightly toward where it was tapped. */
export function chimeFlower(flower: FlowerId, x?: number) {
  unlockSound();
  const freq = FLOWER_NOTES[flower];
  const pan = typeof window !== "undefined" && typeof x === "number" ? (x / Math.max(1, window.innerWidth)) * 2 - 1 : 0;
  playBell(freq, { peak: 0.068, decay: 1.85, pan });
}

/** Soft two-note chime when the 7th flower unlocks the letter. */
export function chimeLetterReady() {
  playBell(493.88, { delay: 0.12, peak: 0.05, decay: 2.1, pan: -0.2 });
  playBell(739.99, { delay: 0.28, peak: 0.055, decay: 2.4, pan: 0.2 });
}

/** Ascending Gmaj9 glissando when all 17 notes are found and the sky answers. */
export function chimeFinale() {
  const notes = [392.0, 493.88, 587.33, 739.99, 880.0, 987.77, 1174.66];
  notes.forEach((freq, i) => {
    playBell(freq, {
      delay: 0.1 + i * 0.11,
      peak: 0.052,
      decay: 2.6,
      pan: -0.5 + (i / (notes.length - 1)) * 1.0,
    });
  });
}

/** Softly warms and ducks the music while reading the letter, then opens back up after. */
export function setLetterSound(open: boolean) {
  inLetter = open;
  if (!ctx || !songGain || !songFilter || !songWanted) return;

  const now = ctx.currentTime;
  const targetGain = open ? SONG_LETTER_GAIN : SONG_FULL_GAIN;
  const targetCutoff = open ? 3400 : 20000;

  songGain.gain.cancelScheduledValues(now);
  songGain.gain.setTargetAtTime(targetGain, now, 0.32);

  songFilter.frequency.cancelScheduledValues(now);
  songFilter.frequency.setTargetAtTime(targetCutoff, now, 0.35);

  if (open) {
    playBell(587.33, { peak: 0.04, decay: 1.8, pan: 0.15 });
  }
}

export function toggleMute() {
  muted = !muted;
  const audio = ensureGraph();
  if (audio && masterGain) {
    const now = audio.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(muted ? 0 : 1, now, 0.08);
    if (!muted && songWanted && songEl && songEl.paused) {
      if (audio.state === "suspended") void audio.resume();
      void songEl.play().catch(() => {});
    }
  }
  notify();
}

export function subscribeMuted(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getMuted() {
  return muted;
}

/** Current playback position of `public/song.mp3` in seconds, or null when silent/paused. */
export function getSongTime(): number | null {
  if (!songEl || muted || songEl.paused) return null;
  return songEl.currentTime;
}
