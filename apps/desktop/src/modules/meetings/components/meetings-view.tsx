import {
  CalendarAdd01Icon,
  Mic01Icon,
  Note01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { MEETINGS_PAGE_SIZE } from "@server/modules/meetings/meetings.constants";
import type { MeetingListItem } from "@server/modules/meetings/meetings.schemas";
import type { ReactNode } from "react";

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
import {
  MeetingDay,
  MeetingRow,
  MeetingRowSkeleton,
} from "@/modules/meetings/components/meeting-row";
import { MeetingSearch } from "@/modules/meetings/components/meeting-search";
import { NewMeetingDialog } from "@/modules/meetings/components/new-meeting-dialog";
import {
  LiveMeetingBanner,
  UpcomingMeetings,
} from "@/modules/meetings/components/upcoming-meetings";
import type { OrganizationMember } from "@/modules/meetings/hooks/use-organization-members";
import { formatDay, startOfDay } from "@/modules/meetings/lib/format";

/** Title widths for loading rows, cycled so a list of them reads like real titles. */
const SKELETON_WIDTHS = ["w-3/5", "w-4/5", "w-1/2", "w-2/3", "w-3/4", "w-2/5"];
/** Loading rows on the first load, before the total is known. */
const FIRST_LOAD_SKELETONS = 5;

const COUNT = new Intl.NumberFormat();

const countLabel = (total: number, query: string) => {
  const meetings = `${COUNT.format(total)} ${total === 1 ? "meeting" : "meetings"}`;
  return query === "" ? meetings : `${meetings} matching “${query}”`;
};

/** Past meetings by the day they happened, in the order the list gives them. */
const groupByDay = (meetings: MeetingListItem[]) => {
  const days = new Map<number, MeetingListItem[]>();
  for (const meeting of meetings) {
    const day = startOfDay(meeting.startedAt ?? meeting.scheduledFor);
    days.set(day, [...(days.get(day) ?? []), meeting]);
  }
  return [...days];
};

const SkeletonRows = ({ count }: { count: number }) =>
  Array.from({ length: count }, (_, index) => (
    <MeetingRowSkeleton
      // oxlint-disable-next-line react/no-array-index-key -- identical placeholders with no identity of their own
      key={index}
      width={SKELETON_WIDTHS[index % SKELETON_WIDTHS.length] ?? "w-1/2"}
    />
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

const SECTION_TITLE =
  "text-muted-foreground px-1 font-sans text-sm font-medium";

/** A short note where a list would be, in the list's column. */
const Note = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="flex flex-col gap-1 px-1 py-2">
    <p className="text-sm font-medium">{title}</p>
    <p className="text-muted-foreground text-sm text-pretty">{children}</p>
  </div>
);

/**
 * The past meetings, grouped by the day they happened, newest first. Loads
 * the next page when its end scrolls near view.
 */
const PastMeetings = ({
  meetings,
  total,
  query,
  members,
  now,
  isFetchingNextPage,
  onEndReached,
}: {
  /** Undefined while the first page loads. */
  meetings: MeetingListItem[] | undefined;
  /** How many there are across all pages. */
  total: number | undefined;
  query: string;
  members: Map<string, OrganizationMember>;
  now: number;
  isFetchingNextPage: boolean;
  /** Set while another page follows. */
  onEndReached: (() => void) | undefined;
}) => {
  if (meetings === undefined) {
    return (
      <MeetingDay label={<Skeleton className="my-1 h-3 w-16" />}>
        <SkeletonRows count={FIRST_LOAD_SKELETONS} />
      </MeetingDay>
    );
  }
  if (meetings.length === 0) {
    return query === "" ? (
      <Note title="No recordings yet">
        When a meeting ends, its recording and notes appear here.
      </Note>
    ) : (
      <Note title="No past meetings match">
        No past meeting&rsquo;s title contains &ldquo;{query}&rdquo;.
      </Note>
    );
  }
  // Exactly as many loading rows as the next page will bring.
  const nextPageCount = Math.min(
    MEETINGS_PAGE_SIZE,
    (total ?? meetings.length) - meetings.length
  );

  return (
    <>
      {groupByDay(meetings).map(([day, items], index, days) => (
        <MeetingDay key={day} label={formatDay(new Date(day), now)}>
          {items.map((meeting) => (
            <MeetingRow key={meeting.id} meeting={meeting} members={members} />
          ))}
          {/* The next page continues the last day until it says otherwise. */}
          {isFetchingNextPage && index === days.length - 1 ? (
            <SkeletonRows count={nextPageCount} />
          ) : null}
        </MeetingDay>
      ))}
      {onEndReached && !isFetchingNextPage ? (
        <LoadMoreTrigger onVisible={onEndReached} />
      ) : null}
    </>
  );
};

export interface MeetingsViewProps {
  /** What the lists are filtered by; empty for no search. */
  query: string;
  onClearSearch?: () => void;
  /** The signed-in user, who can start the meetings they host. */
  userId: string | undefined;
  /** The organization's members by ID, for faces and names. */
  members: Map<string, OrganizationMember>;
  now: number;
  /** The live and scheduled meetings; undefined while they load. */
  upcoming: MeetingListItem[] | undefined;
  /** The past meetings loaded so far; undefined while the first page loads. */
  past: MeetingListItem[] | undefined;
  /** How many past meetings there are across all pages. */
  pastTotal: number | undefined;
  isFetchingNextPage: boolean;
  /** Loads the next page of past meetings; undefined on the last one. */
  onEndReached: (() => void) | undefined;
}

/**
 * Home: what's live, what's coming up and what has been recorded, for the
 * active organization, all filtered by the search box.
 *
 * A live meeting runs across the top. Past meetings are grouped by day,
 * newest first, a page at a time as you scroll; upcoming ones sit beside
 * them (above, on a narrow window), soonest first. With no meetings at all,
 * a prompt to create the first one.
 *
 * Every empty state is an `Empty` that fills the space left under the
 * toolbar and centers in it; one under the page header is raised by the
 * header's height (`mb-20`), so it sits mid-page too.
 */
export const MeetingsView = ({
  query,
  onClearSearch,
  userId,
  members,
  now,
  upcoming,
  past,
  pastTotal,
  isFetchingNextPage,
  onEndReached,
}: MeetingsViewProps) => {
  const live = upcoming?.filter((meeting) => meeting.status === "live");
  const scheduled = upcoming?.filter(
    (meeting) => meeting.status === "scheduled"
  );
  const total =
    pastTotal === undefined || upcoming === undefined
      ? undefined
      : pastTotal + upcoming.length;

  if (total === 0 && query === "") {
    return (
      <Empty>
        <EmptyHeader>
          <TileFan icons={[Note01Icon, CalendarAdd01Icon, Mic01Icon]} />
          <EmptyTitle>No meetings yet</EmptyTitle>
          <EmptyDescription>
            Start a meeting now or schedule one. Meetings you host or are added
            to show up here.
          </EmptyDescription>
        </EmptyHeader>
        <NewMeetingDialog size="xl" />
      </Empty>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-8">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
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
        <div className="flex items-center gap-2">
          <div className="w-64">
            <MeetingSearch />
          </div>
          <NewMeetingDialog />
        </div>
      </header>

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
          <Button variant="outline" onClick={onClearSearch}>
            Clear search
          </Button>
        </Empty>
      ) : (
        <>
          {live?.map((meeting) => (
            <LiveMeetingBanner
              key={meeting.id}
              meeting={meeting}
              members={members}
            />
          ))}
          <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
            {/* Beside the past meetings on a wide window, above them on a
                narrow one, where an empty list isn't worth the room. */}
            <section
              data-empty={scheduled?.length === 0 || undefined}
              className="flex flex-col gap-2.5 data-empty:max-lg:hidden lg:sticky lg:top-21 lg:order-last"
            >
              <h2 className={SECTION_TITLE}>Up next</h2>
              <UpcomingMeetings
                meetings={scheduled}
                members={members}
                userId={userId}
                now={now}
              />
            </section>
            <div aria-busy={past === undefined} className="flex flex-col gap-6">
              <PastMeetings
                meetings={past}
                total={pastTotal}
                query={query}
                members={members}
                now={now}
                isFetchingNextPage={isFetchingNextPage}
                onEndReached={onEndReached}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
};
