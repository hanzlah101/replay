import { cn } from "@/lib/utils";

const BAR_WIDTH = 2;
const BAR_GAP = 2;
const HEIGHT = 20;
/** Silence still draws a dot, so the outline never has holes. */
const BAR_MIN_HEIGHT = 2;

/**
 * A recording's loudness as a row of bars, in the current text color: the
 * shape of the meeting at a glance. `peaks` run from 0 to 1.
 */
export const WaveformOutline = ({
  peaks,
  className,
}: {
  peaks: number[];
  className?: string;
}) => (
  <svg
    viewBox={`0 0 ${peaks.length * (BAR_WIDTH + BAR_GAP) - BAR_GAP} ${HEIGHT}`}
    fill="currentColor"
    aria-hidden="true"
    className={cn("h-5 shrink-0", className)}
  >
    {peaks.map((peak, index) => {
      const height = Math.max(BAR_MIN_HEIGHT, peak * HEIGHT);
      return (
        <rect
          // oxlint-disable-next-line react/no-array-index-key -- bars have no identity but their place
          key={index}
          x={index * (BAR_WIDTH + BAR_GAP)}
          y={(HEIGHT - height) / 2}
          width={BAR_WIDTH}
          height={height}
          rx={BAR_WIDTH / 2}
        />
      );
    })}
  </svg>
);
