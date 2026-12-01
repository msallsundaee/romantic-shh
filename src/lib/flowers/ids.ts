/** Every flower in the bouquet that holds a note, by name. `src/content.ts` has one note for each. */
export const FLOWER_IDS = [
  "blushPeony",
  "creamPeony",
  "blushRose",
  "creamRose",
  "mauveRose",
  "wineRose",
  "dahlia",
  "blushTulip",
  "creamTulip",
  "plumTulip",
  "pinkLily",
  "whiteLily",
  "pinkDaisy",
  "whiteDaisy",
  "lavenderLeft",
  "lavenderMiddle",
  "lavenderRight",
] as const;
export type FlowerId = (typeof FLOWER_IDS)[number];
