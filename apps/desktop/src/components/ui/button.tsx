import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";

import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  // `after:` is a hover sheen above the fill and below the label. It fades in, so hover stays smooth over gradients.
  "group/button focus-visible:ring-ring/40 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 relative isolate inline-flex shrink-0 items-center justify-center rounded-lg text-sm font-medium whitespace-nowrap transition-[color,box-shadow,scale,opacity,text-decoration-color] duration-200 ease-out outline-none select-none after:pointer-events-none after:absolute after:inset-0 after:-z-10 after:rounded-[inherit] after:opacity-0 after:transition-opacity after:duration-150 hover:after:opacity-100 focus-visible:ring-3 active:not-aria-[haspopup]:scale-[0.97] disabled:pointer-events-none disabled:not-aria-busy:opacity-50 aria-busy:cursor-progress aria-invalid:ring-3 motion-reduce:transition-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "from-primary-highlight to-primary-shade text-primary-foreground shadow-skeuo-solid active:shadow-skeuo-pressed bg-linear-to-b/oklab after:bg-white/10 dark:after:bg-black/8",
        secondary:
          "from-secondary to-secondary-shade text-secondary-foreground shadow-skeuo inset-ring-secondary-foreground/10 after:bg-secondary-foreground/5 bg-linear-to-b/oklab inset-ring",
        outline:
          "from-background to-muted/60 text-foreground shadow-skeuo inset-ring-border after:bg-foreground/3 dark:from-input/40 dark:to-input/15 bg-linear-to-b/oklab inset-ring",
        ghost:
          "text-muted-foreground after:bg-muted hover:text-foreground aria-expanded:text-foreground aria-expanded:after:opacity-100",
        link: "text-foreground decoration-foreground/25 hover:decoration-foreground underline underline-offset-4 after:hidden",
        "link-muted":
          "text-muted-foreground hover:text-foreground hover:decoration-foreground/40 underline decoration-transparent underline-offset-4 after:hidden",
        destructive:
          "from-destructive-highlight to-destructive-shade text-destructive-foreground shadow-skeuo-solid focus-visible:ring-destructive/30 active:shadow-skeuo-pressed bg-linear-to-b/oklab after:bg-white/10",
        "destructive-outline":
          "from-background to-destructive/5 text-destructive shadow-skeuo inset-ring-destructive/30 after:bg-destructive/6 focus-visible:ring-destructive/30 dark:from-destructive/12 dark:to-destructive/6 bg-linear-to-b/oklab inset-ring",
        "destructive-ghost":
          "text-destructive after:bg-destructive/10 focus-visible:ring-destructive/30",
        "destructive-link":
          "text-destructive decoration-destructive/30 focus-visible:ring-destructive/30 hover:decoration-destructive underline underline-offset-4 after:hidden",
      },
      size: {
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-md px-2.5 text-[0.8rem] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        default:
          "h-8 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        lg: "h-9 gap-1.5 px-3.5 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xl: "h-10 gap-2 rounded-xl px-4 text-[0.9375rem] has-data-[icon=inline-end]:pr-3.5 has-data-[icon=inline-start]:pl-3.5 [&_svg:not([class*='size-'])]:size-[1.125rem]",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7 rounded-md [&_svg:not([class*='size-'])]:size-3.5",
        icon: "size-8",
        "icon-lg": "size-9",
        "icon-xl":
          "size-10 rounded-xl [&_svg:not([class*='size-'])]:size-[1.125rem]",
      },
    },
    compoundVariants: [
      {
        // Links read as inline text: no box, only the focus ring.
        variant: ["link", "link-muted", "destructive-link"],
        className:
          "h-auto rounded-sm px-0 has-data-[icon=inline-end]:pr-0 has-data-[icon=inline-start]:pl-0",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /** Shows a spinner and blocks presses. The button keeps its width. */
    loading?: boolean;
  };

const Button = ({
  className,
  variant = "default",
  size = "default",
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) => (
  <ButtonPrimitive
    data-slot="button"
    aria-busy={loading || undefined}
    disabled={disabled === true || loading}
    className={cn(buttonVariants({ variant, size, className }))}
    {...props}
  >
    {loading ? (
      <>
        <span className="inline-flex items-center gap-[inherit] opacity-0">
          {children}
        </span>
        <Spinner aria-hidden="true" className="absolute" />
      </>
    ) : (
      children
    )}
  </ButtonPrimitive>
);

export { Button, buttonVariants };
