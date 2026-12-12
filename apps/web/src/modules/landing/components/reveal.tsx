import { motion } from "motion/react";
import type { ReactNode } from "react";

import { reveal, stagger, VIEWPORT } from "@/modules/landing/lib/motion";

// A section's heading block: its children rise in turn as it scrolls in.
export const RevealGroup = ({
  children,
  className,
  gap,
}: {
  children: ReactNode;
  className?: string;
  gap?: number;
}) => (
  <motion.div
    className={className}
    data-reveal
    initial="hidden"
    variants={stagger(gap)}
    viewport={VIEWPORT}
    whileInView="shown"
  >
    {children}
  </motion.div>
);

// One child of a RevealGroup (or of any parent running the `stagger` variants).
export const RevealItem = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <motion.div className={className} data-reveal variants={reveal}>
    {children}
  </motion.div>
);
