import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { orpc } from "@/modules/common/lib/orpc";
import { queryClient } from "@/modules/common/lib/query-client";

/** How often the lists check for news while a meeting is live or processing. */
const POLL_MS = 5000;

/**
 * The home page's two lists, filtered by `query`: the meetings that are live
 * or still to come, and the past ones, a page at a time. Each keeps its
 * results on screen while a new search loads, and polls while one of its
 * meetings is in progress (live, or processing its recording).
 */
export const useMeetingLists = (query: string) => {
  const upcoming = useQuery(
    orpc.meetings.upcoming.queryOptions({
      input: { query },
      placeholderData: keepPreviousData,
      refetchInterval: ({ state }) =>
        state.data?.some((meeting) => meeting.status === "live") === true
          ? POLL_MS
          : false,
    })
  );
  const past = useInfiniteQuery(
    orpc.meetings.list.infiniteOptions({
      getNextPageParam: (page) => page.nextCursor ?? undefined,
      initialPageParam: undefined as { at: Date; id: string } | undefined,
      input: (cursor) => ({ cursor, query }),
      placeholderData: keepPreviousData,
      refetchInterval: ({ state }) =>
        state.data?.pages.some((page) =>
          page.items.some((meeting) => meeting.status === "processing")
        ) === true
          ? POLL_MS
          : false,
    })
  );

  // A meeting that stops being live has become a past one: fetch those
  // again, so it shows up there without waiting for the window to refocus.
  const liveIds = upcoming.data
    ?.filter((meeting) => meeting.status === "live")
    .map((meeting) => meeting.id)
    .join(",");
  const previousLiveIds = useRef(liveIds);
  useEffect(() => {
    if (
      previousLiveIds.current !== undefined &&
      previousLiveIds.current !== liveIds
    ) {
      void queryClient.invalidateQueries({
        queryKey: orpc.meetings.list.key(),
      });
    }
    previousLiveIds.current = liveIds;
  }, [liveIds]);

  return { past, upcoming };
};
