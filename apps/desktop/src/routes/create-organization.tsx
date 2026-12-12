import { createFileRoute } from "@tanstack/react-router";

import { requireSession } from "@/modules/auth/lib/guards";
import { CreateOrganizationPage } from "@/modules/organizations/pages/create-organization-page";

export const Route = createFileRoute("/create-organization")({
  beforeLoad: requireSession,
  component: CreateOrganizationPage,
});
