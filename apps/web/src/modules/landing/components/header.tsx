import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { GitHubIcon } from "@/modules/landing/components/icons";
import { Logo } from "@/modules/landing/components/logo";
import { ThemeToggle } from "@/modules/landing/components/theme-toggle";
import { GITHUB_URL } from "@/modules/landing/landing.constants";

const NAV = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#privacy", label: "Privacy" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
] as const;

// The bar is clear over the hero and frosts once the page scrolls under it.
const SCROLLED_PX = 8;

const Nav = () => {
  const [hovered, setHovered] = useState<string | null>(null);
  return (
    <nav aria-label="Sections" className="hidden flex-1 md:block">
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- leaving the list only hides the hover pill; the links stay the interactive elements */}
      <ul
        className="flex items-center gap-0.5"
        onMouseLeave={() => {
          setHovered(null);
        }}
      >
        {NAV.map(({ href, label }) => (
          <li key={href}>
            <a
              className="text-muted-foreground hover:text-fg relative isolate block rounded-lg px-3 py-2 text-sm transition-colors duration-200"
              href={href}
              onMouseEnter={() => {
                setHovered(href);
              }}
            >
              {/* One pill that glides to whichever link the pointer is on. */}
              {hovered === href ? (
                <motion.span
                  className="bg-fg/6 absolute inset-0 -z-10 rounded-lg"
                  layoutId="nav-hover"
                  transition={{ bounce: 0, duration: 0.3, type: "spring" }}
                />
              ) : null}
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export const Header = () => {
  const { scrollY } = useScroll();
  const [isScrolled, setIsScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => {
    setIsScrolled(y > SCROLLED_PX);
  });

  return (
    <header
      className="data-scrolled:border-line data-scrolled:bg-ink/75 sticky top-0 z-40 border-b border-transparent transition-colors duration-300 ease-out data-scrolled:backdrop-blur-xl"
      data-scrolled={isScrolled ? "" : undefined}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-8">
        <a aria-label="Replay home" className="rounded-md" href="#top">
          <Logo />
        </a>
        <Nav />
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <a
            aria-label="Replay on GitHub"
            className={buttonVariants({ size: "icon-xl", variant: "ghost" })}
            href={GITHUB_URL}
            rel="noreferrer"
            target="_blank"
          >
            <GitHubIcon className="size-5" />
          </a>
          <a
            className={buttonVariants({ className: "ml-1", size: "lg" })}
            href="#install"
          >
            Install
          </a>
        </div>
      </div>
    </header>
  );
};
