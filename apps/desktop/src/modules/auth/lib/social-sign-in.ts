import type { LoadedClerk } from "@clerk/shared/types";
import { invoke } from "@tauri-apps/api/core";

import { OAUTH_CALLBACK_URL } from "@/modules/auth/auth.constants";
import { FALLBACK_ERROR } from "@/modules/auth/lib/errors";

/** The social providers enabled on the Clerk instance. */
export type SocialStrategy =
  | "oauth_github"
  | "oauth_google"
  | "oauth_linkedin_oidc";

/**
 * Social sign-in for new and returning users. The provider's page can't load
 * in the webview, so it opens in the system browser (Clerk's native OAuth
 * flow): Rust waits for the browser to come back, and the nonce it brings lets
 * this client pick up the result. A first-time user's sign-in becomes a
 * sign-up. Resolves to the new session's ID, or `undefined` when a newer
 * attempt replaced this one.
 */
export const signInWithBrowser = async (
  clerk: LoadedClerk,
  strategy: SocialStrategy
): Promise<string | undefined> => {
  const attempt = await clerk.client.signIn.create({
    redirectUrl: OAUTH_CALLBACK_URL,
    strategy,
  });
  const url = attempt.firstFactorVerification.externalVerificationRedirectURL;
  if (url === null) {
    throw new Error(FALLBACK_ERROR);
  }

  let query: string;
  try {
    query = await invoke<string>("sign_in_with_browser", { url: url.href });
  } catch (error) {
    // `src-tauri/src/oauth.rs` ends a flow this way when a newer one starts.
    if (error === "replaced") {
      return undefined;
    }
    throw new Error(String(error), { cause: error });
  }

  const signIn = await attempt.reload({
    rotatingTokenNonce:
      new URLSearchParams(query).get("rotating_token_nonce") ?? undefined,
  });
  if (signIn.createdSessionId !== null) {
    return signIn.createdSessionId;
  }
  const verification = signIn.firstFactorVerification;
  if (verification.status === "transferable") {
    const signUp = await clerk.client.signUp.create({ transfer: true });
    if (signUp.createdSessionId !== null) {
      return signUp.createdSessionId;
    }
    throw new Error(
      "Clerk needs more details to create this account. Sign up with email instead."
    );
  }
  throw new Error(
    verification.error?.longMessage ??
      verification.error?.message ??
      "Sign-in didn't finish. Please try again."
  );
};
