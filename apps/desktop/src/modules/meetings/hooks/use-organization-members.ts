import { useOrganization } from "@clerk/react";
import { MEETING_MEMBERS_MAX } from "@server/modules/meetings/meetings.schemas";

export interface OrganizationMember {
  id: string;
  name: string;
  /** Email or username: what tells two people with the same name apart. */
  identifier: string;
  imageUrl: string;
}

/** Everyone in the active organization, by name, for picking meeting members. */
export const useOrganizationMembers = () => {
  const { memberships } = useOrganization({
    memberships: { pageSize: MEETING_MEMBERS_MAX },
  });
  const members: OrganizationMember[] = [];
  for (const { publicUserData: user } of memberships?.data ?? []) {
    if (user?.userId === undefined || user.userId === null) {
      continue;
    }
    const name = [user.firstName, user.lastName].filter(Boolean).join(" ");
    members.push({
      id: user.userId,
      identifier: user.identifier,
      imageUrl: user.imageUrl,
      name: name === "" ? user.identifier : name,
    });
  }
  return { isLoading: memberships?.isLoading ?? true, members };
};
