import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";

import { cn } from "@/lib/utils";

/**
 * A checkbox: an input-like well when off, the primary gradient when on.
 *
 * Motion is state feedback, used tens of times a day, so it stays short:
 * the fill fades in on a `before:` layer (gradients can't transition), the
 * tick draws in with a strong ease-out, and unchecking only fades the tick,
 * since drawing it backwards reads as noise. A press dips to 92%.
 * `after:` widens the hit area.
 */
const Checkbox = ({ className, ...props }: CheckboxPrimitive.Root.Props) => (
  <CheckboxPrimitive.Root
    data-slot="checkbox"
    className={cn(
      "peer group/checkbox bg-background shadow-input inset-ring-foreground/15 dark:bg-input/30 text-primary-foreground focus-visible:ring-ring/50 aria-invalid:inset-ring-destructive before:from-primary-highlight before:to-primary-shade data-checked:shadow-check hover:inset-ring-foreground/30 relative flex size-4 shrink-0 items-center justify-center rounded-[4.5px] inset-ring transition-[box-shadow,scale] duration-150 ease-out outline-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-linear-to-b/oklab before:opacity-0 before:transition-opacity before:duration-150 before:ease-out after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:ring-3 active:scale-[0.92] data-checked:inset-ring-transparent data-checked:before:opacity-100 data-disabled:opacity-50 data-disabled:active:scale-100 motion-reduce:transition-none",
      className
    )}
    {...props}
  >
    {/* A drawn path, not an icon, so its stroke can animate. Unchecking fades
        it first, then resets the stroke once it's invisible. */}
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="relative size-3"
    >
      <path
        d="M3 8.5 6.5 12 13 4.5"
        pathLength={1}
        stroke="currentColor"
        strokeWidth={2.25}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="opacity-0 [stroke-dasharray:1] [stroke-dashoffset:1] [transition:opacity_100ms_ease-out,stroke-dashoffset_0ms_100ms] group-data-checked/checkbox:opacity-100 group-data-checked/checkbox:[stroke-dashoffset:0] group-data-checked/checkbox:[transition:opacity_50ms_ease-out,stroke-dashoffset_250ms_var(--ease-out)_50ms] motion-reduce:[stroke-dashoffset:0]"
      />
    </svg>
  </CheckboxPrimitive.Root>
);

export { Checkbox };
