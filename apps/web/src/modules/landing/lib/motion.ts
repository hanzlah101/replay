import { stagger as staggerDelays } from "motion/react";
import type { Transition, Variants } from "motion/react";

// The site's one curve (--ease-out in styles.css), for Motion.
export const EASE_OUT = [0.23, 1, 0.32, 1] as const;

// Sections reveal once, a little before they're fully in view.
export const VIEWPORT = { margin: "0px 0px -12% 0px", once: true } as const;

const REVEAL: Transition = { duration: 0.7, ease: EASE_OUT };

// A block that rises out of a slight blur as it scrolls into view. Under
// reduced motion MotionConfig drops the movement and keeps the fade.
export const reveal: Variants = {
  hidden: { filter: "blur(6px)", opacity: 0, y: 20 },
  shown: { filter: "blur(0px)", opacity: 1, transition: REVEAL, y: 0 },
};

// A parent that reveals its `reveal` children one after another.
export const stagger = (gap = 0.06, delay = 0): Variants => ({
  hidden: {},
  shown: {
    transition: { delayChildren: staggerDelays(gap, { startDelay: delay }) },
  },
});
