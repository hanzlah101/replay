import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { RouterClient } from "@orpc/server";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import type { AppRouter } from "@server/router";
import { fetch } from "@tauri-apps/plugin-http";

import { clerkPromise } from "@/modules/auth/lib/clerk";

/** The web app that serves the API (apps/web). */
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

const link = new RPCLink({
  // Through Rust (tauri-plugin-http), like Clerk's own requests: no CORS,
  // and capabilities/default.json lists the hosts it may reach.
  fetch: async (request, init) => await fetch(request, init),
  // The server scopes every call to the session's active organization.
  headers: async () => {
    const { clerk } = await clerkPromise;
    const token = await clerk?.session?.getToken();
    return typeof token === "string"
      ? { authorization: `Bearer ${token}` }
      : {};
  },
  url: `${API_URL}/api/rpc`,
});

export const api: RouterClient<AppRouter> = createORPCClient(link);

export const orpc = createTanstackQueryUtils(api);
