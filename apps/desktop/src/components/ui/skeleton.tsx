import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const skeletonVariants = cva(
  "bg-muted animate-pulse motion-reduce:animate-none",
  {
    defaultVariants: { shape: "default" },
    variants: {
      shape: {
        default: "rounded-md",
        /** Avatars and badges. */
        pill: "rounded-full",
        /** Stands in for a whole card. */
        card: "rounded-xl",
      },
    },
  }
);

/** A placeholder block that pulses while its content loads. Size it to match what it stands in for. */
export const Skeleton = ({
  className,
  shape,
  ...props
}: ComponentProps<"div"> & VariantProps<typeof skeletonVariants>) => (
  <div
    data-slot="skeleton"
    aria-hidden="true"
    className={cn(skeletonVariants({ shape }), className)}
    {...props}
  />
);
