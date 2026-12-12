import {
  GoBackward15SecIcon,
  GoForward15SecIcon,
  PauseIcon,
  PlayIcon,
  RefreshIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MeetingSummary } from "@server/modules/meetings/meetings.schemas";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { MeetingPlayerControls } from "@/modules/meetings/hooks/use-meeting-player";
import { formatClock } from "@/modules/meetings/lib/format";
import { chaptersOf } from "@/modules/meetings/lib/topics";

const SKIP_SECONDS = 15;
/** How far an arrow key moves the playhead. */
const STEP_SECONDS = 5;

/** Typing, or pressing something that Space already activates. */
const INTERACTIVE =
  "input, textarea, select, button, a, [contenteditable], [role=dialog]";

/**
 * The meeting's recording: play and skip, a waveform to scrub, the time and
 * the speed, over a bar of the summary's topics as chapters. Space plays and
 * pauses from anywhere on the page; the arrow keys move the playhead while
 * the waveform has focus.
 */
export const MeetingPlayer = ({
  player,
  topics,
  onReload,
  isReloading,
}: {
  player: MeetingPlayerControls;
  topics: MeetingSummary["topics"];
  /** Fetches a fresh link to the recording after this one failed. */
  onReload: () => void;
  isReloading: boolean;
}) => {
  const { state, toggle } = player;
  const chapters = chaptersOf(topics, state.duration);
  // Before the first play nothing is marked: the first chapter would read as progress.
  const hasStarted = state.isPlaying || state.seconds > 0;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isElsewhere =
        event.target instanceof Element &&
        event.target.closest(INTERACTIVE) !== null;
      if (event.code === "Space" && !isElsewhere) {
        event.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [toggle]);

  if (state.status === "failed") {
    return (
      <Card size="sm">
        <div className="flex items-center justify-between gap-4 px-4">
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-medium">
              The recording couldn&rsquo;t be played
            </p>
            <p className="text-muted-foreground text-sm">
              Its link may have expired. Load it again to keep listening.
            </p>
          </div>
          <Button variant="outline" loading={isReloading} onClick={onReload}>
            <HugeiconsIcon icon={RefreshIcon} data-icon="inline-start" />
            Load again
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card size="sm">
      <div className="flex items-center gap-3 px-4">
        <Button
          size="icon-lg"
          aria-label={state.isPlaying ? "Pause" : "Play"}
          onClick={toggle}
        >
          <HugeiconsIcon icon={state.isPlaying ? PauseIcon : PlayIcon} />
        </Button>
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Back ${SKIP_SECONDS} seconds`}
            onClick={() => {
              player.skip(-SKIP_SECONDS);
            }}
          >
            <HugeiconsIcon icon={GoBackward15SecIcon} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Forward ${SKIP_SECONDS} seconds`}
            onClick={() => {
              player.skip(SKIP_SECONDS);
            }}
          >
            <HugeiconsIcon icon={GoForward15SecIcon} />
          </Button>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="waveform relative">
            {/* The slider for the keyboard and screen readers; the pointer
                scrubs the waveform itself. */}
            <input
              type="range"
              aria-label="Position in the recording"
              aria-valuetext={`${formatClock(state.seconds)} of ${formatClock(state.duration)}`}
              min={0}
              max={Math.floor(state.duration)}
              step={STEP_SECONDS}
              value={state.seconds}
              onChange={(event) => {
                player.seek(event.target.valueAsNumber);
              }}
              className="peer sr-only"
            />
            <div
              ref={player.containerRef}
              className="peer-focus-visible:ring-ring/40 cursor-pointer rounded-md peer-focus-visible:ring-3"
            />
            <span
              ref={player.waveColorRef}
              className="text-muted-foreground/40 hidden"
            />
            <span
              ref={player.progressColorRef}
              className="text-primary hidden"
            />
          </div>
          {chapters.length > 1 ? (
            <div className="flex gap-0.5">
              {chapters.map((chapter) => {
                const isActive =
                  hasStarted &&
                  state.seconds >= chapter.start &&
                  state.seconds < chapter.start + chapter.seconds;
                return chapter.title === null ? (
                  <span
                    key={chapter.start}
                    style={{ "--chapter": chapter.seconds }}
                    className="bg-muted h-1.5 grow-(--chapter) basis-0 rounded-full"
                  />
                ) : (
                  <button
                    key={chapter.start}
                    type="button"
                    title={`${chapter.title} · ${formatClock(chapter.start)}`}
                    aria-label={`Play from ${chapter.title}, ${formatClock(chapter.start)}`}
                    data-active={isActive || undefined}
                    style={{ "--chapter": chapter.seconds }}
                    onClick={() => {
                      player.playFrom(chapter.start);
                    }}
                    className="bg-muted-foreground/25 hover:bg-muted-foreground/60 data-active:bg-primary focus-visible:ring-ring/40 h-1.5 grow-(--chapter) basis-0 cursor-pointer rounded-full transition-colors duration-150 outline-none focus-visible:ring-3"
                  />
                );
              })}
            </div>
          ) : null}
        </div>

        <p className="text-muted-foreground shrink-0 text-xs tabular-nums">
          <span className="text-foreground">{formatClock(state.seconds)}</span>
          {" / "}
          {formatClock(state.duration)}
        </p>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Playback speed: ${state.rate} times. Change`}
          onClick={() => {
            player.cycleRate();
          }}
        >
          <span className="w-8 tabular-nums">{state.rate}×</span>
        </Button>
      </div>
    </Card>
  );
};
