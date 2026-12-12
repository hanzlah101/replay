import { useSyncExternalStore } from "react";

import {
  getMeetingActivity,
  subscribeMeetingActivity,
} from "@/modules/meetings/lib/recorder";

/** The meeting's start or finish running in the background, or its failure. */
export const useMeetingActivity = (meetingId: string) =>
  useSyncExternalStore(subscribeMeetingActivity, () =>
    getMeetingActivity(meetingId)
  );
