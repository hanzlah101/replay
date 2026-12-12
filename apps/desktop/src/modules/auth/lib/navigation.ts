import type { SetActiveNavigate } from "@clerk/shared/types";
import type { UseNavigateResult } from "@tanstack/react-router";

/** For `finalize()` and `setActive()`: once the new session is active, leave the auth screens. */
export const goHome =
  (navigate: UseNavigateResult<string>): SetActiveNavigate =>
  async ({ decorateUrl }) => {
    const url = decorateUrl("/");
    if (url.startsWith("http")) {
      window.location.href = url;
      return;
    }
    await navigate({ href: url, replace: true });
  };
