import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/react";

import { Button } from "@/components/ui/button";

export const AuthControls = () => (
  <div className="flex items-center gap-2">
    <Show when="signed-out">
      <SignInButton mode="modal">
        <Button variant="outline">Sign in</Button>
      </SignInButton>
      <SignUpButton mode="modal">
        <Button>Sign up</Button>
      </SignUpButton>
    </Show>
    <Show when="signed-in">
      <UserButton />
    </Show>
  </div>
);
