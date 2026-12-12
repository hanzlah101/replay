import type { Meeting } from "@server/db/schema";
import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const MONTH = new Intl.DateTimeFormat(undefined, { month: "short" });
const DAY = new Intl.DateTimeFormat(undefined, { day: "numeric" });
const WEEKDAY_TIME = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
  weekday: "long",
});

const TILE =
  "shadow-skeuo inset-ring-border flex size-12 shrink-0 flex-col items-center justify-center rounded-lg inset-ring";

/**
 * The card's layout, shared by the card and its skeleton so both have the
 * same size. Each text slot keeps its own line height: a skeleton bar inside
 * one sits on the same line box as the text it stands in for.
 */
const MeetingCardFrame = ({
  tile,
  title,
  when,
}: {
  tile: ReactNode;
  title: ReactNode;
  when: ReactNode;
}) => (
  <Card>
    <CardContent>
      <div className="flex items-start gap-3.5">
        {tile}
        <div className="flex min-w-0 flex-1 flex-col gap-1 pt-0.5">
          <h2 className="font-sans text-sm/snug font-medium break-words">
            {title}
          </h2>
          <p className="text-muted-foreground text-xs">{when}</p>
        </div>
      </div>
    </CardContent>
  </Card>
);

/** A meeting at a glance: a calendar tile, its title and when it was. Display only, for now. */
export const MeetingCard = ({ meeting }: { meeting: Meeting }) => (
  <MeetingCardFrame
    tile={
      <time
        dateTime={meeting.createdAt.toISOString()}
        className={`bg-background dark:bg-input/30 ${TILE}`}
      >
        <span className="text-primary text-xs/none font-semibold tracking-wide uppercase">
          {MONTH.format(meeting.createdAt)}
        </span>
        <span className="font-heading text-lg/tight font-semibold tabular-nums">
          {DAY.format(meeting.createdAt)}
        </span>
      </time>
    }
    title={meeting.title}
    when={WEEKDAY_TIME.format(meeting.createdAt)}
  />
);

/**
 * A loading card, the same size as `MeetingCard`: the same raised tile, with
 * bars for the month and day, and a bar on each text line. `width` (a width
 * class) varies the title bar so a grid of them doesn't look stamped.
 */
export const MeetingCardSkeleton = ({ width }: { width: string }) => (
  <MeetingCardFrame
    tile={
      <div className={`bg-background dark:bg-input/30 gap-1.5 ${TILE}`}>
        <Skeleton className="h-2 w-6" />
        <Skeleton className="h-3.5 w-5" />
      </div>
    }
    title={
      <span className={`inline-block align-middle ${width}`}>
        <Skeleton className="h-3 w-full" />
      </span>
    }
    when={<Skeleton className="inline-block h-2.5 w-28 align-middle" />}
  />
);
