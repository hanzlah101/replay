import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PlayIcon } from "@/modules/landing/components/icons";
import { RevealGroup, RevealItem } from "@/modules/landing/components/reveal";
import { formatTime, speechPeaks } from "@/modules/landing/lib/demo-meeting";
import {
  EASE_OUT,
  reveal,
  stagger,
  VIEWPORT,
} from "@/modules/landing/lib/motion";

// A floor keeps quiet syllables reading as bars, not dots, across a wide tile.
const audible = (peaks: number[]) => peaks.map((peak) => Math.max(0.28, peak));
const ME = audible(speechPeaks(56, 3));
const THEM = audible(speechPeaks(56, 11));
const RECAP = speechPeaks(32, 19);
const SEARCH = "pricing";
const SWAP = { duration: 0.25, ease: EASE_OUT } as const;

// Each tile's drawing plays once, when the tile first comes into view.
const useSeen = (ref: RefObject<Element | null>) =>
  useInView(ref, { amount: 0.6, once: true });

// Steps a counter every `ms` while `isOn`, up to `max` (no limit when unset).
// Under reduced motion a bounded counter jumps to its end and an open one
// stays still.
const useTicker = (isOn: boolean, ms: number, max = Infinity) => {
  const isReduced = useReducedMotion() === true;
  const [count, setCount] = useState(0);
  useEffect(() => {
    const timer =
      isOn && !isReduced
        ? setInterval(() => {
            setCount((current) => Math.min(max, current + 1));
          }, ms)
        : undefined;
    return () => {
      clearInterval(timer);
    };
  }, [isOn, isReduced, ms, max]);
  if (isReduced && isOn) {
    return max === Infinity ? 0 : max;
  }
  return count;
};

// A level meter. `isLive` makes each bar breathe on its own beat.
const MiniBars = ({
  className,
  isLive = false,
  peaks,
}: {
  className: string;
  isLive?: boolean;
  peaks: number[];
}) => (
  <span
    aria-hidden
    className={`flex h-8 flex-1 items-center justify-between ${className}`}
  >
    {peaks.map((peak, i) => (
      <span
        className={`h-(--peak) w-1 shrink-0 rounded-full bg-current ${isLive ? "animate-level" : ""}`}
        // Peaks never reorder, so the index is a stable key.
        key={i}
        style={{
          "--beat": `${0.8 + (i % 5) * 0.12}s`,
          "--delay": `${-i * 90}ms`,
          "--low": 0.6,
          "--peak": `${peak * 100}%`,
        }}
      />
    ))}
  </span>
);

const Tile = ({
  children,
  className,
  text,
  title,
}: {
  children: ReactNode;
  className: string;
  text: string;
  title: string;
}) => (
  // The cell stays put (its color hides the grid lines) and its contents rise.
  <li className={`bg-panel p-6 sm:p-8 ${className}`}>
    <motion.div className="flex flex-col gap-8" variants={reveal}>
      {/* A fixed-height drawing, so every title in a row lines up. */}
      <div aria-hidden className="flex h-28 items-center">
        {children}
      </div>
      <div>
        <h3 className="font-display-tight text-fg text-2xl font-semibold">
          {title}
        </h3>
        <p className="text-muted-foreground mt-2 max-w-md text-pretty">
          {text}
        </p>
      </div>
    </motion.div>
  </li>
);

const Chip = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => (
  <span
    className={`text-fg ring-line bg-fg/5 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm ring-1 ring-inset ${className}`}
  >
    {children}
  </span>
);

const LiveDot = () => (
  <span className="relative flex size-2.5">
    <span className="bg-live/70 absolute inset-0 animate-ping rounded-full motion-reduce:hidden" />
    <span className="bg-live relative size-2.5 rounded-full" />
  </span>
);

// Recording: the clock runs and both tracks move while the tile is in view.
const Recording = () => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref);
  const seconds = useTicker(isInView, 1000);
  return (
    <div className="flex w-full flex-col gap-3" ref={ref}>
      <span className="text-fg flex items-center gap-2 text-sm">
        <LiveDot />
        Recording{" "}
        <span className="tabular-nums">{formatTime(724 + seconds)}</span>
      </span>
      <span className="flex items-center gap-4">
        <span className="text-muted-foreground w-12 text-sm">Me</span>
        <MiniBars className="text-sky" isLive={isInView} peaks={ME} />
      </span>
      <span className="flex items-center gap-4">
        <span className="text-muted-foreground w-12 text-sm">Them</span>
        <MiniBars className="text-cobalt-hi" isLive={isInView} peaks={THEM} />
      </span>
    </div>
  );
};

