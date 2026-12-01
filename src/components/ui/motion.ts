// How words move here: they rise a little and settle. Unhurried, never sluggish.
export const ease = [0.16, 1, 0.3, 1] as const;

const hidden = { opacity: 0, y: 12 };
const shown = { opacity: 1, y: 0 };

export const rise = (delay = 0) => ({
  initial: hidden,
  animate: shown,
  transition: { duration: 1.1, ease, delay },
});

export const fadeOut = { opacity: 0, transition: { duration: 0.5, ease } };

// A soft landing with the faintest overshoot: a note arriving, the counter ticking.
export const spring = { type: "spring", stiffness: 260, damping: 22 } as const;

// For a run of lines that appear one after another.
export const lines = {
  hidden: {},
  show: { transition: { staggerChildren: 0.45, delayChildren: 0.5 } },
};
export const line = {
  hidden,
  show: { ...shown, transition: { duration: 1.1, ease } },
};
