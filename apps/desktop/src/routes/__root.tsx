import { createRootRouteWithContext } from "@tanstack/react-router";

import { RootLayout } from "@/modules/common/components/root-layout";
import { requireSetup } from "@/modules/onboarding/lib/guards";
import type { RouterContext } from "@/router";

export const Route = createRootRouteWithContext<RouterContext>()({
  beforeLoad: requireSetup,
  component: RootLayout,
});
