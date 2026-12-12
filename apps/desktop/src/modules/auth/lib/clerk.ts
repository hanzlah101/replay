import { initClerk } from "tauri-plugin-clerk";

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

/** Resolves once Clerk has loaded, with the instance or why it failed. */
export const clerkPromise = loadClerk();
