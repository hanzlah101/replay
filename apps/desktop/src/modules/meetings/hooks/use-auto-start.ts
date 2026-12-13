import { useAuth } from "@clerk/react";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { toastManager } from "@/components/ui/toast";
import { orpc } from "@/modules/common/lib/orpc";
import {
  getMeetingActivity,
  startMeeting,
} from "@/modules/meetings/lib/recorder";
import { AUTO_START_GRACE_MS } from "@/modules/meetings/meetings.constants";

/** How often it checks for meetings scheduled elsewhere (another device, a teammate's edit). */
const REFRESH_MS = 60_000;

/**
 * Starts the signed-in user's scheduled meetings on this computer at their time,
 * as if they'd pressed Start: it records, marks the meeting live and says so
 * in a toast. Only while the app is open, at most `AUTO_START_GRACE_MS` late,
 * one meeting at a time, and never again after a start failed (the meeting
 * page shows why, and Start retries).
 */
export const useAutoStart = () => {
  const { userId } = useAuth();
  // The home page's unfiltered upcoming list, so both share one cache.
  const { data } = useQuery(
    orpc.meetings.upcoming.queryOptions({
      input: { query: "" },
      refetchInterval: REFRESH_MS,
    })
  );

  useEffect(() => {
    const mine = data?.filter((meeting) => meeting.createdBy === userId) ?? [];
    const isDue = (scheduledFor: Date) =>
      Date.now() - scheduledFor.getTime() <= AUTO_START_GRACE_MS;
    // The list is soonest first. Nothing starts while one is live.
    const next = mine.some((meeting) => meeting.status === "live")
      ? undefined
      : mine.find(
          (meeting) =>
            meeting.status === "scheduled" &&
            isDue(meeting.scheduledFor) &&
            getMeetingActivity(meeting.id) === undefined
        );
    const timer =
      next &&
      setTimeout(
        () => {
          // A sleeping computer fires this late; past the grace period, leave it.
          if (!isDue(next.scheduledFor)) {
            return;
          }
          toastManager.add({
            description: "Replay is recording it on this computer.",
            title: `“${next.title}” started`,
          });
          void startMeeting(next.id);
        },
        Math.max(0, next.scheduledFor.getTime() - Date.now())
      );
    return () => {
      clearTimeout(timer);
    };
  }, [data, userId]);
};
