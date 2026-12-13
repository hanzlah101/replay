import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import { useRef } from "react";
import type { ReactNode } from "react";

import {
  ArrowRightIcon,
  CheckIcon,
  PlayIcon,
} from "@/modules/landing/components/icons";
import { InstallCommand } from "@/modules/landing/components/install-command";
import { MeetingDemo } from "@/modules/landing/components/meeting-demo";
import { ThemedArt } from "@/modules/landing/components/themed-art";
import { speechPeaks } from "@/modules/landing/lib/demo-meeting";

// Each bar of the headline's level meter breathes on its own beat (seconds).
const BEATS = [0.9, 1.25, 0.8, 1.1, 0.95, 1.35, 0.85] as const;
const RECAP = speechPeaks(18, 23);

// The page's load sequence, in CSS so it plays on the server-rendered page
// before JavaScript arrives: each block rises out of a blur in turn.
const Rise = ({
  as: Tag = "div",
  children,
  className = "",
  delay,
}: {
  as?: "div" | "span";
  children: ReactNode;
  className?: string;
  delay: number;
}) => (
  <Tag
    className={`animate-rise ${className}`}
    style={{ "--delay": `${delay}ms` }}
  >
    {children}
  </Tag>
);

// A recording pill set in the headline: a live dot and a level meter, sized
// in ems so it scales with the type.
const LivePill = () => (
  <span
    aria-hidden
    className="surface live-pill relative inline-flex items-center rounded-full"
  >
    <span className="live-pill-dot relative flex">
      <span className="bg-live/60 absolute inset-0 animate-ping rounded-full motion-reduce:hidden" />
      <span className="bg-live relative size-full rounded-full" />
    </span>
    <span className="live-pill-meter flex items-center">
      {BEATS.map((beat, i) => (
        <span
          className="animate-level bg-sky h-full rounded-full"
          key={beat}
          style={{
            "--beat": `${beat}s`,
            "--delay": `${-i * 170}ms`,
            "--low": i % 3 === 0 ? 0.5 : 0.3,
          }}
        />
      ))}
    </span>
  </span>
);

const Word = ({
  children,
  className = "",
  delay,
}: {
  children: string;
  className?: string;
  delay: number;
}) => (
  <Rise
    as="span"
    // The padding keeps descenders and the last glyph inside a gradient word's painted box.
    className={`ink-room inline-block ${className}`}
    delay={delay}
  >
    {children}
  </Rise>
);

const Announcement = () => (
  <a
    className="surface group text-muted-foreground hover:text-fg inline-flex items-center gap-2.5 rounded-full py-1 pr-3.5 pl-1 text-sm transition-colors duration-200"
    href="#features"
  >
    <span className="from-primary-highlight to-primary-shade shadow-skeuo-solid text-primary-foreground rounded-full bg-linear-to-b px-2 py-0.5 text-xs font-medium">
      New
    </span>
    A narrated recap of every meeting
    <ArrowRightIcon className="size-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
  </a>
);

// Small notes floating off the app window: what a meeting turns into.
const FloatCard = ({
  children,
  className,
  delay,
  drift,
}: {
  children: ReactNode;
  className: string;
  delay: number;
  drift: MotionValue<string>;
}) => (
  <motion.div
    aria-hidden
    className={`absolute translate-y-(--drift) ${className}`}
    style={{ "--drift": drift }}
  >
    <Rise
      className="bg-card ring-line shadow-float w-64 rounded-2xl p-4 ring-1"
      delay={delay}
    >
      {children}
    </Rise>
  </motion.div>
);

const CardLabel = ({ children }: { children: ReactNode }) => (
  <p className="text-faint flex items-center justify-between font-mono text-xs tracking-wide uppercase">
    {children}
  </p>
);

const FloatingCards = ({
  far,
  near,
}: {
  far: MotionValue<string>;
  near: MotionValue<string>;
}) => (
  <div className="pointer-events-none absolute inset-0 hidden xl:block">
    <FloatCard className="-top-16 -left-16 -rotate-3" delay={1100} drift={far}>
      <CardLabel>
        Decision <span className="tabular-nums">14:27</span>
      </CardLabel>
      <p className="text-fg mt-2 text-sm leading-snug font-medium">
        Wallet buttons go above the card form
      </p>
    </FloatCard>
    <FloatCard
      className="top-[58%] -right-16 rotate-2"
      delay={1250}
      drift={near}
    >
      <CardLabel>
        Action item <span className="tabular-nums">13:02</span>
      </CardLabel>
      <p className="text-fg mt-2 flex gap-2 text-sm leading-snug font-medium">
        <CheckIcon className="text-sky mt-px size-4 shrink-0" />
        Ship the wallet buttons behind a flag
      </p>
      <p className="text-muted-foreground mt-1 pl-6 text-xs">
        Marco, by Friday
      </p>
    </FloatCard>
    <FloatCard
      className="-bottom-12 -left-10 rotate-1"
      delay={1400}
      drift={near}
    >
      <CardLabel>Spoken recap</CardLabel>
      <div className="mt-2.5 flex items-center gap-3">
        <span className="from-primary-highlight to-primary-shade shadow-skeuo-solid text-primary-foreground grid size-8 shrink-0 place-items-center rounded-full bg-linear-to-b">
          <PlayIcon className="size-3.5" />
        </span>
        <span className="text-sky flex h-6 flex-1 items-center justify-between">
          {RECAP.map((peak, i) => (
            <span
              className="h-(--peak) w-0.5 rounded-full bg-current"
              // Peaks never reorder, so the index is a stable key.
              key={i}
              style={{ "--peak": `${peak * 100}%` }}
            />
          ))}
        </span>
        <span className="text-muted-foreground font-mono text-xs tabular-nums">
          01:04
        </span>
      </div>
    </FloatCard>
  </div>
);

