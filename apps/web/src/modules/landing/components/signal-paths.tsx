import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import { useRef } from "react";

import { LogoMark } from "@/modules/landing/components/logo";
import { RevealGroup, RevealItem } from "@/modules/landing/components/reveal";

// The drawing's coordinate space; the overlay labels use the same numbers.
const WIDTH = 1440;
const HEIGHT = 800;
const CENTER = { x: 720, y: 400 };
const END_X = 1060;

const OUTPUTS = [
  "The recording",
  "Notes by topic",
  "Decisions",
  "Action items and owners",
  "A spoken recap",
] as const;

const STARTS = [130, 250, 400, 560, 680];
const ENDS = [150, 275, 400, 525, 650];
// Each line's color, a token per theme (styles.css).
const STROKES = [
  "stroke-signal-1",
  "stroke-signal-2",
  "stroke-signal-3",
  "stroke-signal-4",
  "stroke-signal-5",
] as const;

// Each line wavers in from the left edge, meets the others at Replay, then
// fans out to its own output on the right.
const pathFor = (i: number) => {
  const y0 = STARTS[i] ?? CENTER.y;
  const y1 = ENDS[i] ?? CENTER.y;
  const wobble = (i % 2 === 0 ? 1 : -1) * (70 + i * 12);
  const mid = y0 + (CENTER.y - y0) * 0.45;
  return [
    `M -20 ${y0}`,
    `C 110 ${y0 - wobble}, 230 ${y0 + wobble}, 350 ${mid}`,
    `S 520 ${CENTER.y}, ${CENTER.x} ${CENTER.y}`,
    `C 880 ${CENTER.y}, 940 ${y1}, ${END_X} ${y1}`,
  ].join(" ");
};

// A point in the drawing as a percentage of its box, for labels placed over
// it with `left-(--x) top-(--y)`.
const toX = (x: number) => `${(x / WIDTH) * 100}%`;
const toY = (y: number) => `${(y / HEIGHT) * 100}%`;

// When each line starts and finishes drawing, as a share of the scroll.
const drawRange = (i: number) => [0.05 + i * 0.035, 0.62 + i * 0.035] as const;

const Signal = ({
  index,
  progress,
}: {
  index: number;
  progress: MotionValue<number>;
}) => {
  // Reduced motion: every line is drawn from the start.
  const isReduced = useReducedMotion() === true;
  const pathLength = useTransform(
    progress,
    [...drawRange(index)],
    isReduced ? [1, 1] : [0, 1]
  );
  const d = pathFor(index);
  return (
    <>
      <motion.path
        d={d}
        className={STROKES[index]}
        filter="url(#signal-blur)"
        opacity={0.6}
        strokeWidth={6}
        // oxlint-disable-next-line shadcn/no-inline-styles -- motion draws the line from pathLength; it can't come from a class
        style={{ pathLength }}
      />
      <motion.path
        className={STROKES[index]}
        d={d}
        strokeLinecap="round"
        strokeWidth={2}
        // oxlint-disable-next-line shadcn/no-inline-styles -- motion draws the line from pathLength; it can't come from a class
        style={{ pathLength }}
      />
    </>
  );
};

const Output = ({
  index,
  label,
  progress,
}: {
  index: number;
  label: string;
  progress: MotionValue<number>;
}) => {
  // Each output lights up as its line arrives.
  const isReduced = useReducedMotion() === true;
  const [, end] = drawRange(index);
  const opacity = useTransform(
    progress,
    [end - 0.06, end],
    isReduced ? [1, 1] : [0.25, 1]
  );
  const scale = useTransform(
    progress,
    [end - 0.06, end],
    isReduced ? [1, 1] : [0.4, 1]
  );
  return (
    <motion.li
      className="absolute top-(--y) left-(--x) flex -translate-y-1/2 items-center gap-3"
      style={{
        "--dot": scale,
        "--lit": opacity,
        "--x": toX(END_X),
        "--y": toY(ENDS[index] ?? CENTER.y),
      }}
    >
      <span className="bg-sky shadow-sky/50 size-2.5 -translate-x-1/2 scale-(--dot) rounded-full shadow-lg" />
      <span className="text-fg text-sm font-medium whitespace-nowrap opacity-(--lit) lg:text-base">
        {label}
      </span>
    </motion.li>
  );
};

