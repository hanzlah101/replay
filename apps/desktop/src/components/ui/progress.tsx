import { Progress as ProgressPrimitive } from "@base-ui/react/progress";

import { cn } from "@/lib/utils";

/** A progress bar. Pass `value={null}` while the amount is unknown: a short bar then sweeps across. */
const Progress = ({
  className,
  children,
  ...props
}: ProgressPrimitive.Root.Props) => (
  <ProgressPrimitive.Root
    data-slot="progress"
    className={cn("flex flex-wrap items-center gap-x-3 gap-y-2", className)}
    {...props}
  >
    {children}
    <ProgressTrack>
      <ProgressIndicator />
    </ProgressTrack>
  </ProgressPrimitive.Root>
);

const ProgressTrack = ({
  className,
  ...props
}: ProgressPrimitive.Track.Props) => (
  <ProgressPrimitive.Track
    data-slot="progress-track"
    className={cn(
      "bg-muted inset-ring-border/60 relative flex h-1.5 w-full items-center overflow-hidden rounded-full inset-ring",
      className
    )}
    {...props}
  />
);

const ProgressIndicator = ({
  className,
  ...props
}: ProgressPrimitive.Indicator.Props) => (
  <ProgressPrimitive.Indicator
    data-slot="progress-indicator"
    className={cn(
      "from-primary-highlight to-primary-shade data-indeterminate:animate-progress-indeterminate h-full rounded-full bg-linear-to-r/oklab transition-[width] duration-300 ease-out data-indeterminate:w-1/3 motion-reduce:transition-none",
      className
    )}
    {...props}
  />
);

const ProgressLabel = ({
  className,
  ...props
}: ProgressPrimitive.Label.Props) => (
  <ProgressPrimitive.Label
    data-slot="progress-label"
    className={cn("text-sm font-medium", className)}
    {...props}
  />
);

const ProgressValue = ({
  className,
  ...props
}: ProgressPrimitive.Value.Props) => (
  <ProgressPrimitive.Value
    data-slot="progress-value"
    className={cn(
      "text-muted-foreground ml-auto text-sm tabular-nums",
      className
    )}
    {...props}
  />
);

export {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
};
