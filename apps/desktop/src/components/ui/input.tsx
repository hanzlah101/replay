import { Input as InputPrimitive } from "@base-ui/react/input";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * A soft filled well with an inset ring instead of a border, as on the
 * buttons. Focus lifts it to the page color and doubles the ring in primary
 * (inset, so nothing shifts); the shadow stays put. Invalid tints it red.
 * `InputGroup` draws the same surface with the same classes: keep them in step.
 * State changes are instant, with no transitions.
 */
const inputVariants = cva(
  [
    "bg-muted/50 text-foreground shadow-input inset-ring-input dark:bg-input/25 rounded-xl inset-ring",
    "focus:bg-background focus:inset-ring-primary dark:focus:bg-input/15 focus:inset-ring-2",
    "aria-invalid:text-destructive aria-invalid:bg-destructive/5 aria-invalid:inset-ring-destructive/60 aria-invalid:focus:inset-ring-destructive dark:aria-invalid:bg-destructive/10",
    "h-10 w-full min-w-0 px-3.5 text-sm outline-none",
    "placeholder:text-muted-foreground/60 selection:bg-primary/20",
    "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
    "file:text-foreground file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium",
  ],
  {
    variants: {
      variant: {
        default: "",
        // One-time codes: large, spaced, centered digits.
        code: "text-center font-mono text-lg tracking-widest",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

const Input = ({
  className,
  type,
  variant,
  ...props
}: ComponentProps<"input"> & VariantProps<typeof inputVariants>) => (
  <InputPrimitive
    type={type}
    data-slot="input"
    className={cn(inputVariants({ variant }), className)}
    {...props}
  />
);

export { Input, inputVariants };
