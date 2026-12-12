import { useUser } from "@clerk/react";
import { useSelector } from "@tanstack/react-form";
import { useId } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useFieldContext } from "@/hooks/use-app-form";
import { useOrganizationMembers } from "@/modules/meetings/hooks/use-organization-members";
import type { OrganizationMember } from "@/modules/meetings/hooks/use-organization-members";

const ROW = "flex items-center gap-3 px-3 py-2";

/** Name and email widths (rem) for the loading rows, so they don't look cloned. */
const SKELETON_WIDTHS = [
  [7, 10],
  [5, 8],
  [8, 11],
  [6, 9],
  [7, 8],
] as const;

/**
 * Stands in for a `MemberRow` while members load: the same row, avatar,
 * two text lines at the real line heights, and checkbox, so nothing shifts.
 */
const MemberRowSkeleton = ({
  name,
  email,
}: {
  name: number;
  email: number;
}) => (
  <div
    className={ROW}
    style={{ "--email-w": `${email}rem`, "--name-w": `${name}rem` }}
  >
    <Skeleton shape="pill" className="size-7 shrink-0" />
    <span className="flex flex-1 flex-col">
      <span className="flex h-5 items-center">
        <Skeleton className="h-3 w-(--name-w)" />
      </span>
      <span className="flex h-4 items-center">
        <Skeleton className="h-2.5 w-(--email-w)" />
      </span>
    </span>
    <Skeleton className="size-4.5 shrink-0" />
  </div>
);

const MemberRow = ({
  member,
  checked,
  disabled = false,
  note,
  onCheckedChange,
}: {
  member: OrganizationMember;
  checked: boolean;
  disabled?: boolean;
  note?: string;
  onCheckedChange?: (checked: boolean) => void;
}) => (
  // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the checkbox inside is the control
  <label
    className={`${ROW} hover:bg-muted/50 cursor-pointer transition-colors duration-150 has-data-disabled:cursor-default has-data-disabled:hover:bg-transparent`}
  >
    <img
      src={member.imageUrl}
      alt=""
      className="bg-muted size-7 shrink-0 rounded-full"
    />
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="truncate text-sm font-medium">
        {member.name}
        {note === undefined ? null : (
          <span className="text-muted-foreground font-normal"> · {note}</span>
        )}
      </span>
      <span className="text-muted-foreground truncate text-xs">
        {member.identifier}
      </span>
    </span>
    <Checkbox
      checked={checked}
      disabled={disabled}
      onCheckedChange={onCheckedChange}
    />
  </label>
);

/**
 * Picks who's in the meeting from the organization's members. The host is
 * always in it. Bound to a `string[]` field of user IDs.
 */
export const MembersField = ({ description }: { description: string }) => {
  const field = useFieldContext<string[]>();
  const memberIds = useSelector(field.store, (state) => state.value);
  const { user } = useUser();
  const { members, isLoading } = useOrganizationMembers();
  const host = members.find((member) => member.id === user?.id);
  const others = members.filter((member) => member.id !== user?.id);
  const descriptionId = useId();

  return (
    <fieldset
      aria-describedby={descriptionId}
      className="flex min-w-0 flex-col gap-2"
    >
      <legend className="mb-2 text-sm/snug font-medium">People</legend>
      <ScrollArea variant="inset" className="max-h-72">
        <div className="divide-y" aria-busy={isLoading}>
          {isLoading
            ? SKELETON_WIDTHS.map(([name, email]) => (
                <MemberRowSkeleton
                  key={`${name}-${email}`}
                  name={name}
                  email={email}
                />
              ))
            : null}
          {host === undefined ? null : (
            <MemberRow member={host} checked disabled note="You, host" />
          )}
          {others.map((member) => (
            <MemberRow
              key={member.id}
              member={member}
              checked={memberIds.includes(member.id)}
              onCheckedChange={(checked) => {
                field.handleChange(
                  checked
                    ? [...memberIds, member.id]
                    : memberIds.filter((id) => id !== member.id)
                );
              }}
            />
          ))}
        </div>
      </ScrollArea>
      {/* A plain paragraph: Base UI's FieldDescription needs a Field.Root,
          and this group holds many checkboxes, not one control. */}
      <p id={descriptionId} className="text-muted-foreground text-sm">
        {description}
      </p>
    </fieldset>
  );
};
