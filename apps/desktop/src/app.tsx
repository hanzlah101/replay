import { useClerk } from "@clerk/react";
import { RouterProvider } from "@tanstack/react-router";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect } from "react";

import { isSubscribed } from "@/modules/auth/lib/guards";
import { queryClient } from "@/modules/common/lib/query-client";
import { router } from "@/router";

export const App = () => {
  const clerk = useClerk();

  // Route guards read the session, its organization and the organization's
  // plan live; rerun them when any changes outside a navigation, such as
  // signing out, leaving an organization or a subscription starting or
  // ending. Clerk emits on every resource update, so compare. `session`
  // includes one still waiting for an organization. Cached data belongs to
  // the previous user or organization: drop it once the guards have run, so
  // a screen that's being left doesn't blank out first.
  useEffect(() => {
    let current: string | undefined;
    return clerk.addListener(({ organization, session }) => {
      const next = `${session?.id ?? ""}/${organization?.id ?? ""}/${isSubscribed(clerk)}`;
      if (next !== current) {
        current = next;
        void (async () => {
          await router.invalidate();
          queryClient.clear();
        })();
      }
    });
  }, [clerk]);

  // Recording permissions change in System Settings, outside the app: recheck
  // them (in the root guard) whenever the window comes back into focus.
  useEffect(() => {
    const unlisten = getCurrentWindow().onFocusChanged(
      ({ payload: isFocused }) => {
        if (isFocused) {
          void router.invalidate();
        }
      }
    );
    return () => {
      void (async () => {
        (await unlisten)();
      })();
    };
  }, []);

  return <RouterProvider router={router} context={{ auth: clerk }} />;
};
