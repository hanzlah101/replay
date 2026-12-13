import { Tabs } from "@base-ui/react/tabs";
import { AnimatePresence, motion } from "motion/react";
import { useState, useSyncExternalStore } from "react";
import type { ComponentType, SVGProps } from "react";

import { Button } from "@/components/ui/button";
import {
  AppleIcon,
  CheckIcon,
  CopyIcon,
  LinuxIcon,
  WindowsIcon,
} from "@/modules/landing/components/icons";
import {
  SITE_URL,
  UNIX_INSTALL_COMMAND,
  WINDOWS_INSTALL_COMMAND,
} from "@/modules/landing/landing.constants";

const COPIED_MS = 2000;

type Os = "linux" | "macos" | "windows";

const OS_ORDER: readonly Os[] = ["macos", "windows", "linux"];

// The builds aren't notarized (macOS) or code-signed (Windows): a browser
// download would be blocked behind a warning. The scripts download without
// the mark that triggers those checks, so the command is the only way in.
const PLATFORMS = {
  linux: {
    command: UNIX_INSTALL_COMMAND,
    hint: "Paste it into a terminal. It installs Replay with your package manager.",
    icon: LinuxIcon,
    name: "Linux",
    script: "install.sh",
  },
  macos: {
    command: UNIX_INSTALL_COMMAND,
    hint: "Paste it into Terminal. It installs Replay in Applications and opens it.",
    icon: AppleIcon,
    name: "macOS",
    script: "install.sh",
  },
  windows: {
    command: WINDOWS_INSTALL_COMMAND,
    hint: "Paste it into PowerShell. It downloads the installer and opens it.",
    icon: WindowsIcon,
    name: "Windows",
    script: "install.ps1",
  },
} as const satisfies Record<
  Os,
  {
    command: string;
    hint: string;
    icon: ComponentType<SVGProps<SVGSVGElement>>;
    name: string;
    script: string;
  }
>;

// Phones and tablets can't run the app: they get the default tab.
const detectOs = (): Os | null => {
  const agent = navigator.userAgent;
  if (/iPhone|iPad|Android/u.test(agent)) {
    return null;
  }
  if (agent.includes("Win")) {
    return "windows";
  }
  if (agent.includes("Mac")) {
    return "macos";
  }
  if (/Linux|X11/u.test(agent)) {
    return "linux";
  }
  return null;
};

const unsubscribe = () => {
  // Nothing to clean up: see subscribe.
};

// The OS never changes while the page is open: nothing to subscribe to.
const subscribe = () => unsubscribe;

// The visitor's OS once hydrated; null on the server, so its markup never
// guesses.
const useVisitorOs = () =>
  useSyncExternalStore(subscribe, detectOs, () => null);

const CopyButton = ({ text }: { text: string }) => {
  const [isCopied, setIsCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      setTimeout(() => {
        setIsCopied(false);
      }, COPIED_MS);
    } catch {
      // Clipboard blocked: the command stays selectable on the page.
    }
  };

  return (
    <Button
      aria-label={isCopied ? "Copied" : "Copy the install command"}
      onClick={() => {
        void copy();
      }}
      size="icon-xl"
      variant="ghost"
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ filter: "blur(0px)", opacity: 1, scale: 1 }}
          className="grid place-items-center"
          exit={{ filter: "blur(2px)", opacity: 0, scale: 0.6 }}
          initial={{ filter: "blur(2px)", opacity: 0, scale: 0.6 }}
          key={isCopied ? "copied" : "copy"}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
        >
          {isCopied ? (
            <CheckIcon className="text-sky size-5" />
          ) : (
            <CopyIcon className="size-5" />
          )}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
};

// The one way in: a terminal command that installs the latest release, in
// tabs per OS, opened on the visitor's.
export const InstallCommand = ({ id }: { id?: string }) => {
  const visitorOs = useVisitorOs();
  const [chosenOs, setChosenOs] = useState<Os | null>(null);
  const os = chosenOs ?? visitorOs ?? "macos";

  const { hint, script } = PLATFORMS[os];

  return (
    <Tabs.Root
      className="w-full max-w-xl text-left"
      id={id}
      onValueChange={(value) => {
        setChosenOs(OS_ORDER.find((option) => option === value) ?? null);
      }}
      value={os}
    >
      <div className="surface overflow-hidden rounded-2xl">
        <div className="border-line border-b p-2">
          <Tabs.List
            aria-label="Your operating system"
            className="bg-fg/4 ring-line relative z-0 inline-flex rounded-xl p-1 ring-1 ring-inset"
          >
            {OS_ORDER.map((option) => {
              const { icon: OsIcon, name } = PLATFORMS[option];
              return (
                <Tabs.Tab
                  className="text-muted-foreground hover:text-fg data-active:text-fg focus-visible:ring-ring/40 flex h-8 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3"
                  key={option}
                  value={option}
                >
                  <OsIcon className="size-4 shrink-0" />
                  {name}
                </Tabs.Tab>
              );
            })}
            <Tabs.Indicator
              className="surface absolute top-(--active-tab-top) left-(--active-tab-left) -z-10 h-(--active-tab-height) w-(--active-tab-width) rounded-lg transition-all duration-300 ease-out motion-reduce:transition-none"
              renderBeforeHydration
            />
          </Tabs.List>
        </div>
        {OS_ORDER.map((option) => (
          <Tabs.Panel key={option} value={option}>
            {/* Fades in on a switch, never on load: the page must show it
                before hydration. */}
            <motion.div
              animate={{ filter: "blur(0px)", opacity: 1 }}
              className="flex h-14 items-center gap-3 pr-2 pl-5"
              initial={
                chosenOs === null ? false : { filter: "blur(2px)", opacity: 0 }
              }
              transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
            >
              <span
                aria-hidden
                className="text-faint font-mono text-sm select-none"
              >
                {option === "windows" ? ">" : "$"}
              </span>
              <code className="no-scrollbar text-fg min-w-0 flex-1 overflow-x-auto [mask-image:linear-gradient(to_right,black_85%,transparent)] font-mono text-sm whitespace-nowrap">
                {PLATFORMS[option].command}
              </code>
              <CopyButton text={PLATFORMS[option].command} />
            </motion.div>
          </Tabs.Panel>
        ))}
      </div>
      <p className="text-muted-foreground mt-3 px-1 text-sm text-pretty">
        {hint}{" "}
        <a
          className="text-fg decoration-line-strong hover:decoration-fg underline underline-offset-4 transition-colors"
          href={`${SITE_URL}/${script}`}
          rel="noreferrer"
          target="_blank"
        >
          Read the script
        </a>
      </p>
    </Tabs.Root>
  );
};
