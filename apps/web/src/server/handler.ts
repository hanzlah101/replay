import { RPCHandler } from "@orpc/server/fetch";

import { router } from "@/server/router";

export const rpcHandler = new RPCHandler(router);
