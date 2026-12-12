import { ArrowRight01Icon, RecordIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MeetingListItem } from "@server/modules/meetings/meetings.schemas";
import { Link, useNavigate } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Elapsed } from "@/modules/meetings/components/elapsed";
import { MemberAvatars } from "@/modules/meetings/components/member-avatars";
import { useMeetingActivity } from "@/modules/meetings/hooks/use-meeting-activity";
import type { OrganizationMember } from "@/modules/meetings/hooks/use-organization-members";
import { formatRelative, TIME } from "@/modules/meetings/lib/format";
import { startMeeting } from "@/modules/meetings/lib/recorder";

const MONTH = new Intl.DateTimeFormat(undefined, { month: "short" });
const DAY_NUMBER = new Intl.DateTimeFormat(undefined, { day: "numeric" });
const WEEKDAY = new Intl.DateTimeFormat(undefined, { weekday: "short" });

/** Loading rows before the first answer. */
const SKELETON_WIDTHS = ["w-3/5", "w-4/5", "w-1/2"];

const TILE =
  "bg-background shadow-skeuo inset-ring-border dark:bg-input/30 flex size-12 shrink-0 flex-col items-center justify-center rounded-lg inset-ring";
const ROW = "flex items-center gap-3.5 px-4 py-3.5";

interface RowProps {
  meeting: MeetingListItem;
  members: Map<string, OrganizationMember>;
}

/**
 * A meeting that's being recorded right now, across the top of the page: its
 * title, how long it has run and who's in it. Opens the meeting.
 */
export const LiveMeetingBanner = ({ meeting, members }: RowProps) => (
  <Link
    to="/meetings/$id"
    params={{ id: meeting.id }}
    className="bg-destructive/6 inset-ring-destructive/25 hover:bg-destructive/10 focus-visible:ring-destructive/30 dark:bg-destructive/12 dark:hover:bg-destructive/16 flex items-center gap-4 rounded-xl px-4 py-3.5 inset-ring transition-colors duration-150 outline-none focus-visible:ring-3"
  >
    <span
      aria-hidden="true"
      className="bg-destructive size-2.5 shrink-0 rounded-full"
    />
    <div className="flex min-w-0 flex-1 items-baseline gap-3">
      <h2 className="truncate font-sans text-sm font-medium">
        {meeting.title}
      </h2>
      <p className="text-destructive shrink-0 text-sm tabular-nums">
        Live
        {meeting.startedAt === null ? null : (
          <>
            {" · "}
            <Elapsed since={meeting.startedAt} />
          </>
        )}
      </p>
    </div>
    <MemberAvatars
      memberIds={meeting.memberIds}
      hostId={meeting.createdBy}
      members={members}
    />
    <span className="flex items-center gap-1 text-sm font-medium">
      Open
      <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
    </span>
  </Link>
);

const UpcomingRow = ({
  meeting,
  members,
  isHost,
  now,
}: RowProps & { isHost: boolean; now: number }) => {
  const navigate = useNavigate();
  const activity = useMeetingActivity(meeting.id);
  const { scheduledFor } = meeting;

  return (
    <li
      className={`${ROW} hover:bg-muted/50 relative transition-colors duration-150`}
    >
      <time dateTime={scheduledFor.toISOString()} className={TILE}>
        <span className="text-primary dark:text-secondary-foreground text-xs/none font-semibold tracking-wide uppercase">
          {MONTH.format(scheduledFor)}
        </span>
        <span className="font-heading text-lg/tight font-semibold tabular-nums">
          {DAY_NUMBER.format(scheduledFor)}
        </span>
      </time>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h3 className="truncate font-sans text-sm font-medium">
          {/* The link covers the whole row; the Start button sits above it. */}
          <Link
            to="/meetings/$id"
            params={{ id: meeting.id }}
            className="focus-visible:after:inset-ring-ring/50 outline-none after:absolute after:inset-0 focus-visible:after:inset-ring-2"
          >
            {meeting.title}
          </Link>
        </h3>
        <p className="text-muted-foreground truncate text-xs">
          {WEEKDAY.format(scheduledFor)} {TIME.format(scheduledFor)}
          {" · "}
          {formatRelative(scheduledFor, now)}
        </p>
      </div>
      {isHost ? (
        <Button
          variant="outline"
          size="sm"
          className="relative z-10"
          loading={activity?.status === "busy"}
          onClick={() => {
            void startMeeting(meeting.id);
            void navigate({ params: { id: meeting.id }, to: "/meetings/$id" });
          }}
        >
          <HugeiconsIcon icon={RecordIcon} data-icon="inline-start" />
          Start
        </Button>
      ) : (
        <MemberAvatars
          memberIds={meeting.memberIds}
          hostId={meeting.createdBy}
          members={members}
        />
      )}
    </li>
  );
};

const UpcomingRowSkeleton = ({ width }: { width: string }) => (
  <li className={ROW}>
    <div className={`${TILE} gap-1.5`}>
      <Skeleton className="h-2 w-6" />
      <Skeleton className="h-3.5 w-5" />
    </div>
    <div className="flex flex-1 flex-col gap-0.5">
      <div className={`flex h-5 items-center ${width}`}>
        <Skeleton className="h-3.5 w-full" />
      </div>
      <div className="flex h-4 items-center">
        <Skeleton className="h-2.5 w-32" />
      </div>
    </div>
  </li>
);

/**
 * The meetings still to come, soonest first. The host starts one from here;
 * everyone else sees who's in it. `meetings` is undefined while they load.
 */
export const UpcomingMeetings = ({
  meetings,
  members,
  userId,
  now,
}: {
  meetings: MeetingListItem[] | undefined;
  members: Map<string, OrganizationMember>;
  userId: string | undefined;
  now: number;
}) => {
  if (meetings?.length === 0) {
    return (
      <Card>
        <div className="flex flex-col gap-1 px-4 py-2">
          <p className="text-sm font-medium">Nothing scheduled</p>
          <p className="text-muted-foreground text-sm text-pretty">
            Plan a meeting with New meeting and it waits here until you start
            it.
          </p>
        </div>
      </Card>
    );
  }
  return (
    <Card size="flush">
      <ul aria-busy={meetings === undefined} className="divide-y">
        {meetings === undefined
          ? SKELETON_WIDTHS.map((width) => (
              <UpcomingRowSkeleton key={width} width={width} />
            ))
          : meetings.map((meeting) => (
              <UpcomingRow
                key={meeting.id}
                meeting={meeting}
                members={members}
                isHost={meeting.createdBy === userId}
                now={now}
              />
            ))}
      </ul>
    </Card>
  );
};
