import { createFileRoute } from "@tanstack/react-router";

import { requireUser } from "@/modules/auth/lib/guards";
import { AppLayout } from "@/modules/common/components/app-layout";

export const Route = createFileRoute("/(app)")({
  beforeLoad: requireUser,
  component: AppLayout,
});
