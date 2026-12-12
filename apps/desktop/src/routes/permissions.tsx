import { createFileRoute } from "@tanstack/react-router";

import { requireMissingPermissions } from "@/modules/onboarding/lib/guards";
import { PermissionsPage } from "@/modules/onboarding/pages/permissions-page";

export const Route = createFileRoute("/permissions")({
  beforeLoad: requireMissingPermissions,
  component: PermissionsPage,
});
