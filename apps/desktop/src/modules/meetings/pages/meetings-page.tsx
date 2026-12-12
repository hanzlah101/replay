import {
  CalendarAdd01Icon,
  CloudOffIcon,
  Mic01Icon,
  Note01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { MEETINGS_PAGE_SIZE } from "@server/modules/meetings/meetings.constants";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { TileFan } from "@/modules/common/components/tile-fan";
import { orpc } from "@/modules/common/lib/orpc";
import {
  MeetingCard,
  MeetingCardSkeleton,
} from "@/modules/meetings/components/meeting-card";
import { NewMeetingDialog } from "@/modules/meetings/components/new-meeting-dialog";
import { useMeetingSearch } from "@/modules/meetings/hooks/use-meeting-search";

/** Title widths for loading cards, cycled so a row of them reads like real titles. */
const SKELETON_WIDTHS = ["w-3/5", "w-4/5", "w-1/2", "w-2/3", "w-3/4", "w-2/5"];
/** Loading cards on the first load, before the total is known. */
const FIRST_LOAD_SKELETONS = 6;

const COUNT = new Intl.NumberFormat();

const countLabel = (total: number, query: string) => {
  const meetings = `${COUNT.format(total)} ${total === 1 ? "meeting" : "meetings"}`;
  return query === "" ? meetings : `${meetings} matching “${query}”`;
};

const MeetingsHeader = ({
  total,
  query,
}: {
  total: number | undefined;
  query: string;
}) => (
  <div className="flex items-end justify-between gap-4">
    <div className="flex min-w-0 flex-col gap-1">
      <h1 className="text-2xl font-semibold tracking-tight">Meetings</h1>
      <p className="text-muted-foreground truncate text-sm">
        {total === undefined ? (
          <Skeleton className="inline-block h-3 w-24 align-middle" />
        ) : (
          countLabel(total, query)
        )}
      </p>
    </div>
    <NewMeetingDialog />
  </div>
);

const SkeletonItems = ({ count }: { count: number }) =>
  Array.from({ length: count }, (_, index) => (
    // oxlint-disable-next-line react/no-array-index-key -- identical placeholders with no identity of their own
    <li key={index} className="grid">
      <MeetingCardSkeleton
        width={SKELETON_WIDTHS[index % SKELETON_WIDTHS.length] ?? "w-1/2"}
      />
    </li>
  ));

/** Calls `onVisible` whenever it scrolls into view, a screen early. */
const LoadMoreTrigger = ({ onVisible }: { onVisible: () => void }) => (
  <div
    aria-hidden="true"
    ref={(element: HTMLDivElement) => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting === true) {
            onVisible();
          }
        },
        { rootMargin: "100% 0px" }
      );
      observer.observe(element);
      return () => {
        observer.disconnect();
      };
    }}
  />
);

/**
 * Home: the active organization's meetings, newest first, a page at a time as
 * you scroll, filtered by the toolbar's search, with their total. With none
 * yet, a prompt to create the first one.
 *
 * Every empty and error state is an `Empty` that fills the space left under
 * the toolbar and centers in it; one under the page header is raised by the
 * header's height (`mb-20`), so it sits mid-page too.
 */
export const MeetingsPage = () => {
  const { query, setValue } = useMeetingSearch();
  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isRefetching,
    refetch,
  } = useInfiniteQuery(
    orpc.meetings.list.infiniteOptions({
      getNextPageParam: (page) => page.nextCursor ?? undefined,
      initialPageParam: undefined as string | undefined,
      input: (cursor) => ({ cursor, query }),
      // Keep the current results on screen while a new search loads.
      placeholderData: keepPreviousData,
    })
  );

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
          loading={isRefetching}
          onClick={() => {
            void refetch();
          }}
        >
          Try again
        </Button>
      </Empty>
    );
  }

  const meetings = data?.pages.flatMap((page) => page.items);
  // The latest page's count: it includes meetings created since the first.
  const total = data?.pages.at(-1)?.total;

  if (total === 0 && query === "") {
    return (
      <Empty>
        <EmptyHeader>
          <TileFan icons={[Note01Icon, CalendarAdd01Icon, Mic01Icon]} />
          <EmptyTitle>No meetings yet</EmptyTitle>
          <EmptyDescription>
            Create your first meeting. Everyone in your organization will see it
            here.
          </EmptyDescription>
        </EmptyHeader>
        <NewMeetingDialog size="xl" />
      </Empty>
    );
  }

  // Exactly as many loading cards as the next page will bring.
  const nextPageCount =
    total === undefined || meetings === undefined
      ? 0
      : Math.min(MEETINGS_PAGE_SIZE, total - meetings.length);

  return (
    <section
      aria-busy={meetings === undefined}
      className="flex flex-1 flex-col gap-6"
    >
      <MeetingsHeader total={total} query={query} />
      {total === 0 ? (
        <Empty className="mb-20">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HugeiconsIcon icon={Search01Icon} />
            </EmptyMedia>
            <EmptyTitle>No matching meetings</EmptyTitle>
            <EmptyDescription>
              No meeting title contains &ldquo;{query}&rdquo;. Check the
              spelling, or try fewer words.
            </EmptyDescription>
          </EmptyHeader>
          <Button
            variant="outline"
            onClick={() => {
              setValue("");
            }}
          >
            Clear search
          </Button>
        </Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {meetings === undefined ? (
            <SkeletonItems count={FIRST_LOAD_SKELETONS} />
          ) : (
            meetings.map((meeting) => (
              <li key={meeting.id} className="grid">
                <MeetingCard meeting={meeting} />
              </li>
            ))
          )}
          {isFetchingNextPage ? <SkeletonItems count={nextPageCount} /> : null}
        </ul>
      )}
      {hasNextPage && !isFetchingNextPage ? (
        <LoadMoreTrigger
          onVisible={() => {
            void fetchNextPage();
          }}
        />
      ) : null}
    </section>
  );
};
