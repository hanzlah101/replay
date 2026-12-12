import { REPLAY_PLAN } from "@server/modules/billing/billing.constants";
import { redirect } from "@tanstack/react-router";

import type { RouterContext } from "@/router";

interface GuardOptions {
  context: RouterContext;
}

// `auth.session` includes a pending session: signed in, but still waiting for
// a task such as choosing an organization. `auth.isSignedIn` would not.

/** `beforeLoad` for `(auth)`: signed-out only. */
export const requireGuest = ({ context }: GuardOptions) => {
  if (context.auth.session) {
    redirect({ replace: true, throw: true, to: "/" });
  }
};

/** `beforeLoad` for `/create-organization`: any session, even one without an organization yet. */
export const requireSession = ({ context }: GuardOptions) => {
  if (!context.auth.session) {
    redirect({ replace: true, throw: true, to: "/sign-in" });
  }
};

/** `beforeLoad` for `(app)`: signed in, with an active organization. */
export const requireOrganization = ({ context }: GuardOptions) => {
  requireSession({ context });
  if (!context.auth.organization) {
    redirect({ replace: true, throw: true, to: "/create-organization" });
  }
};

/** Whether the active organization pays for Replay, from the session token's claims. */
export const isSubscribed = (auth: RouterContext["auth"]) =>
  auth.session?.checkAuthorization({ plan: REPLAY_PLAN }) === true;
