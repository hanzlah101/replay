import type { MeetingMoment } from "@server/modules/meetings/meetings.schemas";

import { Button } from "@/components/ui/button";
import { formatClock } from "@/modules/meetings/lib/format";

/** Plays the recording from a moment in it. */
export type SeekHandler = (seconds: number) => void;

/**
 * A moment in the recording as a small button that plays from there. Filled
 * while that part is playing. Nothing when the moment isn't known.
 */
export const MomentButton = ({
  at,
  onSeek,
  isActive = false,
}: {
  at: MeetingMoment;
  onSeek: SeekHandler;
  isActive?: boolean;
}) =>
  at === null ? null : (
    <Button
      variant={isActive ? "default" : "outline"}
      size="xs"
      title={`Play from ${formatClock(at)}`}
      aria-label={`Play from ${formatClock(at)}`}
      aria-current={isActive ? "true" : undefined}
      onClick={() => {
        onSeek(at);
      }}
    >
      <span className="tabular-nums">{formatClock(at)}</span>
    </Button>
  );
