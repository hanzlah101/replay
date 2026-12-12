import { createClerkClient } from "@clerk/backend";
import { ORPCError, os } from "@orpc/server";

import { env } from "@/server/env";
import { REPLAY_PLAN } from "@/server/modules/billing/billing.constants";

export const clerk = createClerkClient({
  publishableKey: env.VITE_CLERK_PUBLISHABLE_KEY,
  secretKey: env.CLERK_SECRET_KEY,
  telemetry: { disabled: true },
});

export const publicOS = os.$context<{ request: Request }>();

/**
 * Procedures for a signed-in member of an organization that pays for
 * Replay. Clients send their Clerk session token as a bearer token; Clerk
 * verifies it against the instance's keys, and its claims carry the
 * organization's plan. Everything a procedure reads or writes is scoped to
 * the token's active organization, never to one the client names.
 */
export const protectedOS = publicOS.use(async ({ context, next }) => {
  const state = await clerk.authenticateRequest(context.request, {
    acceptsToken: "session_token",
  });
  const auth = state.toAuth();
  const { orgId, userId } = auth ?? {};
  if (typeof userId !== "string") {
    throw new ORPCError("UNAUTHORIZED");
  }
  if (typeof orgId !== "string") {
    throw new ORPCError("FORBIDDEN", {
      message: "Choose an organization first.",
    });
  }
  if (auth?.has({ plan: REPLAY_PLAN }) !== true) {
    throw new ORPCError("PAYMENT_REQUIRED", {
      message: "This organization needs a Replay subscription.",
      status: 402,
    });
  }
  return await next({ context: { organizationId: orgId, userId } });
});
