import { OrganizationSwitcher, UserButton } from "@clerk/react";
import { Outlet } from "@tanstack/react-router";

import logoTile from "@/assets/logo-tile.svg";
import { ThemeToggle } from "@/components/theme-toggle";

/** The signed-in shell: a header with the logo, organization switcher, theme toggle and account menu. */
export const AppLayout = () => (
  <main className="mx-auto flex min-h-svh max-w-6xl flex-col gap-10 px-8 py-10">
    <header className="flex items-center justify-between gap-6">
      <div className="flex items-center gap-2.5">
        <img src={logoTile} alt="" className="size-8" />
        <span className="text-lg font-semibold tracking-tight">Replay</span>
        <span aria-hidden="true" className="text-border ml-1 text-xl">
          /
        </span>
        {/* Creating one opens our own screen; the route guards handle the rest. */}
        <OrganizationSwitcher
          hidePersonal
          createOrganizationMode="navigation"
          createOrganizationUrl="/create-organization"
          afterSelectOrganizationUrl="/"
          afterLeaveOrganizationUrl="/"
        />
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <UserButton />
      </div>
    </header>
    <Outlet />
  </main>
);
