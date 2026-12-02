export type LyricStage = "crown" | "left" | "right" | "low";

export type LyricSegment = {
  text: string;
  /** Rendered in warm champagne calligraphy (`--script`) as an emotional accent. */
  script?: boolean;
};

export type CoupletLine = {
  /** Exact timestamp in seconds (`public/song.mp3`) when this line begins writing. */
  at: number;
  /** Expected vocal duration in seconds for pacing the handwriting sweep. */
  span?: number;
  segments: LyricSegment[];
};

export type StoryMoment = {
  at: number;
  until: number;
  stage: LyricStage;
  lines: CoupletLine[];
};

const s = (text: string, script = false): LyricSegment => (script ? { text, script: true } : { text });

const RAW_MOMENTS: Array<{ stage: LyricStage; until?: number; lines: CoupletLine[] }> = [
  // ── Verse 1, Stanza A (calm opening stage) ───────────────────────────────
  {
    stage: "left",
    lines: [
      { at: 17.59, span: 1.9, segments: [s("Need you in the morning")] },
      { at: 20.71, span: 1.4, segments: [s("you know that's right")] },
    ],
  },
  {
    stage: "left",
    lines: [
      { at: 22.83, span: 2.3, segments: [s("Need you in the afternoon and every night")] },
      { at: 25.96, span: 1.5, segments: [s("you know "), s("I do", true)] },
    ],
  },

  // ── Verse 1, Stanza B (answering stage) ──────────────────────────────────
  {
    stage: "right",
    lines: [
      { at: 28.4, span: 2.6, segments: [s("Yeah, you know how to love me")] },
      { at: 32.08, span: 1.8, segments: [s("I can't do without")] },
    ],
  },
  {
    stage: "right",
    until: 45.4,
    lines: [
      { at: 36.05, span: 2.4, segments: [s("I can't help the way that I feel")] },
      { at: 40.26, span: 2.5, segments: [s("Outta that dress, hold on to them heels")] },
    ],
  },

  // ── Verse 1 Climax (dead-center sky) ─────────────────────────────────────
  {
    stage: "crown",
    lines: [{ at: 48.39, span: 2.1, segments: [s("Never loved you more than "), s("I do", true), s(" right now")] }],
  },

  // ── Pre-Chorus 1 ─────────────────────────────────────────────────────────
  {
    stage: "low",
    lines: [
      { at: 51.03, span: 3.1, segments: [s("All these fears just wash away, my baby")] },
      { at: 57.62, span: 1.5, segments: [s("it's not complicated")] },
    ],
  },
  {
    stage: "low",
    lines: [
      { at: 59.75, span: 2.8, segments: [s("These feelings won't fade away")] },
      { at: 65.9, span: 1.3, segments: [s("away", true)] },
    ],
  },

  // ── Chorus 1 (anchored dead-center above the bouquet throughout) ─────────
  {
    stage: "crown",
    lines: [
      { at: 68.21, span: 1.1, segments: [s("I do", true)] },
      { at: 70.49, span: 2.4, segments: [s("I mean it when I said that "), s("I do", true)] },
    ],
  },
  {
    stage: "crown",
    lines: [
      { at: 74.75, span: 2.4, segments: [s("Nobody gets to touch you, "), s("I do", true)] },
      { at: 78.95, span: 2.6, segments: [s("You will always be the one that I choose")] },
    ],
  },
  {
    stage: "crown",
    lines: [
      { at: 83.14, span: 2.5, segments: [s("I know you love the things that I do")] },
      { at: 87.42, span: 2.4, segments: [s("I mean it when I said that "), s("I do", true)] },
    ],
  },
  {
    stage: "crown",
    until: 101.2,
    lines: [
      { at: 91.57, span: 2.4, segments: [s("Nobody gets to touch you, "), s("I do", true)] },
      { at: 95.77, span: 2.7, segments: [s("You will always be the one that I choose")] },
    ],
  },

  // ── Verse 2, Stanza A ────────────────────────────────────────────────────
  {
    stage: "right",
    lines: [
      { at: 102.05, span: 1.7, segments: [s("I just wanna say")] },
      { at: 106.34, span: 2.0, segments: [s("if something's going down")] },
    ],
  },
  {
    stage: "right",
    lines: [
      { at: 111.06, span: 1.8, segments: [s("Let's communicate it")] },
      { at: 115.28, span: 1.9, segments: [s("we can make it okay")] },
    ],
  },

  // ── Verse 2, Stanza B ────────────────────────────────────────────────────
  {
    stage: "left",
    lines: [
      { at: 119.87, span: 2.5, segments: [s("A little love can go the longest way")] },
      { at: 123.71, span: 2.6, segments: [s("Oh babe, let's call in sick, let's take the day")] },
    ],
  },
  {
    stage: "left",
    lines: [
      { at: 127.97, span: 2.6, segments: [s("Just make a promise, girl, you'll never change")] },
      { at: 132.06, span: 2.3, segments: [s("Hurry up, get over here, don't make me wait")] },
    ],
  },

  // ── Pre-Chorus 2 ─────────────────────────────────────────────────────────
  {
    stage: "low",
    lines: [
      { at: 135.3, span: 3.1, segments: [s("All these fears just wash away, my baby")] },
      { at: 141.91, span: 1.5, segments: [s("it's not complicated")] },
    ],
  },
  {
    stage: "low",
    lines: [
      { at: 143.99, span: 2.8, segments: [s("These feelings won't fade away")] },
      { at: 150.07, span: 1.3, segments: [s("away", true)] },
    ],
  },

  // ── Chorus 2 (anchored dead-center above the bouquet) ────────────────────
  {
    stage: "crown",
    lines: [
      { at: 152.38, span: 1.1, segments: [s("I do", true)] },
      { at: 154.74, span: 2.4, segments: [s("I mean it when I said that "), s("I do", true)] },
    ],
  },
  {
    stage: "crown",
    lines: [
      { at: 158.93, span: 2.4, segments: [s("Nobody gets to touch you, "), s("I do", true)] },
      { at: 163.17, span: 2.6, segments: [s("You will always be the one that I choose")] },
    ],
  },
  {
    stage: "crown",
    lines: [
      { at: 167.37, span: 2.5, segments: [s("I know you love the things that I do")] },
      { at: 171.6, span: 2.4, segments: [s("I mean it when I said that "), s("I do", true)] },
    ],
  },
  {
    stage: "crown",
    until: 185.4,
    lines: [
      { at: 175.77, span: 2.4, segments: [s("Nobody gets to touch you, "), s("I do", true)] },
      { at: 180.07, span: 2.7, segments: [s("You will always be the one that I choose")] },
    ],
  },

  // ── Outro (calm lower whisper, finishing high in the crown) ──────────────
  {
    stage: "low",
    lines: [
      { at: 186.03, span: 1.7, segments: [s("Pulling you close like this")] },
      { at: 188.16, span: 1.7, segments: [s("two hands on your hips")] },
    ],
  },
  {
    stage: "low",
    lines: [
      { at: 190.24, span: 1.7, segments: [s("Red shade on your lips")] },
      { at: 192.35, span: 1.7, segments: [s("got it all on my skin")] },
    ],
  },
  {
    stage: "crown",
    lines: [
      { at: 194.44, span: 1.7, segments: [s("Pulling you close like this")] },
      { at: 196.56, span: 1.7, segments: [s("two hands on your hips")] },
    ],
  },
  {
    stage: "crown",
    until: 206.2,
    lines: [
      { at: 198.68, span: 1.7, segments: [s("Red shade on your lips")] },
      { at: 200.72, span: 2.2, segments: [s("got it all on my skin", true)] },
    ],
  },
];

const BREATH = 0.38; // seconds of quiet dissolve between consecutive couplets

export const STORY_MOMENTS: StoryMoment[] = RAW_MOMENTS.map((m, i) => {
  const at = m.lines[0].at;
  const nextAt = RAW_MOMENTS[i + 1]?.lines[0].at;
  const defaultUntil = nextAt !== undefined ? Math.max(at + 1.2, nextAt - BREATH) : at + 7;
  return {
    at,
    until: m.until ?? defaultUntil,
    stage: m.stage,
    lines: m.lines,
  };
});
