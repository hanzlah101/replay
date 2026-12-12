import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const Empty = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="empty"
    className={cn(
      "flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-6 p-6 text-center text-balance",
      className
    )}
    {...props}
  />
);

export const EmptyHeader = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="empty-header"
    className={cn("flex max-w-sm flex-col items-center gap-2", className)}
    {...props}
  />
);

const emptyMediaVariants = cva(
  "mb-3 flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        // The surface of an outline button: a raised tile.
        icon: "from-background to-muted/60 text-foreground shadow-skeuo inset-ring-border dark:from-input/40 dark:to-input/15 size-12 rounded-xl bg-linear-to-b/oklab inset-ring [&_svg:not([class*='size-'])]:size-6",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export const EmptyMedia = ({
  className,
  variant = "default",
  ...props
}: ComponentProps<"div"> & VariantProps<typeof emptyMediaVariants>) => (
  <div
    data-slot="empty-icon"
    data-variant={variant}
    className={cn(emptyMediaVariants({ className, variant }))}
    {...props}
  />
);

export const EmptyTitle = ({
  className,
  children,
  ...props
}: ComponentProps<"h1">) => (
  <h1
    data-slot="empty-title"
    className={cn("text-2xl font-semibold tracking-tight", className)}
    {...props}
  >
    {children}
  </h1>
);

export const EmptyDescription = ({
  className,
  ...props
}: ComponentProps<"p">) => (
  <p
    data-slot="empty-description"
    className={cn(
      "text-muted-foreground [&>a:hover]:text-primary text-sm/relaxed text-pretty [&>a]:underline [&>a]:underline-offset-4",
      className
    )}
    {...props}
  />
);

export const EmptyContent = ({
  className,
  ...props
}: ComponentProps<"div">) => (
  <div
    data-slot="empty-content"
    className={cn(
      "flex w-full max-w-sm min-w-0 flex-col gap-6 text-left text-sm",
      className
    )}
    {...props}
  />
);
