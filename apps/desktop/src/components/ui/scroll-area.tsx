import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * A scrolling box with a thin overlay scrollbar. Its edges fade out where
 * more content hides beyond them (`scroll-fade`, in `index.css`). Cap its
 * height with `max-h-*`: the viewport shrinks to fit.
 */
const scrollAreaVariants = cva("relative flex min-h-0 flex-col", {
  defaultVariants: { variant: "default" },
  variants: {
    variant: {
      default: "",
      /** A framed list. `p-px` keeps a hovered row off the ring. */
      inset: "inset-ring-border rounded-lg p-px inset-ring",
    },
  },
});

const ScrollArea = ({
  className,
  variant,
  children,
  ...props
}: ScrollAreaPrimitive.Root.Props &
  VariantProps<typeof scrollAreaVariants>) => (
  <ScrollAreaPrimitive.Root
    data-slot="scroll-area"
    className={cn(scrollAreaVariants({ variant }), className)}
    {...props}
  >
    <ScrollAreaPrimitive.Viewport
      data-slot="scroll-area-viewport"
      className="focus-visible:ring-ring/50 scroll-fade size-full rounded-[inherit] outline-none focus-visible:ring-3"
    >
      {children}
    </ScrollAreaPrimitive.Viewport>
    <ScrollBar />
    <ScrollAreaPrimitive.Corner />
  </ScrollAreaPrimitive.Root>
);

const ScrollBar = ({
  className,
  orientation = "vertical",
  ...props
}: ScrollAreaPrimitive.Scrollbar.Props) => (
  <ScrollAreaPrimitive.Scrollbar
    data-slot="scroll-area-scrollbar"
    data-orientation={orientation}
    orientation={orientation}
    className={cn(
      "flex touch-none p-0.5 opacity-0 transition-opacity duration-150 select-none data-horizontal:h-2.5 data-horizontal:flex-col data-hovering:opacity-100 data-scrolling:opacity-100 data-vertical:w-2.5 motion-reduce:transition-none",
      className
    )}
    {...props}
  >
    <ScrollAreaPrimitive.Thumb
      data-slot="scroll-area-thumb"
      className="bg-foreground/20 relative flex-1 rounded-full"
    />
  </ScrollAreaPrimitive.Scrollbar>
);

export { ScrollArea, ScrollBar };
