import { InstallCommand } from "@/modules/landing/components/install-command";
import { Logo } from "@/modules/landing/components/logo";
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

// The last ask, then the footer, over a slow dawn of cobalt light.
export const Closing = () => (
  <div className="relative isolate overflow-hidden">
    <img
      alt=""
      aria-hidden
      className="fade-edges pointer-events-none absolute inset-x-0 bottom-0 -z-10 mx-auto w-full max-w-[2000px] min-w-[900px] mix-blend-screen select-none"
      decoding="async"
      height={1200}
      loading="lazy"
      sizes="100vw"
      src="/images/cta-glow.webp"
      srcSet="/images/cta-glow-1200.webp 1200w, /images/cta-glow.webp 2400w"
      width={2400}
    />
    <section
      aria-labelledby="closing-title"
      className="mx-auto max-w-6xl px-4 pt-24 pb-40 sm:px-8 sm:pt-32 sm:pb-56"
    >
      <h2
        className="font-display-tight text-closing max-w-3xl font-bold text-balance"
        id="closing-title"
      >
        Your next meeting is already on the calendar.
      </h2>
      <p className="text-muted-foreground mt-6 max-w-lg text-lg text-pretty">
        Install Replay before it starts, and everyone in it walks out with the
        same notes.
      </p>
      <div className="mt-10">
        <InstallCommand />
      </div>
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
      <p className="text-faint text-sm">© 2026 Replay. Made for Macs.</p>
    </footer>
  </div>
);
