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
  // signing out, switching or leaving an organization, or a subscription
  // starting or ending. Clerk emits on every resource update, so compare.
  // `session` includes one still waiting for an organization; `undefined`
  // means Clerk is between two states, so wait for the next. Cached data
  // belongs to the previous user or organization: reset it, so lists show
  // their skeletons while the new ones load (clearing would keep the old
  // results on screen as placeholders). A meeting page belongs to the old
  // organization: go home first.
  useEffect(() => {
    let current: string | undefined;
    let organizationId: string | undefined;
    return clerk.addListener(({ organization, session }) => {
      if (session === undefined) {
        return;
      }
      const next = `${session?.id ?? ""}/${organization?.id ?? ""}/${isSubscribed(clerk)}`;
      if (next === current) {
        return;
      }
      const isSwitch =
        organizationId !== undefined &&
        organization?.id !== undefined &&
        organization.id !== organizationId;
      current = next;
      organizationId = organization?.id;
      if (isSwitch) {
        void router.navigate({ replace: true, to: "/" });
      }
      void router.invalidate();
      void queryClient.resetQueries();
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
