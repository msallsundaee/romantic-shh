// One quiet way for words to arrive: they settle out of a soft blur.
export const ease = [0.16, 1, 0.3, 1] as const;

const hidden = { opacity: 0, y: 8, filter: "blur(6px)" };
const shown = { opacity: 1, y: 0, filter: "blur(0px)" };

export const reveal = (delay = 0) => ({
  initial: hidden,
  animate: shown,
  transition: { duration: 1.6, ease, delay },
});

export const dissolve = { opacity: 0, filter: "blur(6px)", transition: { duration: 0.8, ease } };
// Whole blocks leave by fading only: blurring a large layer over the canvas is costly on phones.
export const fadeOut = { opacity: 0, transition: { duration: 0.8, ease } };

// For a run of lines that appear one after another.
export const lines = {
  hidden: {},
  show: { transition: { staggerChildren: 0.5, delayChildren: 0.7 } },
};
export const line = {
  hidden,
  show: { ...shown, transition: { duration: 1.6, ease } },
};
