import { ClerkProvider } from "@clerk/react";
import { shadcn } from "@clerk/ui/themes";
import { Suspense, use } from "react";
import type { ReactNode } from "react";
import { initClerk } from "tauri-plugin-clerk";

import { Splash } from "@/modules/common/components/splash";
import { router } from "@/router";

// Load Clerk once, outside React. `tauri-plugin-clerk` routes its requests
// through Rust, because webview cookies don't work on the tauri:// origin.
const loadClerk = async () => {
  try {
    return { clerk: await initClerk({ telemetry: false }) };
  } catch (error) {
    console.error("Clerk failed to load.", error);
    return { error: error instanceof Error ? error.message : String(error) };
  }
};
const clerkPromise = loadClerk();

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
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      afterSignOutUrl="/sign-in"
      taskUrls={{ "choose-organization": "/create-organization" }}
      routerPush={async (to) => {
        await router.navigate({ href: to });
      }}
      routerReplace={async (to) => {
        await router.navigate({ href: to, replace: true });
      }}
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
