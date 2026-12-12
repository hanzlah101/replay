import type { ClerkOptions } from "@clerk/shared/types";
import { initClerk } from "tauri-plugin-clerk";

/** Navigates in the app. The router is imported on first use: it imports every route, and some import this file. */
const navigate = async (href: string, replace: boolean) => {
  const { router } = await import("@/router");
  await router.navigate({ href, replace });
};

/**
 * Where Clerk sends the user, and how. Clerk is loaded here, before React, so
 * these must reach `initClerk`: `ClerkProvider` doesn't pass its own routing
 * options to an instance that is already loaded. Without `routerPush`, Clerk
 * navigates with `window.location`, reloading the whole app after signing out
 * or picking an organization.
 */
export const CLERK_ROUTING = {
  afterSignOutUrl: "/sign-in",
  routerPush: async (to) => {
    await navigate(to, false);
  },
  routerReplace: async (to) => {
    await navigate(to, true);
  },
  signInUrl: "/sign-in",
  signUpUrl: "/sign-up",
  taskUrls: { "choose-organization": "/create-organization" },
} satisfies ClerkOptions;

// Load Clerk once, outside React. `tauri-plugin-clerk` routes its requests
// through Rust, because webview cookies don't work on the tauri:// origin.
const loadClerk = async () => {
  try {
    return { clerk: await initClerk({ ...CLERK_ROUTING, telemetry: false }) };
  } catch (error) {
    console.error("Clerk failed to load.", error);
    return { error: error instanceof Error ? error.message : String(error) };
  }
};

/** Resolves once Clerk has loaded, with the instance or why it failed. */
export const clerkPromise = loadClerk();
