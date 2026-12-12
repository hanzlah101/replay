import type { MeetingStatus } from "@server/db/schema";
import type { MeetingListItem } from "@server/modules/meetings/meetings.schemas";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { MeetingStatusBadge } from "@/modules/meetings/components/meeting-status-badge";
import { MemberAvatars } from "@/modules/meetings/components/member-avatars";
import { WaveformOutline } from "@/modules/meetings/components/waveform-outline";
import type { OrganizationMember } from "@/modules/meetings/hooks/use-organization-members";
import { formatClock, TIME } from "@/modules/meetings/lib/format";

/** The row's columns, shared with its skeleton: the time, the text, then what's known of the recording. */
const ROW =
  "grid grid-cols-[4.25rem_minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-3.5";

/** What a row says in place of the overview while there isn't one. */
const DETAILS: Partial<Record<MeetingStatus, string>> = {
  cancelled: "Cancelled before it started.",
  failed: "The summary couldn’t be written.",
  processing: "Processing the recording…",
};

/** One day's meetings: its name over a card of rows. */
export const MeetingDay = ({
  label,
  children,
}: {
  label: ReactNode;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-2.5">
    <h2 className="text-muted-foreground px-1 font-sans text-sm font-medium">
      {label}
    </h2>
    <Card size="flush">
      <ul className="divide-y">{children}</ul>
    </Card>
  </section>
);

/**
 * A past meeting in the list: when it happened, its title and the start of
 * its summary, then the recording's outline, its length and who was in it.
 * Opens the meeting.
 */
export const MeetingRow = ({
  meeting,
  members,
}: {
  meeting: MeetingListItem;
  members: Map<string, OrganizationMember>;
}) => {
  const at = meeting.startedAt ?? meeting.scheduledFor;
  const isCancelled = meeting.status === "cancelled";

  return (
    <li>
      <Link
        to="/meetings/$id"
        params={{ id: meeting.id }}
        className={`${ROW} group hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:inset-ring-ring/50 transition-colors duration-150 outline-none focus-visible:inset-ring-2`}
      >
        <time
          dateTime={at.toISOString()}
          className="text-muted-foreground text-xs tabular-nums"
        >
          {TIME.format(at)}
        </time>
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <h3
              data-cancelled={isCancelled || undefined}
              className="data-cancelled:text-muted-foreground truncate font-sans text-sm font-medium"
            >
              {meeting.title}
            </h3>
            {meeting.status === "ready" ? null : (
              <MeetingStatusBadge status={meeting.status} />
            )}
          </div>
          <p className="text-muted-foreground line-clamp-2 text-sm text-pretty">
            {meeting.status === "ready"
              ? meeting.overview
              : DETAILS[meeting.status]}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {meeting.peaks === null ? null : (
            <WaveformOutline
              peaks={meeting.peaks}
              className="text-muted-foreground/45 group-hover:text-primary group-focus-visible:text-primary transition-colors duration-150"
            />
          )}
          {meeting.durationSeconds === null ? null : (
            <span className="text-muted-foreground w-10 text-right text-xs tabular-nums">
              {formatClock(meeting.durationSeconds)}
            </span>
          )}
          {/* A fixed width, so the outlines and lengths line up row to row. */}
          <div className="flex w-22 justify-end">
            <MemberAvatars
              memberIds={meeting.memberIds}
              hostId={meeting.createdBy}
              members={members}
            />
          </div>
        </div>
      </Link>
    </li>
  );
};

/**
 * A loading row, the size of a `MeetingRow` with a one-line summary. `width`
 * (a width class) varies the title bar so a list of them doesn't look stamped.
 */
export const MeetingRowSkeleton = ({ width }: { width: string }) => (
  <li className={ROW}>
    <Skeleton className="h-3 w-12" />
    <div className="flex flex-col gap-0.5">
      <div className={`flex h-5 items-center ${width}`}>
        <Skeleton className="h-3.5 w-full" />
      </div>
      <div className="flex h-5 items-center">
        <Skeleton className="h-3 w-4/5" />
      </div>
    </div>
    <div className="flex items-center gap-4">
      <Skeleton className="h-5 w-27" />
      <Skeleton className="h-3 w-10" />
      <div className="flex w-22 justify-end">
        <Skeleton shape="pill" className="size-6" />
      </div>
    </div>
  </li>
);
