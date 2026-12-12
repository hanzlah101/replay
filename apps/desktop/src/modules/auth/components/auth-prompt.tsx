import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

/** The line under an auth form that leads to another auth screen. */
export const AuthPrompt = ({
  prompt,
  to,
  children,
}: {
  prompt: string;
  to: "/sign-in" | "/sign-up";
  children: ReactNode;
}) => (
  <p className="text-muted-foreground text-center text-sm">
    {prompt}{" "}
    <Button variant="link" nativeButton={false} render={<Link to={to} />}>
      {children}
    </Button>
  </p>
);