// Scheduled: the meeting's chip turns from waiting into recording.
const StartsOnTime = () => {
  const ref = useRef<HTMLDivElement>(null);
  const hasStarted = useTicker(useSeen(ref), 1800, 1) === 1;
  return (
    <div className="flex flex-col items-start gap-2" ref={ref}>
      <span className="text-muted-foreground text-sm">
        Design review, 10:00
      </span>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ filter: "blur(0px)", opacity: 1, scale: 1 }}
          exit={{ filter: "blur(2px)", opacity: 0, scale: 0.95 }}
          initial={{ filter: "blur(2px)", opacity: 0, scale: 0.95 }}
          key={hasStarted ? "live" : "waiting"}
          transition={SWAP}
        >
          {hasStarted ? (
            <Chip>
              <LiveDot />
              Recording started by itself
            </Chip>
          ) : (
            <Chip>Starts by itself at 10:00</Chip>
          )}
        </motion.span>
      </AnimatePresence>
    </div>
  );
};

const AVATARS = ["A", "M", "P", "S"] as const;

// Members: Daniel joins the row after the call.
const Members = () => {
  const ref = useRef<HTMLDivElement>(null);
  const hasJoined = useTicker(useSeen(ref), 1400, 1) === 1;
  const avatar =
    "avatar ring-panel grid size-9 place-items-center rounded-full text-sm font-semibold ring-2";
  return (
    <div className="flex flex-wrap items-center gap-3" ref={ref}>
      <span className="flex -space-x-2">
        {AVATARS.map((initial, i) => (
          <span
            className={avatar}
            key={initial}
            style={{ "--tint": `${80 - i * 13}%` }}
          >
            {initial}
          </span>
        ))}
        <AnimatePresence>
          {hasJoined ? (
            <motion.span
              animate={{ opacity: 1, scale: 1, x: 0 }}
              className={avatar}
              initial={{ opacity: 0, scale: 0.9, x: -10 }}
              style={{ "--tint": "28%" }}
              transition={{ bounce: 0.25, duration: 0.5, type: "spring" }}
            >
              D
            </motion.span>
          ) : null}
        </AnimatePresence>
      </span>
      <motion.span
        animate={hasJoined ? { opacity: 1, x: 0 } : { opacity: 0, x: -6 }}
        initial={false}
        transition={{ ...SWAP, delay: 0.15 }}
      >
        <Chip>Daniel added after the call</Chip>
      </motion.span>
    </div>
  );
};

const RECAP_SECONDS = 64;

// Recap: the narration plays through its waveform once.
const Recap = () => {
  const ref = useRef<HTMLDivElement>(null);
  const isSeen = useSeen(ref);
  const isReduced = useReducedMotion() === true;
  return (
    <div
      className="ring-line bg-fg/4 flex w-full max-w-sm items-center gap-4 rounded-2xl p-3 ring-1 ring-inset"
      ref={ref}
    >
      <span className={buttonVariants({ size: "icon-xl" })}>
        <PlayIcon />
      </span>
      <span className="relative flex flex-1">
        <MiniBars className="text-fg/15" peaks={RECAP} />
        <motion.span
          animate={
            isSeen
              ? { clipPath: "inset(0 0% 0 0)" }
              : { clipPath: "inset(0 100% 0 0)" }
          }
          className="absolute inset-0 flex"
          initial={false}
          transition={{ duration: isReduced ? 0 : 6, ease: "linear" }}
        >
          <MiniBars className="text-sky" peaks={RECAP} />
        </motion.span>
      </span>
      <span className="text-muted-foreground font-mono text-sm tabular-nums">
        {formatTime(RECAP_SECONDS)}
      </span>
    </div>
  );
};

const NOTES = [
  {
    at: "14:27",
    kind: "Decision",
    text: "Wallet buttons go above the card form",
  },
  {
    at: "13:02",
    kind: "Action item",
    text: "Ship the wallet buttons behind a flag",
  },
] as const;

