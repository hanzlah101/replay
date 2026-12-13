import { RPCHandler } from "@orpc/server/fetch";

import { resumeSummaries } from "@/server/modules/meetings/meetings.summary";
import { router } from "@/server/router";

const rpcHandler = new RPCHandler(router);

/** Answers a request under /api/rpc. */
export const handleRpc = async (request: Request) => {
  // ponytail: summaries run in this process, so the ones the last process
  // left unfinished start again once this one serves the API. One API process
  // only: a second would summarize them twice. Move to a job queue before
  // scaling out.
  void resumeSummaries();
  const { response } = await rpcHandler.handle(request, {
    context: { request },
    prefix: "/api/rpc",
  });
  return response ?? new Response("Not found", { status: 404 });
};
