import { cn } from "cn";
import { motion } from "motion/react";
import type { MotionStyle } from "motion/react";

const ART = {
  cta: { height: 1200, width: 2400 },
  hero: { height: 1350, width: 2400 },
} as const;

// Background artwork in both themes: the dark version is lit from a black
// field and screens onto the page, the light one is drawn on white and
// multiplies, so neither shows its box. The wrapper blends, not the image, so
// a transform on the wrapper (parallax) keeps the blend. Lazy, so only the
// shown one loads.
export const ThemedArt = ({
  className,
  name,
  style,
}: {
  className?: string;
  name: keyof typeof ART;
  style?: MotionStyle;
}) => {
  const { height, width } = ART[name];
  const source = (suffix: string) => ({
    sizes: "100vw",
    src: `/images/${name}-glow${suffix}.webp`,
    srcSet: `/images/${name}-glow${suffix}-1200.webp 1200w, /images/${name}-glow${suffix}.webp 2400w`,
  });
  const shared = "pointer-events-none w-full select-none";
  return (
    <motion.div
      aria-hidden
      className={cn("mix-blend-multiply dark:mix-blend-screen", className)}
      style={style}
    >
      <img
        alt=""
        className={cn(shared, "dark:hidden")}
        decoding="async"
        height={height}
        loading="lazy"
        width={width}
        {...source("-light")}
      />
      <img
        alt=""
        className={cn(shared, "fade-edges hidden dark:block")}
        decoding="async"
        height={height}
        loading="lazy"
        width={width}
        {...source("")}
      />
    </motion.div>
  );
};
