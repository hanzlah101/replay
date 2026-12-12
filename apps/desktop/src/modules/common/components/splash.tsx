import type { ReactNode } from "react";

import logoTile from "@/assets/logo-tile.svg";

/** The centered logo shown while the app starts, with an optional message under it. */
export const Splash = ({ children }: { children?: ReactNode }) => (
  <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-8">
    <img src={logoTile} alt="Replay" className="size-20" />
    {children}
  </main>
);
