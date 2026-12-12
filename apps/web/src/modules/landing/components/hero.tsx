import type { ReactNode } from "react";

import { InstallCommand } from "@/modules/landing/components/install-command";
import { MeetingDemo } from "@/modules/landing/components/meeting-demo";

// The page's one load sequence: each block rises out of a blur in turn.
const Reveal = ({
  children,
  delay,
}: {
  children: ReactNode;
  delay: number;
}) => (
  <div
    className="animate-rise motion-reduce:animate-none"
    style={{ "--delay": `${delay}ms` }}
  >
    {children}
  </div>
);

export const Hero = () => (
  <section className="relative isolate overflow-hidden" id="top">
    <img
      alt=""
      aria-hidden
      className="fade-edges pointer-events-none absolute inset-x-0 top-144 -z-10 mx-auto w-full max-w-[1800px] mix-blend-screen select-none lg:top-52"
      decoding="async"
      fetchPriority="high"
      height={1350}
      sizes="100vw"
      src="/images/hero-glow.webp"
      srcSet="/images/hero-glow-1200.webp 1200w, /images/hero-glow.webp 2400w"
      width={2400}
    />
    <div className="mx-auto max-w-6xl px-4 pt-16 sm:px-8 sm:pt-24 lg:pt-28">
      <Reveal delay={0}>
        <h1 className="font-display-tight text-hero text-fg max-w-4xl font-bold text-balance">
          Every meeting, to go.
        </h1>
      </Reveal>
      <Reveal delay={120}>
        <p className="text-muted-foreground mt-7 max-w-[34rem] text-lg leading-relaxed text-pretty sm:text-xl">
          Replay records the call from your own Mac, so no bot joins. Everyone
          you invited gets the recording, the notes, the decisions and who owes
          what, even if they missed it.
        </p>
      </Reveal>
      <Reveal delay={220}>
        <div className="mt-10">
          <InstallCommand id="install" />
        </div>
      </Reveal>
    </div>
    <div className="mx-auto mt-16 max-w-6xl px-4 pb-24 sm:mt-24 sm:px-8 sm:pb-32">
      <Reveal delay={360}>
        <MeetingDemo />
      </Reveal>
    </div>
  </section>
);
