import { createFileRoute } from "@tanstack/react-router";

import { AuthLayout } from "@/modules/auth/components/auth-layout";
import { requireGuest } from "@/modules/auth/lib/guards";

export const Route = createFileRoute("/(auth)")({
  beforeLoad: requireGuest,
  component: AuthLayout,
});
