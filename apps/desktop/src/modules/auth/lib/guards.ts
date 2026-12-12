import { redirect } from "@tanstack/react-router";

import type { RouterContext } from "@/router";

interface GuardOptions {
  context: RouterContext;
}

/** `beforeLoad` for `(auth)`: signed-out only. */
export const requireGuest = ({ context }: GuardOptions) => {
  if (context.auth.isSignedIn) {
    redirect({ replace: true, throw: true, to: "/" });
  }
};

/** `beforeLoad` for `(app)`: signed-in only. */
export const requireUser = ({ context }: GuardOptions) => {
  if (!context.auth.isSignedIn) {
    redirect({ replace: true, throw: true, to: "/sign-in" });
  }
};
