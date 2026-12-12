import { buttonVariants } from "@/components/ui/button";
import { GitHubIcon } from "@/modules/landing/components/icons";
import { Logo } from "@/modules/landing/components/logo";
import { GITHUB_URL } from "@/modules/landing/landing.constants";

const NAV = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#privacy", label: "Privacy" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
] as const;

export const Header = () => (
  <header className="border-line bg-ink/75 sticky top-0 z-40 border-b backdrop-blur-xl">
    <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-8">
      <a aria-label="Replay home" className="rounded-md" href="#top">
        <Logo />
      </a>
      <nav aria-label="Sections" className="hidden flex-1 md:block">
        <ul className="flex items-center gap-1">
          {NAV.map(({ href, label }) => (
            <li key={href}>
              <a
                className="text-muted-foreground hover:text-fg rounded-md px-3 py-2 text-sm transition-colors"
                href={href}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <a
          aria-label="Replay on GitHub"
          className={buttonVariants({ size: "icon-xl", variant: "ghost" })}
          href={GITHUB_URL}
          rel="noreferrer"
          target="_blank"
        >
          <GitHubIcon className="size-5" />
        </a>
        <a className={buttonVariants({ size: "lg" })} href="#install">
          Install
        </a>
      </div>
    </div>
  </header>
);
