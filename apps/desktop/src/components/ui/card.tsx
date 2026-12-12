import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * A raised surface with the outline button's look: a soft gradient, an inset
 * ring and a skeuomorphic shadow. `size="flush"` drops the padding, for a
 * list whose rows run edge to edge and pad themselves.
 */
const Card = ({
  className,
  size = "default",
  ...props
}: ComponentProps<"div"> & { size?: "default" | "sm" | "flush" }) => (
  <div
    data-slot="card"
    data-size={size}
    className={cn(
      "group/card from-background to-muted/60 text-card-foreground shadow-skeuo inset-ring-border dark:from-input/40 dark:to-input/15 flex flex-col gap-(--card-spacing) overflow-hidden rounded-xl bg-linear-to-b/oklab py-(--card-spacing) text-sm inset-ring [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 data-[size=flush]:[--card-spacing:--spacing(0)] data-[size=sm]:[--card-spacing:--spacing(3)]",
      className
    )}
    {...props}
  />
);

const CardHeader = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="card-header"
    className={cn(
      "grid auto-rows-min items-start gap-1 px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto]",
      className
    )}
    {...props}
  />
);

const CardTitle = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="card-title"
    className={cn(
      "text-base leading-snug font-medium group-data-[size=sm]/card:text-sm",
      className
    )}
    {...props}
  />
);

const CardDescription = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="card-description"
    className={cn("text-muted-foreground text-sm", className)}
    {...props}
  />
);

const CardAction = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="card-action"
    className={cn(
      "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
      className
    )}
    {...props}
  />
);

const CardContent = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="card-content"
    className={cn("px-(--card-spacing)", className)}
    {...props}
  />
);

const CardFooter = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="card-footer"
    className={cn(
      "bg-muted/50 flex items-center border-t p-(--card-spacing)",
      className
    )}
    {...props}
  />
);

export {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
};
