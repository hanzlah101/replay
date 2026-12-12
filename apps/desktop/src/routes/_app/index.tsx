import {
  Cancel01Icon,
  CancelCircleIcon,
  Delete02Icon,
  Download01Icon,
  File01Icon,
  InformationCircleIcon,
  Mic01Icon,
  NextIcon,
  NoteEditIcon,
  PlusSignIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import { createFileRoute } from "@tanstack/react-router";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type Variant = NonNullable<ComponentProps<typeof Button>["variant"]>;
type Size = NonNullable<ComponentProps<typeof Button>["size"]>;

const variants: {
  variant: Variant;
  name: string;
  label: string;
  icon: IconSvgElement;
}[] = [
  {
    icon: Mic01Icon,
    label: "Start recording",
    name: "Primary",
    variant: "default",
  },
  {
    icon: NoteEditIcon,
    label: "Add note",
    name: "Secondary",
    variant: "secondary",
  },
  {
    icon: Download01Icon,
    label: "Export notes",
    name: "Outline",
    variant: "outline",
  },
  { icon: NextIcon, label: "Skip", name: "Ghost", variant: "ghost" },
  {
    icon: File01Icon,
    label: "View transcript",
    name: "Link",
    variant: "link",
  },
  {
    icon: InformationCircleIcon,
    label: "Show details",
    name: "Muted link",
    variant: "link-muted",
  },
  {
    icon: Delete02Icon,
    label: "Delete audio",
    name: "Destructive",
    variant: "destructive",
  },
  {
    icon: CancelCircleIcon,
    label: "Reject ticket",
    name: "Destructive outline",
    variant: "destructive-outline",
  },
  {
    icon: Cancel01Icon,
    label: "Discard draft",
    name: "Destructive ghost",
    variant: "destructive-ghost",
  },
  {
    icon: Delete02Icon,
    label: "Remove recording",
    name: "Destructive link",
    variant: "destructive-link",
  },
];

const textSizes: Size[] = ["xs", "sm", "default", "lg", "xl"];
const iconSizes: Size[] = ["icon-xs", "icon-sm", "icon", "icon-lg", "icon-xl"];
const columns = ["Text", "With icon", "Icon only", "Loading", "Disabled"];

const Showcase = () => (
  <>
    <div className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold tracking-tight">Buttons</h1>
      <p className="text-muted-foreground text-sm">
        Every variant and size in Replay, built from the tokens in index.css.
      </p>
    </div>

    <section aria-labelledby="variants" className="flex flex-col gap-4">
      <h2 id="variants" className="text-base font-medium">
        Variants
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="text-muted-foreground border-b">
              <th scope="col" className="py-2 pr-6 font-normal">
                <span className="sr-only">Variant</span>
              </th>
              {columns.map((column) => (
                <th key={column} scope="col" className="py-2 pr-6 font-normal">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {variants.map(({ variant, name, label, icon }) => (
              <tr
                key={variant}
                className="border-border/60 border-b last:border-0"
              >
                <th
                  scope="row"
                  className="py-4 pr-6 font-medium whitespace-nowrap"
                >
                  {name}
                </th>
                <td className="py-4 pr-6">
                  <Button variant={variant}>{label}</Button>
                </td>
                <td className="py-4 pr-6">
                  <Button variant={variant}>
                    <HugeiconsIcon icon={icon} data-icon="inline-start" />
                    {label}
                  </Button>
                </td>
                <td className="py-4 pr-6">
                  <Button variant={variant} size="icon" aria-label={label}>
                    <HugeiconsIcon icon={icon} />
                  </Button>
                </td>
                <td className="py-4 pr-6">
                  <Button variant={variant} loading>
                    {label}
                  </Button>
                </td>
                <td className="py-4 pr-6">
                  <Button variant={variant} disabled>
                    {label}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>

    <section aria-labelledby="spinner" className="flex flex-col gap-4">
      <h2 id="spinner" className="text-base font-medium">
        Spinner
      </h2>
      <div className="flex flex-wrap items-center gap-6">
        <Spinner />
        <Spinner className="size-5" />
        <Spinner className="size-6" />
        <Spinner className="size-8" />
      </div>
    </section>

    <section aria-labelledby="sizes" className="flex flex-col gap-4">
      <h2 id="sizes" className="text-base font-medium">
        Sizes
      </h2>
      <div className="flex flex-wrap items-center gap-3">
        {textSizes.map((size) => (
          <Button key={size} size={size}>
            <HugeiconsIcon icon={PlusSignIcon} data-icon="inline-start" />
            New meeting
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {iconSizes.map((size) => (
          <Button
            key={size}
            variant="outline"
            size={size}
            aria-label="New meeting"
          >
            <HugeiconsIcon icon={PlusSignIcon} />
          </Button>
        ))}
      </div>
    </section>
  </>
);

export const Route = createFileRoute("/_app/")({
  component: Showcase,
});
