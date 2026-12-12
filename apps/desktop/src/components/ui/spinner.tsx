import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

// Twelve bars, brightest at the leading edge. The whole glyph turns in one step
// per bar (`steps(12)` in index.css), so each bar lands where the next one was.
const BARS_COUNT = 12;
const bars = Array.from({ length: BARS_COUNT }, (_, index) => index);

const Spinner = ({ className, ...props }: ComponentProps<"svg">) => (
  <svg
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an <svg> cannot be an <output>.
    role="status"
    aria-label="Loading"
    // Attributes, not a size class, so parents such as Button can size it.
    width={16}
    height={16}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    className={cn("animate-spinner", className)}
    {...props}
  >
    {bars.map((index) => (
      <line
        key={index}
        x1="12"
        y1="2"
        x2="12"
        y2="6.5"
        opacity={0.12 + (0.88 * index) / (BARS_COUNT - 1)}
        transform={`rotate(${(index * 360) / BARS_COUNT} 12 12)`}
      />
    ))}
  </svg>
);

export { Spinner };
