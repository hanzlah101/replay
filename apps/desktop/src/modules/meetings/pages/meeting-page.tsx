import { useUser } from "@clerk/react";
import { CloudOffIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { orpc } from "@/modules/common/lib/orpc";
import {
  BackLink,
  MEETING_COLUMNS,
  MeetingView,
} from "@/modules/meetings/components/meeting-view";
import { useOrganizationMembers } from "@/modules/meetings/hooks/use-organization-members";
import {
  getRecordingState,
  recordingStateKey,
} from "@/modules/meetings/lib/recorder";
import type { RecordingState } from "@/modules/meetings/lib/recorder";

/** How often a meeting that's live or processing checks for news. */
const POLL_MS = 3000;

/**
 * One meeting. Loads it (and polls while it's live or processing), then
 * hands it to `MeetingView`; until then a skeleton of that page, or the
 * reason it couldn't be loaded.
 */
export const MeetingPage = ({ meetingId }: { meetingId: string }) => {
  const { user } = useUser();
  const { members, isLoading: isLoadingMembers } = useOrganizationMembers();
  const {
    data: meeting,
    error,
    refetch,
    isRefetching,
  } = useQuery(
    orpc.meetings.get.queryOptions({
      input: { id: meetingId },
      refetchInterval: (query) =>
        query.state.data?.status === "live" ||
        query.state.data?.status === "processing"
          ? POLL_MS
          : false,
    })
  );
  const { data: recordingState } = useQuery({
    queryFn: async (): Promise<RecordingState> =>
      await getRecordingState(meetingId),
    queryKey: recordingStateKey(meetingId),
  });

  if (error) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HugeiconsIcon icon={CloudOffIcon} />
          </EmptyMedia>
          <EmptyTitle>Couldn&rsquo;t load this meeting</EmptyTitle>
          <EmptyDescription>{error.message}</EmptyDescription>
        </EmptyHeader>
        <div className="flex gap-2">
          <Button
            variant="outline"
            render={<Link to="/" />}
            nativeButton={false}
          >
            All meetings
          </Button>
          <Button
            variant="outline"
            loading={isRefetching}
            onClick={() => {
              void refetch();
            }}
          >
            Try again
          </Button>
        </div>
      </Empty>
    );
  }

  if (meeting === undefined) {
    return (
      <div aria-busy className="flex w-full flex-col gap-8">
        <BackLink />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-3.5 w-72" />
        </div>
        <Skeleton shape="card" className="h-20 w-full" />
        <div className={MEETING_COLUMNS}>
          <div className="flex flex-col gap-3">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-11/12" />
            <Skeleton className="h-3.5 w-2/3" />
          </div>
          <div className="flex flex-col gap-3">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-3 w-32" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <MeetingView
      meeting={meeting}
      isHost={meeting.createdBy === user?.id}
      recordingState={recordingState}
      members={members}
      isLoadingMembers={isLoadingMembers}
      isReloading={isRefetching}
      onReload={async () => {
        const { data } = await refetch();
        return data;
      }}
    />
  );
};
