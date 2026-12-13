import { Tabs } from "@base-ui/react/tabs";
import { AnimatePresence, motion } from "motion/react";
import { useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { CheckIcon, CopyIcon } from "@/modules/landing/components/icons";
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
    name: "Linux",
    script: "install.sh",
  },
  macos: {
    command: UNIX_INSTALL_COMMAND,
    hint: "Paste it into Terminal. It installs Replay in Applications and opens it.",
    name: "macOS",
    script: "install.sh",
  },
  windows: {
    command: WINDOWS_INSTALL_COMMAND,
    hint: "Paste it into PowerShell. It downloads the installer and opens it.",
    name: "Windows",
    script: "install.ps1",
  },
} as const satisfies Record<
  Os,
  { command: string; hint: string; name: string; script: string }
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

  return (
    <Tabs.Root
      className="w-full max-w-xl text-left"
      id={id}
      onValueChange={(value) => {
        setChosenOs(OS_ORDER.find((option) => option === value) ?? null);
      }}
      value={os}
    >
      <Tabs.List
        aria-label="Your operating system"
        className="relative z-0 mb-3 flex gap-1"
      >
        {OS_ORDER.map((option) => (
          <Tabs.Tab
            className="text-muted-foreground hover:text-fg data-active:text-fg focus-visible:ring-ring/40 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3"
            key={option}
            value={option}
          >
            {PLATFORMS[option].name}
          </Tabs.Tab>
        ))}
        <Tabs.Indicator
          className="ring-line bg-fg/6 absolute top-(--active-tab-top) left-(--active-tab-left) -z-10 h-(--active-tab-height) w-(--active-tab-width) rounded-lg ring-1 transition-all duration-300 ease-out ring-inset motion-reduce:transition-none"
          renderBeforeHydration
        />
      </Tabs.List>
      {OS_ORDER.map((option) => {
        const { command, hint, script } = PLATFORMS[option];
        return (
          <Tabs.Panel key={option} value={option}>
            <div className="surface flex h-14 items-center gap-3 rounded-2xl pr-2 pl-5">
              <span
                aria-hidden
                className="text-faint font-mono text-sm select-none"
              >
                {option === "windows" ? ">" : "$"}
              </span>
              <code className="no-scrollbar text-fg min-w-0 flex-1 overflow-x-auto [mask-image:linear-gradient(to_right,black_85%,transparent)] font-mono text-sm whitespace-nowrap">
                {command}
              </code>
              <CopyButton text={command} />
            </div>
            <p className="text-muted-foreground mt-3 text-sm text-pretty">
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
          </Tabs.Panel>
        );
      })}
    </Tabs.Root>
  );
};
