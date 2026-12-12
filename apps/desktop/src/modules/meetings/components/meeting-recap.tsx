import { PauseIcon, PlayIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MeetingWaveform } from "@server/modules/meetings/meetings.schemas";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useMeetingPlayer } from "@/modules/meetings/hooks/use-meeting-player";
import { formatClock } from "@/modules/meetings/lib/format";

/**
 * The summary read aloud, at the end of the notes, with its own waveform to
 * play and scrub. Playing it pauses the recording, and the other way round.
 */
export const MeetingRecap = ({
  src,
  waveform,
}: {
  src: string;
  waveform: MeetingWaveform;
}) => {
  const player = useMeetingPlayer({ src, waveform }, { height: 36 });
  const { state } = player;

  // `pt-2` puts it as far from the topics as the summary's own sections.
  return (
    <section className="flex flex-col gap-3 pt-2">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold tracking-tight">Recap</h2>
        <p className="text-muted-foreground text-sm">
          {state.status === "failed"
            ? "The recap couldn’t be played. Its link may have expired: open the meeting again to listen."
            : `The meeting in ${Math.round(waveform.durationSeconds)} seconds, read aloud.`}
        </p>
      </div>
      <Card size="sm" className="max-w-[70ch]">
        <div className="flex items-center gap-3 px-3">
          <Button
            size="icon-lg"
            aria-label={state.isPlaying ? "Pause the recap" : "Play the recap"}
            disabled={state.status === "failed"}
            onClick={() => {
              player.toggle();
            }}
          >
            <HugeiconsIcon icon={state.isPlaying ? PauseIcon : PlayIcon} />
          </Button>
          <div className="waveform relative min-w-0 flex-1">
            <input
              type="range"
              aria-label="Position in the recap"
              aria-valuetext={`${formatClock(state.seconds)} of ${formatClock(state.duration)}`}
              min={0}
              max={Math.floor(state.duration)}
              step={1}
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
          <p className="text-muted-foreground w-20 shrink-0 text-right text-xs tabular-nums">
            <span className="text-foreground">
              {formatClock(state.seconds)}
            </span>
            {" / "}
            {formatClock(state.duration)}
          </p>
        </div>
      </Card>
    </section>
  );
};
