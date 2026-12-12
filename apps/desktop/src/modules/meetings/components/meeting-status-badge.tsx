import type { MeetingStatus } from "@server/db/schema";
import type { ComponentProps } from "react";

import { Badge } from "@/components/ui/badge";

const BADGES: Record<
  MeetingStatus,
  { label: string; variant: ComponentProps<typeof Badge>["variant"] }
> = {
  cancelled: { label: "Cancelled", variant: "outline" },
  failed: { label: "Summary failed", variant: "destructive" },
  live: { label: "Live", variant: "destructive" },
  processing: { label: "Processing", variant: "secondary" },
  ready: { label: "Ready", variant: "outline" },
  scheduled: { label: "Scheduled", variant: "secondary" },
};

/** Where a meeting is in its life. A live one gets a red dot, like a recording light. */
export const MeetingStatusBadge = ({ status }: { status: MeetingStatus }) => {
  const { label, variant } = BADGES[status];
  return (
    <Badge variant={variant}>
      {status === "live" ? (
        <span
          aria-hidden="true"
          className="bg-destructive size-1.5 rounded-full"
        />
      ) : null}
      {label}
    </Badge>
  );
};
