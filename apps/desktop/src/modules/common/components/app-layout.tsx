import { UserButton } from "@clerk/react";
import { Outlet } from "@tanstack/react-router";

import logoTile from "@/assets/logo-tile.svg";
import { ThemeToggle } from "@/components/theme-toggle";

/** The signed-in shell: a header with the logo, theme toggle and account menu. */
export const AppLayout = () => (
  <main className="mx-auto flex min-h-svh max-w-6xl flex-col gap-10 px-8 py-10">
    <header className="flex items-center justify-between gap-6">
      <div className="flex items-center gap-2.5">
        <img src={logoTile} alt="" className="size-8" />
        <span className="text-lg font-semibold tracking-tight">Replay</span>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <UserButton />
      </div>
    </header>
    <Outlet />
  </main>
);