// Notes: each line arrives with the moment it came from.
const Notes = () => (
  <motion.ul
    className="flex w-full flex-col gap-3"
    initial="hidden"
    variants={stagger(0.15, 0.2)}
    viewport={VIEWPORT}
    whileInView="shown"
  >
    {NOTES.map(({ at, kind, text }) => (
      <motion.li
        className="flex items-start gap-3"
        key={kind}
        variants={reveal}
      >
        <span className={buttonVariants({ size: "xs", variant: "outline" })}>
          <span className="tabular-nums">{at}</span>
        </span>
        <span className="min-w-0">
          <span className="text-faint block font-mono text-xs tracking-wide uppercase">
            {kind}
          </span>
          <span className="text-fg block truncate">{text}</span>
        </span>
      </motion.li>
    ))}
  </motion.ul>
);

// Search: the query types itself, then the match appears.
const Search = () => {
  const ref = useRef<HTMLDivElement>(null);
  const typed = useTicker(useSeen(ref), 110, SEARCH.length);
  const isDone = typed === SEARCH.length;
  return (
    <div className="flex w-full max-w-sm flex-col gap-2" ref={ref}>
      <div className="text-fg ring-line bg-fg/4 rounded-xl px-4 py-3 ring-1 ring-inset">
        <span className="text-muted-foreground">Search</span>{" "}
        <span>{SEARCH.slice(0, typed)}</span>
        <span className="bg-sky ml-px inline-block h-4 w-px translate-y-0.5 animate-pulse motion-reduce:animate-none" />
      </div>
      <motion.div
        animate={isDone ? { opacity: 1, y: 0 } : { opacity: 0, y: -4 }}
        className="flex items-center justify-between px-4 text-sm"
        initial={false}
        transition={{ ...SWAP, delay: 0.1 }}
      >
        <span className="text-fg">
          <mark className="text-sky bg-transparent">Pricing</mark> page review
        </span>
        <span className="text-muted-foreground">Tue</span>
      </motion.div>
    </div>
  );
};

export const Features = () => (
  <section
    aria-labelledby="features-title"
    className="mx-auto max-w-6xl px-4 py-24 sm:px-8 sm:py-32"
    id="features"
  >
    <RevealGroup>
      <RevealItem>
        <h2
          className="font-display-tight text-title max-w-2xl font-bold text-balance"
          id="features-title"
        >
          Built for the meeting after the meeting.
        </h2>
      </RevealItem>
      <RevealItem>
        <p className="text-muted-foreground mt-5 max-w-xl text-lg text-pretty">
          Standups, planning, client calls. Replay keeps what was said and
          decided, and puts it in front of the people who need it.
        </p>
      </RevealItem>
    </RevealGroup>

    <motion.ul
      className="bg-line ring-line shadow-lift mt-14 grid grid-cols-1 gap-px overflow-hidden rounded-3xl ring-1 md:grid-cols-6"
      data-reveal
      initial="hidden"
      variants={stagger(0.07)}
      viewport={VIEWPORT}
      whileInView="shown"
    >
      <Tile
        className="md:col-span-4"
        text="Replay records your microphone and the meeting's sound straight from your computer. It works with any call app, and nobody gets a “Notetaker has joined” message."
        title="Nothing joins the call"
      >
        <Recording />
      </Tile>

      <Tile
        className="md:col-span-2"
        text="Schedule a meeting and Replay starts recording at its time, while the app is open."
        title="Starts on time"
      >
        <StartsOnTime />
      </Tile>

      <Tile
        className="md:col-span-3"
        text="Pick who's in the meeting from your organization. They get the recording and the notes, even if they missed the call, and you can add people afterwards."
        title="Shared with the people in it"
      >
        <Members />
      </Tile>

      <Tile
        className="md:col-span-3"
        text="A short narrated summary of every meeting, for the walk to the next one."
        title="A recap you can listen to"
      >
        <Recap />
      </Tile>

      <Tile
        className="md:col-span-3"
        text="Notes come with topics, decisions, action items and open questions. Every one links to the moment it was said."
        title="Notes that cite the moment"
      >
        <Notes />
      </Tile>

      <Tile
        className="md:col-span-3"
        text="Search every meeting you're in by title. Past meetings are grouped by day, upcoming ones wait at the top."
        title="Find it again"
      >
        <Search />
      </Tile>
    </motion.ul>
  </section>
);
