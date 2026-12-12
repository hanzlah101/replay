import { useClerk } from "@clerk/react";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { GithubIcon, GoogleIcon, LinkedinIcon } from "@/components/brand-icons";
import { Button } from "@/components/ui/button";
import { FieldSeparator, FormAlert } from "@/components/ui/field";
import { formErrors, goHome, signInWithBrowser } from "@/lib/clerk";
import type { SocialStrategy } from "@/lib/clerk";

const providers = [
  { Icon: GoogleIcon, label: "Google", strategy: "oauth_google" },
  { Icon: GithubIcon, label: "GitHub", strategy: "oauth_github" },
  { Icon: LinkedinIcon, label: "LinkedIn", strategy: "oauth_linkedin_oidc" },
] as const;

/**
 * Google, GitHub and LinkedIn buttons, for sign-in and sign-up alike: Clerk
 * signs a returning user in and creates an account for a new one. Each opens
 * the provider in the system browser; picking another while one is pending
 * replaces it.
 */
export const SocialSignIn = () => {
  const clerk = useClerk();
  const navigate = useNavigate();
  const [pending, setPending] = useState<SocialStrategy>();
  const [error, setError] = useState<string>();

  const continueWith = async (strategy: SocialStrategy) => {
    setPending(strategy);
    setError(undefined);
    try {
      const session = await signInWithBrowser(clerk, strategy);
      if (session === undefined) {
        // A newer attempt took over and owns the pending state now.
        return;
      }
      await clerk.setActive({ navigate: goHome(navigate), session });
    } catch (error_) {
      setError(formErrors({ error: error_ })?.form);
    }
    setPending(undefined);
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="grid grid-cols-3 gap-3">
          {providers.map(({ Icon, label, strategy }) => (
            <Button
              key={strategy}
              variant="outline"
              size="xl"
              aria-label={`Continue with ${label}`}
              loading={pending === strategy}
              onClick={() => {
                void continueWith(strategy);
              }}
            >
              <Icon data-icon="inline-start" />
              {label}
            </Button>
          ))}
        </div>
        <FormAlert message={error} margin="0.75rem" />
      </div>
      <FieldSeparator>or</FieldSeparator>
    </div>
  );
};
