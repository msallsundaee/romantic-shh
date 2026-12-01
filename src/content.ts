// Every word on the site lives here. This is the one file to personalise:
// change the lines below and the flower will say them.

export const content = {
  // The opening screen.
  opening: "I made something for you.",
  open: "Open your flower",

  // Shown once the rose has fully opened.
  bloomed: "For you, always.",
  hint: "Touch the flower",

  // One of these appears each time the flower is touched, in this order, then round again.
  notes: [
    "It took its time to open. So did I, until you.",
    "I think of you most in the quiet moments.",
    "You make ordinary days feel like this.",
    "Still here. Still yours.",
  ],

  letterOpen: "Read your letter",
  letterClose: "Back to the flower",
  replay: "Watch it bloom again",

  letter: {
    greeting: "My love,",
    paragraphs: [
      "I wanted to give you something that wouldn't fade by the end of the week. So I made you a flower that opens every time you come back to it.",
      "I'm not always good at saying things out loud. But I notice everything: the way you laugh before the joke is finished, the way a room feels different once you're in it.",
      "Loving you has been the quietest, surest thing I know. It didn't arrive all at once. It opened slowly, petal by petal, until one day I looked and it was simply there, and had been for a while.",
      "Whenever you need reminding, come back here. It will bloom again. It always will.",
    ],
    signature: "Yours, always.",
  },

  // Shown instead of the flower on a browser too old to draw it.
  unsupported: "This flower needs a newer browser to open.",

  // Read by screen readers in place of the 3D flower.
  flowerLabel: "A pink rose, slowly blooming",
};
