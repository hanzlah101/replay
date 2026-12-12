import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** A placeholder block that pulses while its content loads. Size it to match what it stands in for. */
export const Skeleton = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="skeleton"
    aria-hidden="true"
    className={cn(
      "bg-muted animate-pulse rounded-md motion-reduce:animate-none",
      className
    )}
    {...props}
  />
);
