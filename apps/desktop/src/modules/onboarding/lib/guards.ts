import { redirect } from "@tanstack/react-router";
import type { ParsedLocation } from "@tanstack/react-router";

import { hasOnboarded } from "@/modules/onboarding/lib/onboarding";
import {
  getPermissions,
  hasPermissions,
} from "@/modules/onboarding/lib/permissions";

const SETUP_PATHS = new Set(["/permissions", "/welcome"]);

/**
 * `beforeLoad` for the root: before anything else, a first-time user sees the
 * welcome screens, and everyone needs the recording permissions. They are
 * checked on every navigation, and `App` reruns this when the window regains
 * focus, so access revoked in System Settings sends the user back.
 */
export const requireSetup = async ({
  location,
}: {
  location: ParsedLocation;
}) => {
  if (SETUP_PATHS.has(location.pathname)) {
    return;
  }
  if (!hasOnboarded()) {
    redirect({ replace: true, throw: true, to: "/welcome" });
  }
  if (!hasPermissions(await getPermissions())) {
    redirect({ replace: true, throw: true, to: "/permissions" });
  }
};

/** `beforeLoad` for `/welcome`: first run only. */
export const requireFirstRun = () => {
  if (hasOnboarded()) {
    redirect({ replace: true, throw: true, to: "/" });
  }
};

/** `beforeLoad` for `/permissions`: after the welcome screens, until both permissions are granted. */
export const requireMissingPermissions = async () => {
  if (!hasOnboarded()) {
    redirect({ replace: true, throw: true, to: "/welcome" });
  }
  if (hasPermissions(await getPermissions())) {
    redirect({ replace: true, throw: true, to: "/" });
  }
};
