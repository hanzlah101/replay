import { Outlet, createRootRouteWithContext } from "@tanstack/react-router";

import { requireSetup } from "@/modules/onboarding/lib/guards";
import type { RouterContext } from "@/router";

export const Route = createRootRouteWithContext<RouterContext>()({
  beforeLoad: requireSetup,
  component: Outlet,
});
