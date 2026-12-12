import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** A keyboard key, such as a shortcut hint. */
const Kbd = ({ className, ...props }: ComponentProps<"kbd">) => (
  <kbd
    data-slot="kbd"
    className={cn(
      "bg-muted text-muted-foreground inset-ring-border/70 pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-0.5 rounded-md px-1.5 font-sans text-xs font-medium inset-ring select-none [&_svg:not([class*='size-'])]:size-3",
      className
    )}
    {...props}
  />
);

const KbdGroup = ({ className, ...props }: ComponentProps<"kbd">) => (
  <kbd
    data-slot="kbd-group"
    className={cn("inline-flex items-center gap-1", className)}
    {...props}
  />
);

export { Kbd, KbdGroup };
