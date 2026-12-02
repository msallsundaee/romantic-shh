// Every word on the site lives here. This is the one file to personalise:
// change the lines below and the bouquet will say them.
import type { FlowerId } from "@/lib/flowers/ids";

// One note per flower. It appears where that flower is tapped.
const notes: Record<FlowerId, string> = {
  blushPeony: "Peonies take their time to open. So did I. Thank you for waiting.",
  creamPeony: "This one is for the mornings. You're always my first thought.",
  blushRose: "A rose, because some things don't need explaining. I love you.",
  creamRose: "For how gentle you are with me, even when I'm not easy.",
  mauveRose: "For every small thing you remember about me. I notice. Every time.",
  wineRose: "The dark one is for how much. It's a lot. More than I let on.",
  dahlia: "A dahlia, for staying. I'd choose you again.",
  blushTulip: "Tulips keep growing after they're cut. That's how this feels. More, every day.",
  creamTulip: "For your laugh. The real one, the one you try to hide.",
  plumTulip: "For the hard days we got through. I'm glad it was with you.",
  pinkLily: "A lily fills the whole room. So do you, the second you walk in.",
  whiteLily: "For the way you look at me when you think I'm not looking.",
  pinkDaisy: "Daisies, for the simple days. Those are my favourite ones with you.",
  whiteDaisy: "You never have to count the petals. The answer is yes.",
  lavenderLeft: "For the nights we talked until it got late and didn't care.",
  lavenderMiddle: "Lavender, for calm. You're where I go quiet.",
  lavenderRight: "For everything still ahead of us. I can't wait.",
};

export const content = {
  // Shown while the 3D scene prepares its first frame (keeps the surprise).
  loading: "Something for you…",

  // The landing screen.
  landing: {
    title: "I picked these for you.",
    line: "Every flower is holding something I've wanted to tell you.",
    control: "Hold to open",
    nudge: "Keep holding", // shown after a tap that was too short
  },

  // Once the whole bouquet is open.
  bloomed: "Each one is holding something.",
  hint: "Tap a flower.",
  zoomHint: "Pinch or scroll to look closer.",
  counter: (n: number, total: number) => `${n} of ${total}`,
  nextNote: "Next flower", // reveals a note without having to tap a flower

  notes,

  // Once a few notes have been found, the letter is offered; the rest can still be looked for.
  letterAfter: 7,
  letterReady: "There's a letter in here, too.",
  letterOpen: "Read the letter",
  // Once every note has been found.
  allFound: "That's every one. You found them all.",
  letterClose: "Back to the flowers",
  replay: "Replay",
  soundMute: "Mute music",
  soundUnmute: "Unmute music",

  letter: {
    greeting: "For you,",
    paragraphs: [
      "I wanted to give you flowers that would last, so I made these.",
      "I chose every one on purpose. They don't say it as well as I'd like to, so here it is plainly: I love you. My days are softer with you in them.",
      "I love the way you listen. I love that you remember the small things. I love that I get to be the one next to you.",
      "Come back whenever you want. They'll open for you every time.",
    ],
    signature: "All my love",
  },

  // Shown instead of the bouquet on a browser too old to draw it.
  unsupported: "These flowers need a newer browser to open.",

  // Read by screen readers in place of the 3D scene.
  flowerLabel: "A bouquet of flowers opening in the dark",
};
