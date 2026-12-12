import {
  CircleXIcon,
  DownloadIcon,
  FileTextIcon,
  InfoIcon,
  MicIcon,
  MoonIcon,
  NotebookPenIcon,
  PlusIcon,
  SkipForwardIcon,
  SunIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import type { ComponentProps, ComponentType } from "react";

import { AuthControls } from "@/components/auth-controls";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type Variant = NonNullable<ComponentProps<typeof Button>["variant"]>;
type Size = NonNullable<ComponentProps<typeof Button>["size"]>;

const variants: {
  variant: Variant;
  name: string;
  label: string;
  Icon: ComponentType;
}[] = [
  {
    Icon: MicIcon,
    label: "Start recording",
    name: "Primary",
    variant: "default",
  },
  {
    Icon: NotebookPenIcon,
    label: "Add note",
    name: "Secondary",
    variant: "secondary",
  },
  {
    Icon: DownloadIcon,
    label: "Export notes",
    name: "Outline",
    variant: "outline",
  },
  { Icon: SkipForwardIcon, label: "Skip", name: "Ghost", variant: "ghost" },
  {
    Icon: FileTextIcon,
    label: "View transcript",
    name: "Link",
    variant: "link",
  },
  {
    Icon: InfoIcon,
    label: "Show details",
    name: "Muted link",
    variant: "link-muted",
  },
  {
    Icon: Trash2Icon,
    label: "Delete audio",
    name: "Destructive",
    variant: "destructive",
  },
  {
    Icon: CircleXIcon,
    label: "Reject ticket",
    name: "Destructive outline",
    variant: "destructive-outline",
  },
  {
    Icon: XIcon,
    label: "Discard draft",
    name: "Destructive ghost",
    variant: "destructive-ghost",
  },
  {
    Icon: Trash2Icon,
    label: "Remove recording",
    name: "Destructive link",
    variant: "destructive-link",
  },
];

const textSizes: Size[] = ["xs", "sm", "default", "lg", "xl"];
const iconSizes: Size[] = ["icon-xs", "icon-sm", "icon", "icon-lg", "icon-xl"];
const columns = ["Text", "With icon", "Icon only", "Loading", "Disabled"];

export const App = () => {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  return (
    <main className="mx-auto flex min-h-svh max-w-6xl flex-col gap-10 px-8 py-10">
      <header className="flex items-start justify-between gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Buttons</h1>
          <p className="text-muted-foreground text-sm">
            Every variant and size in Replay, built from the tokens in
            index.css.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <AuthControls />
          <Button
            variant="outline"
            size="icon"
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            onClick={() => {
              setTheme(dark ? "light" : "dark");
            }}
          >
            {dark ? <SunIcon /> : <MoonIcon />}
          </Button>
        </div>
      </header>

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
                  <th
                    key={column}
                    scope="col"
                    className="py-2 pr-6 font-normal"
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {variants.map(({ variant, name, label, Icon }) => (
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
                      <Icon data-icon="inline-start" />
                      {label}
                    </Button>
                  </td>
                  <td className="py-4 pr-6">
                    <Button variant={variant} size="icon" aria-label={label}>
                      <Icon />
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
              <PlusIcon data-icon="inline-start" />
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
              <PlusIcon />
            </Button>
          ))}
        </div>
      </section>
    </main>
  );
};
