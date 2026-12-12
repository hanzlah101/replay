import { OrganizationSwitcher, UserButton } from "@clerk/react";
import { Link, Outlet } from "@tanstack/react-router";

import logoTile from "@/assets/logo-tile.svg";
import { ThemeToggle } from "@/components/theme-toggle";
import { MeetingSearch } from "@/modules/meetings/components/meeting-search";
import { MeetingSearchProvider } from "@/modules/meetings/components/meeting-search-provider";

/** The signed-in shell: a sticky toolbar (logo, organization switcher, meeting search, theme toggle, account menu) over the page. */
export const AppLayout = () => (
  <MeetingSearchProvider>
    <div className="flex min-h-svh flex-col">
      <header className="bg-background/80 border-border/70 sticky top-0 z-40 border-b backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Link
              to="/"
              className="focus-visible:ring-ring/40 flex items-center gap-2 rounded-lg outline-none focus-visible:ring-3"
            >
              <img src={logoTile} alt="" className="size-7" />
              <span className="text-base font-semibold tracking-tight">
                Replay
              </span>
            </Link>
            <span aria-hidden="true" className="bg-border h-5 w-px rotate-15" />
            {/* Creating one opens our own screen; the route guards handle the rest. */}
            <OrganizationSwitcher
              hidePersonal
              createOrganizationMode="navigation"
              createOrganizationUrl="/create-organization"
              afterSelectOrganizationUrl="/"
              afterLeaveOrganizationUrl="/"
              appearance={{
                elements: {
                  organizationSwitcherTrigger:
                    "hover:bg-muted focus-visible:ring-ring/40 rounded-lg px-2 py-1.5 focus-visible:ring-3",
                },
              }}
            />
          </div>
          <div className="w-full max-w-xs">
            <MeetingSearch />
          </div>
          <div className="flex flex-1 items-center justify-end gap-2">
            <ThemeToggle />
            <span aria-hidden="true" className="bg-border mx-1 h-5 w-px" />
            <UserButton />
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-8 py-10">
        <Outlet />
      </main>
    </div>
  </MeetingSearchProvider>
);
