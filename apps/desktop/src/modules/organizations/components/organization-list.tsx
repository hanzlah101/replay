import { useClerk } from "@clerk/react";
import type { OrganizationMembershipResource } from "@clerk/shared/types";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { FieldSeparator, FormAlert } from "@/components/ui/field";
import { FALLBACK_ERROR } from "@/modules/auth/lib/errors";

/** The organizations the user already belongs to, each a button that opens the app in it. */
export const OrganizationList = ({
  memberships,
}: {
  memberships: OrganizationMembershipResource[];
}) => {
  const clerk = useClerk();
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState<string>();
  const [error, setError] = useState<string>();

  const select = async (id: string) => {
    setSelectedId(id);
    setError(undefined);
    try {
      await clerk.setActive({ organization: id });
      await navigate({ replace: true, to: "/" });
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : FALLBACK_ERROR);
      setSelectedId(undefined);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col gap-2">
        {memberships.map(({ id, organization }) => (
          <li key={id}>
            <Button
              variant="outline"
              size="xl"
              className="w-full justify-start"
              loading={selectedId === organization.id}
              disabled={selectedId !== undefined}
              onClick={() => {
                void select(organization.id);
              }}
            >
              <img
                src={organization.imageUrl}
                alt=""
                className="size-6 rounded-md"
              />
              <span className="truncate">{organization.name}</span>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                data-icon="inline-end"
                aria-hidden="true"
                className="ml-auto"
              />
            </Button>
          </li>
        ))}
      </ul>
      <FormAlert message={error} />
      <FieldSeparator>or create a new one</FieldSeparator>
    </div>
  );
};
