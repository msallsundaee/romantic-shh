import type { FlowerId } from "@/lib/flowers/ids";

// Pitch map in Gmaj9 (G, A, B, D, E, F#) — tuned to harmonize with `public/song.mp3`.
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

const SONG_FULL_VOL = 0.58;
const SONG_LETTER_VOL = 0.3;

// ── Native hardware-buffered song playback (isolated from WebGL / Web Audio spikes) ──
let songEl: HTMLAudioElement | null = null;
let songPrimed = false;
let songWanted = false;
let inLetter = false;
let fadeRaf = 0;

// ── Lightweight Web Audio context solely for hold swell & soft flower chimes ──
let ctx: AudioContext | null = null;
let fxGain: GainNode | null = null;
let holdNodes: { oscs: OscillatorNode[]; filter: BiquadFilterNode; gain: GainNode } | null = null;
let holdReleasing = false;
let holdStopTimer = 0;
let activeBells = 0;
const MAX_BELLS = 14;

let muted = false;
let visibilityBound = false;
let gestureCleanup: (() => void) | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

function bindVisibility() {
  if (visibilityBound || typeof document === "undefined") return;
  visibilityBound = true;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (fadeRaf) {
        cancelAnimationFrame(fadeRaf);
        fadeRaf = 0;
      }
      if (songEl && !songEl.paused) songEl.pause();
      if (ctx && ctx.state === "running") void ctx.suspend().catch(() => {});
    } else {
      if (ctx && ctx.state === "suspended" && !muted) void ctx.resume().catch(() => {});
      if (songWanted && !muted && songEl && songEl.paused) {
        void songEl.play().catch(() => {});
        fadeSongTo(inLetter ? SONG_LETTER_VOL : SONG_FULL_VOL, 0.45);
      }
    }
  });
}

function ensureSongElement() {
  if (typeof window === "undefined") return null;
  if (songEl) return songEl;
  bindVisibility();
  const el = new Audio("/song.mp3");
  el.loop = true;
  el.preload = "auto";
  el.volume = 0;
  el.muted = muted;
  songEl = el;
  return el;
}

/** Smoothly eases `songEl.volume` without touching Web Audio DSP buffers. */
function fadeSongTo(target: number, durationSec: number) {
  const el = songEl;
  if (!el) return;
  if (fadeRaf) {
    cancelAnimationFrame(fadeRaf);
    fadeRaf = 0;
  }

  const end = muted ? 0 : clamp01(target);
  const start = el.volume;
  if (durationSec <= 0.02 || Math.abs(end - start) < 0.002) {
    try {
      el.volume = end;
    } catch {
      // iOS Safari exposes read-only volume; `el.muted` handles mute cleanly.
    }
    return;
  }

  const t0 = performance.now();
  const ms = durationSec * 1000;
  const step = (now: number) => {
    const p = clamp01((now - t0) / ms);
    const eased = 1 - Math.pow(1 - p, 2);
    try {
      el.volume = clamp01(start + (end - start) * eased);
    } catch {
      fadeRaf = 0;
      return;
    }
    if (p < 1) fadeRaf = requestAnimationFrame(step);
    else fadeRaf = 0;
  };
  fadeRaf = requestAnimationFrame(step);
}

function ensureFxContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) return ctx;

  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  bindVisibility();

  // Let iOS Safari play on the media channel even when the hardware silent switch is on.
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = "playback";
  } catch {
    // Ignore on browsers without audioSession.
  }

  // `playback` requests a generous hardware buffer so WebGL clicks never starve audio.
  try {
    ctx = new Ctor({ latencyHint: "playback" });
  } catch {
    ctx = new Ctor();
  }

  fxGain = ctx.createGain();
  fxGain.gain.value = muted ? 0 : 1;
  fxGain.connect(ctx.destination);
  return ctx;
}

function stopHoldVoices() {
  if (holdStopTimer) {
    window.clearTimeout(holdStopTimer);
    holdStopTimer = 0;
  }
  holdReleasing = false;
  const active = holdNodes;
  if (!active) return;
  holdNodes = null;
  for (const osc of active.oscs) {
    try {
      osc.stop();
      osc.disconnect();
    } catch {
      // Already stopped.
    }
  }
  try {
    active.filter.disconnect();
    active.gain.disconnect();
  } catch {
    // Ignore.
  }
}

