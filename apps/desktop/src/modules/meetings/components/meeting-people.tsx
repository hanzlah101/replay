import { Skeleton } from "@/components/ui/skeleton";
import type { OrganizationMember } from "@/modules/meetings/hooks/use-organization-members";

/** Who can see the meeting: the host first, then everyone they added. */
export const MeetingPeople = ({
  memberIds,
  hostId,
  members,
  isLoading,
}: {
  memberIds: string[];
  hostId: string;
  members: OrganizationMember[];
  /** While the organization's members load, names are placeholders. */
  isLoading: boolean;
}) => {
  const byId = new Map(members.map((member) => [member.id, member]));
  const ordered = [hostId, ...memberIds.filter((id) => id !== hostId)];

  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-baseline gap-2 text-base font-semibold tracking-tight">
        People
        <span className="text-muted-foreground font-sans text-xs font-normal tabular-nums">
          {ordered.length}
        </span>
      </h2>
      <ul aria-busy={isLoading} className="flex flex-col gap-2.5">
        {ordered.map((id) => {
          const member = byId.get(id);
          if (member === undefined && isLoading) {
            return (
              <li key={id} className="flex items-center gap-2.5">
                <Skeleton shape="pill" className="size-7" />
                <Skeleton className="h-3 w-28" />
              </li>
            );
          }
          return (
            <li key={id} className="flex items-center gap-2.5">
              {member === undefined ? (
                <span className="bg-muted size-7 shrink-0 rounded-full" />
              ) : (
                <img
                  src={member.imageUrl}
                  alt=""
                  className="bg-muted size-7 shrink-0 rounded-full"
                />
              )}
              <span className="min-w-0 truncate text-sm">
                {member?.name ?? "Someone who left the organization"}
              </span>
              {id === hostId ? (
                <span className="text-muted-foreground text-xs">Host</span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
