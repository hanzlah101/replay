import { Input as InputPrimitive } from "@base-ui/react/input";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The group draws the same surface as `Input`, with the same classes (keep
// them in step); its control is a bare input, and addons hold icons, text or
// buttons at either edge.
const InputGroup = ({
  className,
  size = "default",
  ...props
}: ComponentProps<"div"> & { size?: "default" | "sm" }) => (
  <div
    data-slot="input-group"
    data-size={size}
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- groups a control with its addons; a fieldset would add a legend's semantics
    role="group"
    className={cn(
      "bg-muted/50 text-foreground shadow-input inset-ring-input dark:bg-input/25 rounded-xl inset-ring",
      "focus-within:bg-background focus-within:inset-ring-primary dark:focus-within:bg-input/15 focus-within:inset-ring-2",
      "has-aria-invalid:bg-destructive/5 has-aria-invalid:inset-ring-destructive/60 has-aria-invalid:focus-within:inset-ring-destructive dark:has-aria-invalid:bg-destructive/10",
      "group/input-group relative flex h-10 w-full min-w-0 items-center",
      "has-disabled:pointer-events-none has-disabled:opacity-50",
      // Compact, for toolbars: a button's height.
      "data-[size=sm]:h-8 data-[size=sm]:rounded-lg",
      "has-[>[data-align=inline-end]]:[&>input]:pr-1.5 has-[>[data-align=inline-start]]:[&>input]:pl-2",
      className
    )}
    {...props}
  />
);

const inputGroupAddonVariants = cva(
  // Icons brighten while the group has focus and turn red when it is invalid.
  "text-muted-foreground/70 group-focus-within/input-group:text-foreground group-has-aria-invalid/input-group:text-destructive flex h-full cursor-text items-center justify-center gap-2 text-sm font-medium select-none [&>svg:not([class*='size-'])]:size-4",
  {
    variants: {
      align: {
        "inline-start":
          "order-first pl-3.5 group-data-[size=sm]/input-group:pl-2.5 has-[>button]:pl-1.5",
        "inline-end":
          "order-last pr-3.5 group-data-[size=sm]/input-group:pr-1.5 has-[>button]:pr-1.5",
      },
    },
    defaultVariants: {
      align: "inline-start",
    },
  }
);

const InputGroupAddon = ({
  className,
  align = "inline-start",
  ...props
}: ComponentProps<"div"> & VariantProps<typeof inputGroupAddonVariants>) => (
  // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- a pointer convenience; keyboard users reach the input directly
  <div
    data-slot="input-group-addon"
    data-align={align}
    className={cn(inputGroupAddonVariants({ align }), className)}
    onClick={(event) => {
      if (event.target instanceof Element && event.target.closest("button")) {
        return;
      }
      event.currentTarget.parentElement?.querySelector("input")?.focus();
    }}
    {...props}
  />
);

const InputGroupButton = ({
  type = "button",
  variant = "ghost",
  size = "icon-sm",
  ...props
}: ComponentProps<typeof Button>) => (
  <Button type={type} variant={variant} size={size} {...props} />
);

const InputGroupText = ({ className, ...props }: ComponentProps<"span">) => (
  <span
    className={cn(
      "text-muted-foreground flex items-center gap-2 text-sm [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
      className
    )}
    {...props}
  />
);

const InputGroupInput = ({ className, ...props }: ComponentProps<"input">) => (
  <InputPrimitive
    data-slot="input-group-control"
    className={cn(
      "text-foreground aria-invalid:text-destructive placeholder:text-muted-foreground/60 selection:bg-primary/20 h-full min-w-0 flex-1 bg-transparent px-3.5 text-sm outline-none",
      className
    )}
    {...props}
  />
);

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
};