function ensureHoldVoices(audio: AudioContext) {
  if (holdStopTimer) {
    window.clearTimeout(holdStopTimer);
    holdStopTimer = 0;
  }
  holdReleasing = false;
  if (holdNodes || !fxGain) return holdNodes;

  const filter = audio.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 260;

  const gain = audio.createGain();
  gain.gain.value = 0;

  const oscs: OscillatorNode[] = [];
  for (const [freq, detune, amp] of [
    [196.0, -3, 0.45], // G3
    [293.66, 3, 0.35], // D4
    [440.0, 0, 0.2], // A4
  ] as const) {
    const osc = audio.createOscillator();
    const voice = audio.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.detune.value = detune;
    voice.gain.value = amp;
    osc.connect(voice);
    voice.connect(filter);
    osc.start(audio.currentTime + 0.01);
    oscs.push(osc);
  }

  filter.connect(gain);
  gain.connect(fxGain);
  holdNodes = { oscs, filter, gain };
  return holdNodes;
}

/** Pure, click-free harmonic bell with automatic node cleanup on finish. */
function playBell(freq: number, opts: { delay?: number; peak?: number; decay?: number; pan?: number } = {}) {
  if (muted || activeBells >= MAX_BELLS) return;
  const audio = ensureFxContext();
  if (!audio || !fxGain || audio.state !== "running") return;

  activeBells += 1;
  const { delay = 0, peak = 0.06, decay = 1.85, pan = 0 } = opts;
  // 18ms lookahead avoids sample-boundary pops when triggered directly from a pointer click.
  const t0 = audio.currentTime + 0.018 + delay;
  const end = t0 + decay;

  const env = audio.createGain();
  env.gain.value = 0;
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(peak, t0 + 0.024);
  env.gain.exponentialRampToValueAtTime(0.0008, end - 0.04);
  env.gain.linearRampToValueAtTime(0, end);

  const osc1 = audio.createOscillator();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(freq, t0);

  const osc2 = audio.createOscillator();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(freq * 2, t0);
  osc2.detune.setValueAtTime(4, t0);

  const overtone = audio.createGain();
  overtone.gain.value = 0.16;

  osc1.connect(env);
  osc2.connect(overtone);
  overtone.connect(env);

  let panner: StereoPannerNode | null = null;
  if (typeof audio.createStereoPanner === "function") {
    panner = audio.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-0.55, Math.min(0.55, pan)), t0);
    env.connect(panner);
    panner.connect(fxGain);
  } else {
    env.connect(fxGain);
  }

  osc1.onended = () => {
    activeBells = Math.max(0, activeBells - 1);
    try {
      osc1.disconnect();
      osc2.disconnect();
      overtone.disconnect();
      env.disconnect();
      panner?.disconnect();
    } catch {
      // Ignore already-disconnected nodes.
    }
  };

  osc1.start(t0);
  osc2.start(t0);
  osc1.stop(end + 0.02);
  osc2.stop(end + 0.02);
}

/** Begin warming up the MP3 network fetch gently in the background. */
export function preloadSound() {
  if (typeof window === "undefined") return;
  const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 300));
  idle(() => {
    ensureSongElement();
  });
}

/** Call synchronously inside a pointerdown / click / keydown gesture to unlock iOS & Chrome audio. */
export function unlockSound() {
  const audio = ensureFxContext();
  if (audio && audio.state === "suspended") void audio.resume().catch(() => {});

  const el = ensureSongElement();
  if (el && !songPrimed) {
    songPrimed = true;
    el.muted = true;
    try {
      el.volume = 0;
    } catch {
      // Ignore read-only volume on iOS.
    }
    void el
      .play()
      .then(() => {
        if (!songWanted && songEl) {
          songEl.pause();
          songEl.currentTime = 0;
          songEl.muted = muted;
        }
      })
      .catch(() => {
        songPrimed = false;
        if (songEl) songEl.muted = muted;
      });
  }
}

/** Tracks `signals.charge` (0..1) while the landing ring is held down. */
export function setHoldSound(charge: number) {
  if (muted) return;
  const clamped = clamp01(charge);

  if (clamped <= 0.001) {
    if (holdNodes && !holdReleasing && ctx && ctx.state === "running") {
      holdReleasing = true;
      // Exponential tail from the exact current automated value prevents release pops.
      holdNodes.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.055);
      holdStopTimer = window.setTimeout(stopHoldVoices, 420);
    }
    return;
  }

  if (!ctx || ctx.state !== "running") return;
  const nodes = ensureHoldVoices(ctx);
  if (!nodes) return;

  const now = ctx.currentTime;
  const gain = Math.pow(clamped, 1.35) * 0.055;
  const cutoff = 260 + clamped * 1250;

  nodes.gain.gain.setTargetAtTime(gain, now, 0.07);
  nodes.filter.frequency.setTargetAtTime(cutoff, now, 0.09);
}

