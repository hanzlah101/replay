import { useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

import { InstallCommand } from "@/modules/landing/components/install-command";
import { Logo } from "@/modules/landing/components/logo";
import { RevealGroup, RevealItem } from "@/modules/landing/components/reveal";
import { ThemedArt } from "@/modules/landing/components/themed-art";
import {
  GITHUB_URL,
  RELEASES_URL,
  SITE_URL,
} from "@/modules/landing/landing.constants";

const FOOTER_LINKS = [
  { href: GITHUB_URL, label: "GitHub" },
  { href: RELEASES_URL, label: "Releases" },
  { href: `${SITE_URL}/install.sh`, label: "Install script" },
] as const;

// The last ask, then the footer, over a dawn of cobalt light that rises as
// the page reaches its end.
export const Closing = () => {
  const closing = useRef<HTMLDivElement>(null);
  const isReduced = useReducedMotion() === true;
  const { scrollYProgress } = useScroll({
    offset: ["start end", "end end"],
    target: closing,
  });
  const rise = useTransform(
    scrollYProgress,
    [0, 1],
    isReduced ? ["0%", "0%"] : ["22%", "0%"]
  );
  const light = useTransform(scrollYProgress, [0.2, 1], [0.3, 1]);

  return (
    // `bg-ink` gives the isolated block a backdrop for the artwork to blend into.
    <div className="bg-ink relative isolate overflow-hidden" ref={closing}>
      {/* Fades and moves itself: a wrapper would cut it off from the page it blends with. */}
      <ThemedArt
        className="absolute inset-x-0 bottom-0 -z-10 mx-auto w-full max-w-[2000px] min-w-[900px] translate-y-(--rise) opacity-(--light)"
        name="cta"
        style={{ "--light": light, "--rise": rise }}
      />
      <section
        aria-labelledby="closing-title"
        className="mx-auto max-w-6xl px-4 pt-24 pb-40 sm:px-8 sm:pt-32 sm:pb-56"
      >
        <RevealGroup gap={0.1}>
          <RevealItem>
            <h2
              className="font-display-tight text-closing max-w-3xl font-bold text-balance"
              id="closing-title"
            >
              Your next meeting is already on the calendar.
            </h2>
          </RevealItem>
          <RevealItem>
            <p className="text-muted-foreground mt-6 max-w-lg text-lg text-pretty">
              Install Replay before it starts, and everyone in it walks out with
              the same notes.
            </p>
          </RevealItem>
          <RevealItem className="mt-10">
            <InstallCommand />
          </RevealItem>
        </RevealGroup>
      </section>
      <footer className="border-line mx-auto flex max-w-6xl flex-col gap-6 border-t px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Logo />
        <nav aria-label="Footer">
          <ul className="text-muted-foreground flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {FOOTER_LINKS.map(({ href, label }) => (
              <li key={label}>
                <a
                  className="hover:text-fg transition-colors"
                  href={href}
                  rel="noreferrer"
                  target="_blank"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="text-faint text-sm">
          © 2026 Replay. Made for Mac, Windows and Linux.
        </p>
      </footer>
    </div>
  );
};
