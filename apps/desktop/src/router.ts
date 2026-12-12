import type { LoadedClerk } from "@clerk/shared/types";
import { createRouter } from "@tanstack/react-router";

import { routeTree } from "@/routeTree.gen";

/** What every route sees in `beforeLoad`. `App` passes the Clerk instance, so it is always current. */
interface RouterContext {
  auth: Pick<LoadedClerk, "organization" | "session">;
}

const router = createRouter({
  context: {
    auth: { organization: null, session: null },
  } satisfies RouterContext,
  defaultPreload: "intent",
  routeTree,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export { router };
export type { RouterContext };
