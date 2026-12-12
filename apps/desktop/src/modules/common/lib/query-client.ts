import { ORPCError } from "@orpc/client";
import { QueryClient } from "@tanstack/react-query";

const MAX_RETRIES = 3;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // A rejected request (signed out, no organization, bad input) won't
      // fix itself; retry only server and network failures.
      retry: (failureCount, error) =>
        !(error instanceof ORPCError && error.status < 500) &&
        failureCount < MAX_RETRIES,
    },
  },
});
