import { createFileRoute } from "@tanstack/react-router";

import { requireFirstRun } from "@/modules/onboarding/lib/guards";
import { WelcomePage } from "@/modules/onboarding/pages/welcome-page";

export const Route = createFileRoute("/welcome")({
  beforeLoad: requireFirstRun,
  component: WelcomePage,
});
