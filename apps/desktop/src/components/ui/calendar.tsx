import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Button as AriaButton,
  Calendar as AriaCalendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  Heading,
} from "react-aria-components";
import type { CalendarProps, DateValue } from "react-aria-components";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = buttonVariants({ size: "icon-sm", variant: "ghost" });

/**
 * A month grid (React Aria): arrow keys move between days, Page Up/Down
 * between months. The selected day wears the primary button's gradient;
 * today is marked with a dot; days outside `minValue`/`maxValue` are dimmed.
 */
const Calendar = <T extends DateValue>({
  className,
  ...props
}: Omit<CalendarProps<T>, "className"> & { className?: string }) => (
  <AriaCalendar
    data-slot="calendar"
    className={cn("w-fit", className)}
    {...props}
  >
    <header className="flex items-center justify-between gap-2 pb-2">
      <AriaButton slot="previous" className={NAV}>
        <HugeiconsIcon icon={ArrowLeft01Icon} />
      </AriaButton>
      <Heading className="text-sm font-medium" />
      <AriaButton slot="next" className={NAV}>
        <HugeiconsIcon icon={ArrowRight01Icon} />
      </AriaButton>
    </header>
    <CalendarGrid className="border-separate border-spacing-0.5">
      <CalendarGridHeader>
        {(day) => (
          <CalendarHeaderCell className="text-muted-foreground size-9 text-xs font-normal">
            {day}
          </CalendarHeaderCell>
        )}
      </CalendarGridHeader>
      <CalendarGridBody>
        {(date) => (
          <CalendarCell
            date={date}
            className={cn(
              "relative isolate flex size-9 cursor-default items-center justify-center rounded-lg text-sm tabular-nums outline-none select-none",
              "hover:bg-muted transition-[scale] duration-150 ease-out data-pressed:scale-[0.94] motion-reduce:transition-none",
              "data-focus-visible:ring-ring/40 data-focus-visible:ring-3",
              // Today: a dot under the number.
              "data-today:after:bg-primary data-today:after:absolute data-today:after:bottom-1 data-today:after:size-1 data-today:after:rounded-full",
              "data-selected:from-primary-highlight data-selected:to-primary-shade data-selected:text-primary-foreground data-selected:shadow-skeuo-solid data-selected:after:bg-primary-foreground data-selected:bg-linear-to-b/oklab data-selected:font-medium",
              "data-disabled:text-muted-foreground/40 data-unavailable:text-muted-foreground/40 data-disabled:hover:bg-transparent",
              "data-outside-month:invisible"
            )}
          />
        )}
      </CalendarGridBody>
    </CalendarGrid>
  </AriaCalendar>
);

export { Calendar };
