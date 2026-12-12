import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";

// The desktop app's button (apps/desktop/src/components/ui/button.tsx), with
// the variants this site uses. The site is dark only, so each variant takes
// the app's dark-theme values directly.
const buttonVariants = cva(
  // `after:` is a hover sheen above the fill and below the label. It fades in, so hover stays smooth over gradients.
  "group/button focus-visible:ring-ring/40 relative isolate inline-flex shrink-0 items-center justify-center rounded-lg text-sm font-medium whitespace-nowrap transition-[color,box-shadow,scale,opacity,text-decoration-color] duration-200 ease-out outline-none select-none after:pointer-events-none after:absolute after:inset-0 after:-z-10 after:rounded-[inherit] after:opacity-0 after:transition-opacity after:duration-150 hover:after:opacity-100 focus-visible:ring-3 active:not-aria-[haspopup]:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "from-primary-highlight to-primary-shade text-primary-foreground shadow-skeuo-solid active:shadow-skeuo-pressed bg-linear-to-b/oklab after:bg-black/8",
        outline:
          "from-input/40 to-input/15 text-foreground shadow-skeuo inset-ring-border after:bg-foreground/3 bg-linear-to-b/oklab inset-ring",
        ghost:
          "text-muted-foreground after:bg-muted hover:text-foreground aria-expanded:text-foreground aria-expanded:after:opacity-100",
      },
      size: {
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        default:
          "h-8 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        lg: "h-9 gap-1.5 px-3.5 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xl: "h-10 gap-2 rounded-xl px-4 text-[0.9375rem] has-data-[icon=inline-end]:pr-3.5 has-data-[icon=inline-start]:pl-3.5 [&_svg:not([class*='size-'])]:size-[1.125rem]",
        "icon-lg": "size-9",
        "icon-xl":
          "size-10 rounded-xl [&_svg:not([class*='size-'])]:size-[1.125rem]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

type ButtonProps = ButtonPrimitive.Props & VariantProps<typeof buttonVariants>;

const Button = ({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonProps) => (
  <ButtonPrimitive
    data-slot="button"
    className={cn(buttonVariants({ className, size, variant }))}
    {...props}
  />
);

export { Button, buttonVariants };
