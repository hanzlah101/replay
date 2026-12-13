import { RPCHandler } from "@orpc/server/fetch";

import { resumeSummaries } from "@/server/modules/meetings/meetings.summary";
import { router } from "@/server/router";

export const rpcHandler = new RPCHandler(router);

// ponytail: summaries run in this process, so the ones the last process left
// unfinished start again when this one loads the API. One API process only: a
// second would summarize them twice. Move to a job queue before scaling out.
void resumeSummaries();
