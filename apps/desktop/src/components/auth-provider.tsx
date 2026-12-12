import { ClerkProvider } from "@clerk/react";
import { shadcn } from "@clerk/ui/themes";
import { Suspense, use } from "react";
import type { ReactNode } from "react";
import { initClerk } from "tauri-plugin-clerk";

import { Spinner } from "@/components/ui/spinner";

// Load Clerk once, outside React. `tauri-plugin-clerk` routes its requests
// through Rust, because webview cookies don't work on the tauri:// origin.
const loadClerk = async () => {
  try {
    return await initClerk({ telemetry: false });
  } catch (error) {
    console.error("Clerk failed to load.", error);
    return null;
  }
};
const clerk = loadClerk();

const LoadedClerkProvider = ({ children }: { children: ReactNode }) => {
  const instance = use(clerk);
  if (!instance) {
    return (
      <main className="flex min-h-svh items-center justify-center p-8">
        <p
          role="alert"
          className="text-muted-foreground max-w-sm text-center text-sm"
        >
          Replay couldn&rsquo;t connect to Clerk to sign you in. Check your
          internet connection, then restart Replay.
        </p>
      </main>
    );
  }

  return (
    <ClerkProvider
      Clerk={instance}
      publishableKey={instance.publishableKey}
      appearance={{ theme: shadcn }}
    >
      {children}
    </ClerkProvider>
  );
};

export const AuthProvider = ({ children }: { children: ReactNode }) => (
  <Suspense
    fallback={
      <main className="flex min-h-svh items-center justify-center">
        <Spinner className="size-6" />
      </main>
    }
  >
    <LoadedClerkProvider>{children}</LoadedClerkProvider>
  </Suspense>
);
