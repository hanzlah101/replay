import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { CheckIcon, CopyIcon } from "@/modules/landing/components/icons";
import { INSTALL_COMMAND, SITE_URL } from "@/modules/landing/landing.constants";

const COPIED_MS = 2000;

const CopyButton = () => {
  const [isCopied, setIsCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_COMMAND);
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

// The one way in: a Terminal command that installs the latest release.
export const InstallCommand = ({ id }: { id?: string }) => (
  <div className="w-full max-w-xl" id={id}>
    <div className="surface flex h-14 items-center gap-3 rounded-2xl pr-2 pl-5 text-left">
      <span aria-hidden className="text-faint font-mono text-sm select-none">
        $
      </span>
      <code className="no-scrollbar text-fg min-w-0 flex-1 overflow-x-auto [mask-image:linear-gradient(to_right,black_85%,transparent)] font-mono text-sm whitespace-nowrap">
        {INSTALL_COMMAND}
      </code>
      <CopyButton />
    </div>
    <p className="text-muted-foreground mt-3 text-sm text-pretty">
      Paste it into Terminal. It installs Replay in Applications and opens it.
      Needs macOS 15 or later on Apple silicon.{" "}
      <a
        className="text-fg decoration-line-strong hover:decoration-fg underline underline-offset-4 transition-colors"
        href={`${SITE_URL}/install.sh`}
        rel="noreferrer"
        target="_blank"
      >
        Read the script
      </a>
    </p>
  </div>
);
