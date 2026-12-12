import { ClerkProvider } from "@clerk/react";
import { shadcn } from "@clerk/ui/themes";
import { Suspense, use } from "react";
import type { ReactNode } from "react";

import { CLERK_ROUTING, clerkPromise } from "@/modules/auth/lib/clerk";
import { Splash } from "@/modules/common/components/splash";

const LoadedClerkProvider = ({ children }: { children: ReactNode }) => {
  const { clerk, error } = use(clerkPromise);
  if (!clerk) {
    return (
      <Splash>
        <div role="alert" className="max-w-sm space-y-2 text-center text-sm">
          <p className="text-muted-foreground">
            Replay couldn&rsquo;t connect to Clerk to sign you in. Check your
            internet connection, then restart Replay.
          </p>
          {error === undefined ? null : (
            <p className="text-muted-foreground font-mono text-xs break-words">
              {error}
            </p>
          )}
        </div>
      </Splash>
    );
  }

  return (
    <ClerkProvider
      Clerk={clerk}
      publishableKey={clerk.publishableKey}
      appearance={{ theme: shadcn }}
      {...CLERK_ROUTING}
    >
      {children}
    </ClerkProvider>
  );
};

export const AuthProvider = ({ children }: { children: ReactNode }) => (
  <Suspense fallback={<Splash />}>
    <LoadedClerkProvider>{children}</LoadedClerkProvider>
  </Suspense>
);
