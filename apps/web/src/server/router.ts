import { meetingsRouter } from "@/server/modules/meetings/meetings.router";

export const router = {
  meetings: meetingsRouter,
};

export type AppRouter = typeof router;