// The app window leans back on load and settles flat as the page scrolls
// toward it, with notes floating past at their own depths.
const Stage = () => {
  const stage = useRef<HTMLDivElement>(null);
  const isReduced = useReducedMotion() === true;
  const { scrollYProgress } = useScroll({
    offset: ["start end", "start 0.15"],
    target: stage,
  });
  const still = (from: string, to: string) =>
    isReduced ? [to, to] : [from, to];
  const tilt = useTransform(scrollYProgress, [0, 1], still("18deg", "0deg"));
  const scale = useTransform(scrollYProgress, [0, 1], still("0.9", "1"));
  const near = useTransform(scrollYProgress, [0, 1], still("90px", "-20px"));
  const far = useTransform(scrollYProgress, [0, 1], still("40px", "-50px"));
  const glow = useTransform(scrollYProgress, [0, 1], [0.35, 1]);

  return (
    <div
      className="relative mx-auto mt-16 max-w-6xl px-4 pb-24 sm:mt-20 sm:px-8 sm:pb-32"
      ref={stage}
    >
      <motion.div
        aria-hidden
        className="bg-cobalt/25 dark:bg-cobalt/35 absolute inset-x-[12%] top-[8%] bottom-[22%] -z-10 rounded-full opacity-(--glow) blur-3xl"
        style={{ "--glow": glow }}
      />
      {/* The cards are placed against the window, not the page. */}
      <div className="relative">
        {/* Perspective sits on the tilting window's own parent. */}
        <Rise className="perspective-[2200px]" delay={650}>
          <motion.div
            className="origin-[50%_0%] scale-(--scale) rotate-x-(--tilt) transform-3d"
            style={{ "--scale": scale, "--tilt": tilt }}
          >
            <MeetingDemo />
          </motion.div>
        </Rise>
        <FloatingCards far={far} near={near} />
      </div>
    </div>
  );
};

export const Hero = () => {
  const isReduced = useReducedMotion() === true;
  const { scrollY } = useScroll();
  // The ribbons drift up slower than the page, so they sit deeper.
  const drift = useTransform(scrollY, (y) =>
    isReduced ? "0px" : `${Math.min(y, 1200) * -0.18}px`
  );

  return (
    // `bg-ink` gives the isolated section a backdrop for the artwork to blend into.
    <section className="bg-ink relative isolate overflow-hidden" id="top">
      <div
        aria-hidden
        className="dot-grid absolute inset-x-0 top-0 -z-10 h-[52rem]"
      />
      <ThemedArt
        className="absolute inset-x-0 top-136 -z-10 mx-auto w-full max-w-[1800px] translate-y-(--drift) sm:top-80 lg:top-64"
        name="hero"
        style={{ "--drift": drift }}
      />
      <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pt-14 text-center sm:px-8 sm:pt-20">
        <Rise delay={0}>
          <Announcement />
        </Rise>
        <h1 className="font-display-tight text-hero text-fg mt-8 font-bold">
          <span className="block">
            <Word delay={80}>Every</Word> <Word delay={150}>meeting,</Word>
          </span>
          <span className="block">
            <Rise as="span" className="inline-block align-middle" delay={240}>
              <LivePill />
            </Rise>{" "}
            <Word className="text-accent-gradient" delay={300}>
              to
            </Word>{" "}
            <Word className="text-accent-gradient" delay={360}>
              go.
            </Word>
          </span>
        </h1>
        <Rise className="mt-8 max-w-[36rem]" delay={460}>
          <p className="text-muted-foreground text-lg leading-relaxed text-pretty sm:text-xl">
            Replay records the call from your own computer, so no bot joins.
            Everyone you invited gets the recording, the notes, the decisions
            and who owes what, even if they missed it.
          </p>
        </Rise>
        <Rise className="mt-10 flex w-full justify-center" delay={560}>
          <InstallCommand id="install" />
        </Rise>
      </div>
      <Stage />
    </section>
  );
};
