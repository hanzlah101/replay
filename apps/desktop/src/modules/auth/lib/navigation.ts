import type { SetActiveNavigate } from "@clerk/shared/types";
import type { UseNavigateResult } from "@tanstack/react-router";

/**
 * For `finalize()` and `setActive()`: once the new session is active, leave
 * the auth screens. A session that still needs an organization goes to that
 * step first.
 */
export const goHome =
  (navigate: UseNavigateResult<string>): SetActiveNavigate =>
  async ({ decorateUrl, session }) => {
    const url = decorateUrl(
      session.currentTask?.key === "choose-organization"
        ? "/create-organization"
        : "/"
    );
    if (url.startsWith("http")) {
      window.location.href = url;
      return;
    }
    await navigate({ href: url, replace: true });
  };
