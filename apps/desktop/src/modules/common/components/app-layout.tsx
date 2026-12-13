import { OrganizationSwitcher, UserButton, useAuth } from "@clerk/react";
import { REPLAY_PLAN } from "@server/modules/billing/billing.constants";
import { Link, Outlet } from "@tanstack/react-router";

import logoTile from "@/assets/logo-tile.svg";
import { ThemeToggle } from "@/components/theme-toggle";
import { IS_MACOS } from "@/lib/platform";
import { SubscribeDialog } from "@/modules/billing/components/subscribe-dialog";
import { useIsFullscreen } from "@/modules/common/hooks/use-is-fullscreen";
import { MeetingSearchProvider } from "@/modules/meetings/components/meeting-search-provider";
import { MeetingsView } from "@/modules/meetings/components/meetings-view";
import { useAutoStart } from "@/modules/meetings/hooks/use-auto-start";
import { useNow } from "@/modules/meetings/hooks/use-now";

/** How often the home page behind the subscribe dialog updates its clock. */
const CLOCK_MS = 60_000;

/**
 * The signed-in shell: one toolbar that is also the window's title bar, over
 * the page. On macOS the window controls float at its left, so it leaves
 * room for them (except in full screen, where macOS hides them), and dragging
 * any empty part of it moves the window. Windows and Linux keep their own
 * title bar above it. While it's open, the user's scheduled
 * meetings start by themselves at their time.
 *
 * An organization without the Replay plan sees the home page loading under
 * the subscribe dialog: the API refuses it anything, so nothing is fetched.
 */
export const AppLayout = () => {
  const isFullscreen = useIsFullscreen();
  const hasWindowControls = IS_MACOS && !isFullscreen;
  const { has, isLoaded } = useAuth();
  // While signing out, Clerk briefly has no session: not a reason to ask for
  // a subscription.
  const isSubscribed = !isLoaded || has({ plan: REPLAY_PLAN });
  const now = useNow(CLOCK_MS);

  return (
    <MeetingSearchProvider>
      <div className="flex min-h-svh flex-col">
        <header
          data-tauri-drag-region
          data-window-controls={hasWindowControls || undefined}
          className="bg-background/80 border-border/70 sticky top-0 z-40 flex h-13 shrink-0 items-center justify-between gap-4 border-b px-4 backdrop-blur-md data-window-controls:pl-23"
        >
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              aria-label="Replay, all meetings"
              className="focus-visible:ring-ring/40 rounded-lg outline-none focus-visible:ring-3"
            >
              <img src={logoTile} alt="" className="size-7" />
            </Link>
            <span aria-hidden="true" className="bg-border h-5 w-px rotate-15" />
            {/* Creating one opens our own screen. No after-select or
                after-leave URLs: with one, Clerk blanks the session while it
                navigates, and the app flashes through sign-in. `App` goes home
                and the route guards handle the rest. */}
            <OrganizationSwitcher
              hidePersonal
              createOrganizationMode="navigation"
              createOrganizationUrl="/create-organization"
              appearance={{
                elements: {
                  organizationSwitcherTrigger:
                    "hover:bg-muted focus-visible:ring-ring/40 rounded-lg px-2 py-1.5 focus-visible:ring-3",
                },
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <UserButton />
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-8 lg:px-8 lg:py-10">
          {isSubscribed ? (
            <>
              <AutoStart />
              <Outlet />
            </>
          ) : (
            <MeetingsView
              query=""
              userId={undefined}
              members={new Map()}
              now={now}
              upcoming={undefined}
              past={undefined}
              pastTotal={undefined}
              isFetchingNextPage={false}
              onEndReached={undefined}
            />
          )}
        </main>
      </div>
      {isSubscribed ? null : <SubscribeDialog />}
    </MeetingSearchProvider>
  );
};

/** Starts the user's scheduled meetings at their time; only while subscribed. */
const AutoStart = () => {
  useAutoStart();
  return null;
};
