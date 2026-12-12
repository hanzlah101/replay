import { Calendar03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { use } from "react";
import type { ComponentProps } from "react";
import {
  Button as AriaButton,
  DateInput,
  DatePicker,
  DatePickerStateContext,
  DateSegment,
  Dialog as AriaDialog,
  Group,
  Label,
  Popover,
  TimeField,
} from "react-aria-components";
import type { DatePickerProps, DateValue } from "react-aria-components";

import { buttonVariants } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

/**
 * The input's well, in step with `inputVariants`: React Aria marks focus and
 * validity with data attributes instead of :focus and aria-invalid.
 */
const WELL = [
  "bg-muted/50 text-foreground shadow-input inset-ring-input dark:bg-input/25 flex items-center rounded-xl inset-ring",
  "data-focus-within:bg-background data-focus-within:inset-ring-primary dark:data-focus-within:bg-input/15 data-focus-within:inset-ring-2",
  "data-invalid:bg-destructive/5 data-invalid:inset-ring-destructive/60 data-invalid:data-focus-within:inset-ring-destructive dark:data-invalid:bg-destructive/10",
  "data-disabled:pointer-events-none data-disabled:opacity-50",
];

/** One editable part of the date (month, day, hour…), or a separator. */
const Segment = ({
  segment,
}: Pick<ComponentProps<typeof DateSegment>, "segment">) => (
  <DateSegment
    segment={segment}
    className={cn(
      "rounded-md px-0.5 tabular-nums caret-transparent outline-none",
      "data-placeholder:text-muted-foreground/60",
      "data-[type=literal]:text-muted-foreground/70 data-[type=literal]:px-0",
      "data-focused:bg-primary/15 data-focused:text-foreground",
      "data-invalid:text-destructive"
    )}
  />
);

/** The popover's footer: the time, in segments like the input, and a button to close it. */
const TimeRow = () => {
  const state = use(DatePickerStateContext);
  if (!state) {
    return null;
  }
  return (
    <div className="border-border/70 mt-2 flex items-center gap-2 border-t pt-3">
      <TimeField
        aria-label="Time"
        granularity="minute"
        value={state.timeValue}
        onChange={(time) => {
          if (time !== null) {
            state.setTimeValue(time);
          }
        }}
        className="flex-1"
      >
        <DateInput className={cn(WELL, "h-8 px-2.5 text-sm")}>
          {(segment) => <Segment segment={segment} />}
        </DateInput>
      </TimeField>
      <AriaButton
        className={buttonVariants({ size: "sm" })}
        onPress={() => {
          state.close();
        }}
      >
        Done
      </AriaButton>
    </div>
  );
};

type DateTimePickerProps<T extends DateValue> = Omit<
  DatePickerProps<T>,
  "className" | "granularity" | "children"
> & {
  label: string;
  className?: string;
};

/**
 * A date and time (React Aria): type it segment by segment (arrow keys step
 * each part), or open the calendar to pick a day, then set the time below
 * it. Inside a dialog, `DialogContent` has the popover render into it.
 */
const DateTimePicker = <T extends DateValue>({
  label,
  className,
  ...props
}: DateTimePickerProps<T>) => (
  <DatePicker
    granularity="minute"
    shouldCloseOnSelect={false}
    className={cn("group/date-picker flex flex-col gap-2", className)}
    {...props}
  >
    <Label className="group-data-invalid/date-picker:text-destructive w-fit text-sm leading-snug font-medium group-data-disabled/date-picker:opacity-70">
      {label}
    </Label>
    <Group className={cn(WELL, "h-10 pr-1.5 pl-3.5 text-sm")}>
      <DateInput className="flex flex-1">
        {(segment) => <Segment segment={segment} />}
      </DateInput>
      <AriaButton
        className={buttonVariants({ size: "icon-sm", variant: "ghost" })}
      >
        <HugeiconsIcon icon={Calendar03Icon} />
      </AriaButton>
    </Group>
    <Popover
      placement="bottom end"
      offset={6}
      className={cn(
        "bg-popover text-popover-foreground shadow-overlay inset-ring-border rounded-xl p-3 inset-ring outline-none",
        "data-entering:animate-in data-entering:fade-in-0 data-entering:zoom-in-95 data-exiting:animate-out data-exiting:fade-out-0 data-exiting:zoom-out-95 duration-150 motion-reduce:animate-none"
      )}
    >
      <AriaDialog aria-label={label} className="outline-none">
        <Calendar />
        <TimeRow />
      </AriaDialog>
    </Popover>
  </DatePicker>
);

export { DateTimePicker };
