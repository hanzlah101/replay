import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { PauseIcon, PlayIcon } from "@/modules/landing/components/icons";
import {
  activeTopicIndex,
  DEMO_MEETING,
  formatTime,
  speechPeaks,
} from "@/modules/landing/lib/demo-meeting";
import type { Moment } from "@/modules/landing/lib/demo-meeting";

const { duration, members, topics } = DEMO_MEETING;
const PEAKS = speechPeaks(110);
// The 24-minute sample plays in about 40 seconds.
const SPEED = 36;
// Once the window has settled into view, the sample starts playing by itself.
const AUTOPLAY_MS = 1200;

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "decisions", label: "Decisions" },
  { id: "actions", label: "Action items" },
  { id: "questions", label: "Open questions" },
] as const;
type TabId = (typeof TABS)[number]["id"];

// Plays the sample: time advances on animation frames while playing, and
// stops at the end. It starts by itself once `isVisible`, unless the visitor
// got there first or prefers reduced motion.
const usePlayback = (isVisible: boolean) => {
  const [time, setTime] = useState(0);
  const [wantsToPlay, setWantsToPlay] = useState(false);
  const hasInteracted = useRef(false);
  const isReduced = useReducedMotion() === true;
  // Reaching the end stops playback without another state change.
  const isPlaying = wantsToPlay && time < duration;

  useEffect(() => {
    let frame = 0;
    if (isPlaying) {
      let last = performance.now();
      const tick = (now: number) => {
        const step = ((now - last) / 1000) * SPEED;
        last = now;
        setTime((current) => Math.min(duration, current + step));
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [isPlaying]);

  useEffect(() => {
    const timer =
      isVisible && !isReduced
        ? setTimeout(() => {
            if (!hasInteracted.current) {
              setWantsToPlay(true);
            }
          }, AUTOPLAY_MS)
        : undefined;
    return () => {
      clearTimeout(timer);
    };
  }, [isVisible, isReduced]);

  const seek = (next: number) => {
    hasInteracted.current = true;
    setTime(next);
  };

  const toggle = () => {
    hasInteracted.current = true;
    if (isPlaying) {
      setWantsToPlay(false);
      return;
    }
    if (time >= duration) {
      setTime(0);
    }
    setWantsToPlay(true);
  };

  return { isPlaying, seek, time, toggle };
};

const Bars = ({ className }: { className: string }) => (
  <div className={`absolute inset-0 flex items-center gap-0.5 ${className}`}>
    {PEAKS.map((peak, i) => (
      <span
        className="h-(--peak) min-w-0 flex-1 rounded-full bg-current"
        // Peaks never reorder, so the index is a stable key.
        key={i}
        style={{ "--peak": `${peak * 100}%` }}
      />
    ))}
  </div>
);

const Waveform = ({
  onSeek,
  time,
}: {
  onSeek: (time: number) => void;
  time: number;
}) => {
  const progress = (time / duration) * 100;
  return (
    <div
      className="relative h-14 flex-1"
      style={{
        "--played": `${progress}%`,
        "--unplayed": `${100 - progress}%`,
      }}
    >
      <Bars className="text-fg/12" />
      {/* The played part: the same bars in the accent, clipped at the head. */}
      <div aria-hidden className="text-sky clip-unplayed absolute inset-0">
        <Bars className="" />
      </div>
      <span
        aria-hidden
        className="bg-fg absolute inset-y-0 left-(--played) w-px"
      />
      {/* A native slider over the bars: click, drag and arrow keys seek. */}
      <input
        aria-label="Seek"
        aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}`}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        max={duration}
        min={0}
        onChange={(event) => {
          onSeek(Number(event.target.value));
        }}
        step={1}
        type="range"
        value={Math.round(time)}
      />
    </div>
  );
};

const MomentButton = ({
  at,
  onSeek,
}: {
  at: number;
  onSeek: (time: number) => void;
}) => (
  <Button
    aria-label={`Play from ${formatTime(at)}`}
    onClick={() => {
      onSeek(at);
    }}
    size="xs"
    variant="outline"
  >
    <span className="tabular-nums">{formatTime(at)}</span>
  </Button>
);

const MomentList = ({
  items,
  onSeek,
}: {
  items: Moment[];
  onSeek: (time: number) => void;
}) => (
  <ul className="divide-line flex flex-col divide-y">
    {items.map((item) => (
      <li className="flex items-start gap-3 py-3 first:pt-0" key={item.text}>
        <MomentButton at={item.at} onSeek={onSeek} />
        <div className="min-w-0">
          <p className="text-fg text-base leading-snug">{item.text}</p>
          {item.owner === undefined ? null : (
            <p className="text-muted-foreground mt-1 text-sm">
              {item.owner}
              {item.due === undefined ? "" : `, by ${item.due}`}
            </p>
          )}
        </div>
      </li>
    ))}
  </ul>
);

const Summary = ({ onSeek }: { onSeek: (time: number) => void }) => {
  const [tab, setTab] = useState<TabId>("actions");
  // The first panel is on the page from the start; later ones fade in.
  const [hasSwitched, setHasSwitched] = useState(false);
  const panels: Record<TabId, ReactNode> = {
    actions: <MomentList items={DEMO_MEETING.actionItems} onSeek={onSeek} />,
    decisions: <MomentList items={DEMO_MEETING.decisions} onSeek={onSeek} />,
    overview: (
      <p className="text-fg/90 max-w-prose text-base leading-relaxed">
        {DEMO_MEETING.overview}
      </p>
    ),
    questions: (
      <MomentList items={DEMO_MEETING.openQuestions} onSeek={onSeek} />
    ),
  };

  return (
    <div className="min-w-0">
      <div
        aria-label="Meeting notes"
        className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1"
        role="tablist"
      >
        {TABS.map(({ id, label }) => (
          <button
            aria-controls={`demo-panel-${id}`}
            aria-selected={tab === id}
            className="text-muted-foreground hover:text-fg aria-selected:text-fg relative shrink-0 rounded-lg px-3 py-1.5 text-sm whitespace-nowrap transition-colors"
            id={`demo-tab-${id}`}
            key={id}
            onClick={() => {
              setTab(id);
              setHasSwitched(true);
            }}
            role="tab"
            type="button"
          >
            {tab === id ? (
              <motion.span
                className="ring-line bg-fg/6 absolute inset-0 -z-10 rounded-lg ring-1 ring-inset"
                layoutId="demo-tab"
                transition={{ bounce: 0.15, duration: 0.35, type: "spring" }}
              />
            ) : null}
            {label}
          </button>
        ))}
      </div>
      <div
        aria-labelledby={`demo-tab-${tab}`}
        className="mt-5 min-h-48"
        id={`demo-panel-${tab}`}
        role="tabpanel"
      >
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          initial={hasSwitched ? { opacity: 0, y: 6 } : false}
          key={tab}
          transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
        >
          {panels[tab]}
        </motion.div>
      </div>
    </div>
  );
};

const Avatars = () => (
  <div className="flex -space-x-2" title={members.join(", ")}>
    {members.map((name, i) => (
      <span
        className="avatar ring-card grid size-7 place-items-center rounded-full text-xs font-semibold ring-2"
        key={name}
        style={{ "--tint": `${70 - i * 12}%` }}
      >
        {name[0]}
      </span>
    ))}
  </div>
);

// A working miniature of a meeting page in Replay: play the recording, jump
// to a topic, or click any note's time to hear that moment.
export const MeetingDemo = () => {
  const figure = useRef<HTMLElement>(null);
  const isVisible = useInView(figure, { amount: 0.5, once: true });
  const { isPlaying, seek, time, toggle } = usePlayback(isVisible);
  const active = activeTopicIndex(topics, time);

  return (
    <figure
      aria-label="Sample meeting in Replay"
      className="surface overflow-hidden rounded-3xl"
      ref={figure}
    >
      <div className="border-line flex items-center gap-4 border-b px-4 py-3 sm:px-5">
        <div aria-hidden className="flex gap-2">
          <span className="bg-traffic-close size-3 rounded-full" />
          <span className="bg-traffic-minimize size-3 rounded-full" />
          <span className="bg-traffic-zoom size-3 rounded-full" />
        </div>
        <p className="text-fg min-w-0 flex-1 truncate text-sm font-medium">
          {DEMO_MEETING.title}
        </p>
        <span className="text-muted-foreground hidden text-sm sm:inline">
          {members.length} members
        </span>
        <Avatars />
      </div>

      <div className="border-line flex items-center gap-4 border-b px-4 py-5 sm:px-6">
        <Button
          aria-label={isPlaying ? "Pause" : "Play"}
          onClick={toggle}
          size="icon-xl"
        >
          {isPlaying ? <PauseIcon /> : <PlayIcon />}
        </Button>
        <Waveform onSeek={seek} time={time} />
        <p className="text-muted-foreground hidden w-28 shrink-0 text-right font-mono text-sm tabular-nums sm:block">
          <span className="text-fg">{formatTime(time)}</span> /{" "}
          {formatTime(duration)}
        </p>
      </div>

      <div className="grid gap-8 p-4 sm:p-6 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-10">
        <nav aria-label="Topics">
          <ol className="flex flex-col gap-1">
            {topics.map((topic, i) => (
              <li key={topic.title}>
                <button
                  aria-current={i === active ? "true" : undefined}
                  className="group hover:bg-fg/5 relative isolate flex w-full items-baseline gap-3 rounded-lg px-3 py-2 text-left transition-colors"
                  onClick={() => {
                    seek(topic.start);
                  }}
                  type="button"
                >
                  {/* The highlight slides to the next topic as playback reaches it. */}
                  {i === active ? (
                    <motion.span
                      className="bg-cobalt/12 absolute inset-0 -z-10 rounded-lg"
                      layoutId="demo-topic"
                      transition={{ duration: 0.4, ease: [0.77, 0, 0.175, 1] }}
                    />
                  ) : null}
                  <span className="text-faint group-aria-[current]:text-sky font-mono text-xs tabular-nums">
                    {formatTime(topic.start)}
                  </span>
                  <span className="text-muted-foreground group-hover:text-fg group-aria-[current]:text-fg text-sm transition-colors">
                    {topic.title}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <Summary onSeek={seek} />
      </div>
    </figure>
  );
};
