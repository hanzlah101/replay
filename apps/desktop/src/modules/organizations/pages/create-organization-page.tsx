import { useClerk, useOrganization, useOrganizationList } from "@clerk/react";
import {
  ArrowLeft01Icon,
  Building06Icon,
  Logout01Icon,
  Note01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link } from "@tanstack/react-router";

import createOrganizationArt from "@/assets/auth/create-organization.webp";
import logoTile from "@/assets/logo-tile.svg";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { ArtPanel } from "@/modules/common/components/art-panel";
import { TileFan } from "@/modules/common/components/tile-fan";
import { CreateOrganizationForm } from "@/modules/organizations/components/create-organization-form";
import { OrganizationList } from "@/modules/organizations/components/organization-list";

/** The caption over the artwork. */
const CAPTION = {
  body: "Name it once. Every meeting you record, with its notes, recap and tickets, lives inside it.",
  title: "Set up your team's space.",
} as const;

/** The heading for each way a user arrives here. */
const COPY = {
  another: {
    description: "Set up a separate organization for another team or client.",
    title: "Create an organization",
  },
  choose: {
    description:
      "Pick up where your team left off, or start a new organization.",
    title: "Choose an organization",
  },
  first: {
    description:
      "Replay keeps your meetings, notes and tickets in an organization. Name it after your team or company; you can invite teammates later.",
    title: "Create your organization",
  },
} as const;

/**
 * Every signed-in user works inside an organization. A user without one lands
 * here after signing in: they pick one they belong to, or create one. Users
 * who already have one come here from the organization switcher to add another.
 */
export const CreateOrganizationPage = () => {
  const clerk = useClerk();
  const { organization } = useOrganization();
  const { isLoaded, userMemberships } = useOrganizationList({
    userMemberships: true,
  });

  // The switcher already lists them for a user who has an active organization,
  // so only a user without one waits for them. Until they arrive, the page
  // keeps its frame and shows a spinner where the choice will be.
  const isLoadingMemberships =
    !organization && (!isLoaded || userMemberships.isLoading);
  const memberships = organization ? [] : (userMemberships.data ?? []);
  const isChoosing = memberships.length > 0;
  const copy = organization
    ? COPY.another
    : COPY[isChoosing ? "choose" : "first"];

  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <ArtPanel
        art={createOrganizationArt}
        title={CAPTION.title}
        body={CAPTION.body}
      />
      <section className="flex flex-col">
        <header className="flex items-center justify-between gap-6 px-8 py-6">
          <div className="flex items-center gap-2.5">
            <img src={logoTile} alt="" className="size-8" />
            <span className="text-lg font-semibold tracking-tight">Replay</span>
          </div>
          {organization ? (
            <Button
              variant="ghost"
              nativeButton={false}
              render={<Link to="/" />}
            >
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                data-icon="inline-start"
                aria-hidden="true"
              />
              Back
            </Button>
          ) : (
            <Button
              variant="destructive-ghost"
              onClick={() => {
                void clerk.signOut();
              }}
            >
              <HugeiconsIcon
                icon={Logout01Icon}
                data-icon="inline-start"
                aria-hidden="true"
              />
              Sign out
            </Button>
          )}
        </header>
        {/* Raised by the header's height, so it sits mid-window. */}
        {isLoadingMemberships ? (
          <div className="text-muted-foreground flex flex-1 items-center justify-center pb-20">
            <Spinner aria-label="Loading your organizations" />
          </div>
        ) : (
          <Empty className="mb-20">
            <EmptyHeader>
              <TileFan icons={[UserGroupIcon, Building06Icon, Note01Icon]} />
              <EmptyTitle>{copy.title}</EmptyTitle>
              <EmptyDescription>{copy.description}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {isChoosing ? (
                <OrganizationList memberships={memberships} />
              ) : null}
              <CreateOrganizationForm />
            </EmptyContent>
          </Empty>
        )}
      </section>
    </main>
  );
};
