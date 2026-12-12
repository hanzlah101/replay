import { createFileRoute } from "@tanstack/react-router";

import { requireOrganization } from "@/modules/auth/lib/guards";
import { AppLayout } from "@/modules/common/components/app-layout";

export const Route = createFileRoute("/(app)")({
  beforeLoad: requireOrganization,
  component: AppLayout,
});
