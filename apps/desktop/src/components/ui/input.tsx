import { Input as InputPrimitive } from "@base-ui/react/input";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { ComponentProps } from "react";

/**
 * The field surface shared with `InputGroup`: a soft filled well with an
 * inset ring instead of a border, as on the buttons. Focus lifts it to the
 * page color with a primary edge and a soft glow below; invalid tints it red.
 */
const inputSurface =
  "bg-muted/50 text-foreground shadow-input inset-ring-input hover:bg-muted/80 dark:bg-input/25 dark:hover:bg-input/40 rounded-xl inset-ring transition-[box-shadow,background-color] duration-200 ease-out motion-reduce:transition-none";

const inputVariants = cva(
  [
    inputSurface,
    "h-10 w-full min-w-0 px-3.5 text-sm outline-none",
    "placeholder:text-muted-foreground/60 selection:bg-primary/20",
    "focus-visible:bg-background focus-visible:inset-ring-primary focus-visible:shadow-input-focus dark:focus-visible:bg-input/15",
    "aria-invalid:text-destructive aria-invalid:bg-destructive/5 aria-invalid:inset-ring-destructive/60 aria-invalid:hover:bg-destructive/8 aria-invalid:focus-visible:inset-ring-destructive aria-invalid:focus-visible:shadow-input-focus-invalid dark:aria-invalid:bg-destructive/10",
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

export { Input, inputSurface, inputVariants };
