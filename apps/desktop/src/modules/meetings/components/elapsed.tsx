import { useNow } from "@/modules/meetings/hooks/use-now";
import { formatClock } from "@/modules/meetings/lib/format";

/** The time since `since` as a running clock ("4:05"), ticking every second. */
export const Elapsed = ({ since }: { since: Date }) => {
  const now = useNow(1000);
  return formatClock((now - since.getTime()) / 1000);
};
