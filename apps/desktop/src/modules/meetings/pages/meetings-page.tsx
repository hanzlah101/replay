import { useUser } from "@clerk/react";
import { CloudOffIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { MeetingsView } from "@/modules/meetings/components/meetings-view";
import { useMeetingLists } from "@/modules/meetings/hooks/use-meeting-lists";
import { useMeetingSearch } from "@/modules/meetings/hooks/use-meeting-search";
import { useNow } from "@/modules/meetings/hooks/use-now";
import { useOrganizationMembers } from "@/modules/meetings/hooks/use-organization-members";

/** How often "in 12 minutes" and "Today" are brought up to date. */
const CLOCK_MS = 60_000;

/**
 * Home. Loads the active organization's meetings for the current search and
 * hands them to `MeetingsView`, or says the server couldn't be reached.
 */
export const MeetingsPage = () => {
  const { query, setValue } = useMeetingSearch();
  const { user } = useUser();
  const { members } = useOrganizationMembers();
  const now = useNow(CLOCK_MS);
  const { past, upcoming } = useMeetingLists(query);

  const error = upcoming.error ?? past.error;
  if (error) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HugeiconsIcon icon={CloudOffIcon} />
          </EmptyMedia>
          <EmptyTitle>Couldn&rsquo;t load meetings</EmptyTitle>
          <EmptyDescription>
            Replay couldn&rsquo;t reach its server. Check your connection, then
            try again.
          </EmptyDescription>
          <p className="text-muted-foreground font-mono text-xs break-words">
            {error.message}
          </p>
        </EmptyHeader>
        <Button
          variant="outline"
          loading={upcoming.isRefetching || past.isRefetching}
          onClick={() => {
            void upcoming.refetch();
            void past.refetch();
          }}
        >
          Try again
        </Button>
      </Empty>
    );
  }

  return (
    <MeetingsView
      query={query}
      onClearSearch={() => {
        setValue("");
      }}
      userId={user?.id}
      members={new Map(members.map((member) => [member.id, member]))}
      now={now}
      upcoming={upcoming.data}
      past={past.data?.pages.flatMap((page) => page.items)}
      // The latest page's count: it includes meetings that ended since the first.
      pastTotal={past.data?.pages.at(-1)?.total}
      isFetchingNextPage={past.isFetchingNextPage}
      onEndReached={
        past.hasNextPage
          ? () => {
              void past.fetchNextPage();
            }
          : undefined
      }
    />
  );
};