function beginSongPlayback(restart: boolean, startAt = 0) {
  const el = ensureSongElement();
  if (!el) return;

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
    if (el.readyState >= 1) seek();
    else if (startAt > 0) el.addEventListener("loadedmetadata", seek, { once: true });
  }

  try {
    el.volume = 0;
  } catch {
    // Ignore read-only volume on iOS.
  }
  el.muted = muted;

  // Soft opening chord shimmer as the bouquet unwraps.
  [392.0, 493.88, 587.33, 739.99].forEach((freq, i) => {
    playBell(freq, { delay: i * 0.095, peak: 0.04, decay: 2.2, pan: (i - 1.5) * 0.22 });
  });

  if (!muted) {
    void el
      .play()
      .then(() => {
        fadeSongTo(inLetter ? SONG_LETTER_VOL : SONG_FULL_VOL, 2.8);
      })
      .catch(() => {});
  }
}

/** Starts the song and opening shimmer when the bouquet opens (with fallback unlock in dev skip). */
export function openBouquetSound(restart = true, startAt = 0) {
  songWanted = true;
  gestureCleanup?.();
  const el = ensureSongElement();
  const audio = ensureFxContext();
  if (!el) return;

  let started = false;
  const startOnce = () => {
    if (started || !songWanted) return;
    started = true;
    gestureCleanup?.();
    beginSongPlayback(restart, startAt);
  };

  if (audio && audio.state === "running") {
    startOnce();
    return;
  }

  if (audio) {
    void audio
      .resume()
      .then(() => {
        if (audio.state === "running") startOnce();
      })
      .catch(() => {});
  }

  // If opened without a gesture (e.g. `/?t=30`), start on the very first tap or keypress.
  if (typeof window !== "undefined") {
    const resumeOnGesture = () => {
      gestureCleanup?.();
      unlockSound();
      startOnce();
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
  fadeSongTo(0, 0.38);
}

/** Plays a flower's unique harmonic chime panned lightly toward where it was tapped. */
export function chimeFlower(flower: FlowerId, x?: number) {
  if (muted) return;
  const audio = ensureFxContext();
  const freq = FLOWER_NOTES[flower];
  const pan = typeof window !== "undefined" && typeof x === "number" ? (x / Math.max(1, window.innerWidth)) * 2 - 1 : 0;

  if (audio && audio.state === "suspended") {
    void audio
      .resume()
      .then(() => {
        playBell(freq, { peak: 0.055, decay: 1.75, pan });
      })
      .catch(() => {});
    return;
  }
  playBell(freq, { peak: 0.055, decay: 1.75, pan });
}

/** Soft two-note chime when the 7th flower unlocks the letter. */
export function chimeLetterReady() {
  playBell(493.88, { delay: 0.12, peak: 0.045, decay: 2.0, pan: -0.2 });
  playBell(739.99, { delay: 0.28, peak: 0.05, decay: 2.2, pan: 0.2 });
}

/** Ascending Gmaj9 glissando when all 17 notes are found and the sky answers. */
export function chimeFinale() {
  const notes = [392.0, 493.88, 587.33, 739.99, 880.0, 987.77, 1174.66];
  notes.forEach((freq, i) => {
    playBell(freq, {
      delay: 0.1 + i * 0.11,
      peak: 0.046,
      decay: 2.4,
      pan: -0.45 + (i / (notes.length - 1)) * 0.9,
    });
  });
}

/** Softly ducks the music while reading the letter, then opens back up after. */
export function setLetterSound(open: boolean) {
  inLetter = open;
  if (!songEl || !songWanted) return;
  fadeSongTo(open ? SONG_LETTER_VOL : SONG_FULL_VOL, 0.9);
  if (open) {
    playBell(587.33, { peak: 0.036, decay: 1.7, pan: 0.15 });
  }
}

export function toggleMute() {
  muted = !muted;
  const el = ensureSongElement();
  if (el) {
    el.muted = muted;
    if (muted) {
      fadeSongTo(0, 0.15);
    } else if (songWanted) {
      if (el.paused) void el.play().catch(() => {});
      fadeSongTo(inLetter ? SONG_LETTER_VOL : SONG_FULL_VOL, 0.35);
    }
  }

  if (ctx && fxGain) {
    fxGain.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.03);
    if (!muted && ctx.state === "suspended") void ctx.resume().catch(() => {});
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
