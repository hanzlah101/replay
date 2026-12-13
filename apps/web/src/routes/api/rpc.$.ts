import { createFileRoute } from "@tanstack/react-router";

import { handleRpc } from "@/server/handler";

export const Route = createFileRoute("/api/rpc/$")({
  server: {
    handlers: { ANY: async ({ request }) => await handleRpc(request) },
  },
});
