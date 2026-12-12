import type { OrganizationMember } from "@/modules/meetings/hooks/use-organization-members";

/** How many faces show before the rest become a count. */
const FACES_MAX = 3;

const FACE =
  "bg-muted ring-background size-6 shrink-0 rounded-full ring-2 not-first:-ml-1.5";

interface MemberAvatarsProps {
  memberIds: string[];
  hostId: string;
  /** The organization's members by ID. Faces are blank until they load. */
  members: Map<string, OrganizationMember>;
}

/** The people in a meeting as overlapping faces, the host's first, with a count for the rest. Hovering lists everyone. */
export const MemberAvatars = ({
  memberIds,
  hostId,
  members,
}: MemberAvatarsProps) => {
  const ordered = [hostId, ...memberIds.filter((id) => id !== hostId)];
  const faces = ordered.slice(0, FACES_MAX);
  const hidden = ordered.length - faces.length;
  const names = ordered.flatMap((id) => members.get(id)?.name ?? []);

  return (
    <div title={names.join(", ")} className="flex shrink-0 items-center">
      {faces.map((id) => {
        const member = members.get(id);
        return member ? (
          <img
            key={id}
            src={member.imageUrl}
            alt={member.name}
            className={FACE}
          />
        ) : (
          <span key={id} aria-hidden="true" className={FACE} />
        );
      })}
      {hidden > 0 ? (
        <span className="text-muted-foreground ml-1.5 text-xs tabular-nums">
          <span className="sr-only">and </span>+{hidden}
          <span className="sr-only"> more</span>
        </span>
      ) : null}
    </div>
  );
};
