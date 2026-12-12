import { createFileRoute } from "@tanstack/react-router";

import { SignUpPage } from "@/modules/auth/pages/sign-up-page";

export const Route = createFileRoute("/(auth)/sign-up")({
  component: SignUpPage,
});
