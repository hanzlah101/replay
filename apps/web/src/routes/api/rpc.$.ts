import { createFileRoute } from "@tanstack/react-router";

import { rpcHandler } from "@/server/handler";

const handle = async ({ request }: { request: Request }) => {
  const { response } = await rpcHandler.handle(request, {
    context: { request },
    prefix: "/api/rpc",
  });
  return response ?? new Response("Not found", { status: 404 });
};

export const Route = createFileRoute("/api/rpc/$")({
  server: { handlers: { ANY: handle } },
});