const Source = ({ label, y }: { label: string; y: number }) => (
  <p
    className="text-muted-foreground absolute top-(--y) left-0 -translate-y-full pb-6 text-sm"
    style={{ "--y": toY(y) }}
  >
    {label}
  </p>
);

// Scroll-drawn: as the section passes, the call's sound lines draw into
// Replay and out to what everyone gets afterwards.
export const SignalPaths = () => {
  const section = useRef<HTMLElement>(null);
  // Reduced motion: no pinned scroll, the drawing is shown complete.
  const isReduced = useReducedMotion() === true;
  const { scrollYProgress } = useScroll({
    offset: ["start start", "end end"],
    target: section,
  });
  const glow = useTransform(
    scrollYProgress,
    [0.28, 0.42],
    isReduced ? [0.8, 0.8] : [0, 1]
  );

  return (
    <section
      aria-labelledby="how-it-works-title"
      className={isReduced ? "relative" : "relative h-[260vh]"}
      id="how-it-works"
      ref={section}
    >
      <div
        className={
          isReduced
            ? "py-24"
            : "sticky top-0 flex h-svh flex-col justify-center overflow-hidden pt-16"
        }
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-8">
          <RevealGroup>
            <RevealItem>
              <h2
                className="font-display-tight text-title max-w-3xl font-bold text-balance"
                id="how-it-works-title"
              >
                One call in. Everything after, out.
              </h2>
            </RevealItem>
            <RevealItem>
              <p className="text-muted-foreground mt-5 max-w-xl text-lg text-pretty">
                Your computer hands Replay both sides of the call, your
                microphone and the meeting&apos;s sound, so nothing has to join
                it. When the call ends, the recording turns into notes your
                whole team can use.
              </p>
            </RevealItem>
          </RevealGroup>

          <div className="relative mx-auto mt-10 aspect-[1440/800] w-full max-w-[calc(46svh*1.8)] sm:mt-12">
            <svg
              aria-hidden
              className="fade-in-left absolute inset-0 h-full w-full overflow-visible"
              fill="none"
              viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            >
              <defs>
                <filter id="signal-blur">
                  <feGaussianBlur stdDeviation="6" />
                </filter>
              </defs>
              {OUTPUTS.map((label, i) => (
                <Signal index={i} key={label} progress={scrollYProgress} />
              ))}
            </svg>

            <div
              className="absolute top-(--y) left-(--x) -translate-x-1/2 -translate-y-1/2"
              style={{ "--x": toX(CENTER.x), "--y": toY(CENTER.y) }}
            >
              <motion.span
                aria-hidden
                className="bg-cobalt absolute inset-0 -z-10 rounded-3xl opacity-(--glow) blur-2xl"
                style={{ "--glow": glow }}
              />
              <LogoMark className="size-12 drop-shadow-xl sm:size-16 lg:size-20" />
            </div>

            <div className="hidden md:block">
              <Source label="Your microphone" y={STARTS[0] ?? 0} />
              <Source label="The meeting's sound" y={STARTS[3] ?? 0} />
            </div>
            <ul className="hidden md:block" aria-label="What you get">
              {OUTPUTS.map((label, i) => (
                <Output
                  index={i}
                  key={label}
                  label={label}
                  progress={scrollYProgress}
                />
              ))}
            </ul>
          </div>

          <ul className="text-fg mt-8 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2 md:hidden">
            {OUTPUTS.map((label) => (
              <li className="flex items-center gap-2.5" key={label}>
                <span className="bg-sky size-2 rounded-full" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};
