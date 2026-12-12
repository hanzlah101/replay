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
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { ArtPanel } from "@/modules/common/components/art-panel";
import { Splash } from "@/modules/common/components/splash";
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

/** Three raised tiles, fanned out: people, their organization, their notes. */
const OrganizationArt = () => (
  <div aria-hidden="true" className="mb-3 flex items-center">
    <EmptyMedia
      variant="icon"
      className="mb-0 translate-x-2 translate-y-1.5 -rotate-8"
    >
      <HugeiconsIcon icon={UserGroupIcon} />
    </EmptyMedia>
    <EmptyMedia variant="icon" className="z-10 mb-0 size-14">
      <HugeiconsIcon icon={Building06Icon} />
    </EmptyMedia>
    <EmptyMedia
      variant="icon"
      className="mb-0 -translate-x-2 translate-y-1.5 rotate-8"
    >
      <HugeiconsIcon icon={Note01Icon} />
    </EmptyMedia>
  </div>
);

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

  if (!isLoaded) {
    return <Splash />;
  }

  // The switcher already lists them for a user who has an active organization.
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
        <Empty className="mb-20">
          <EmptyHeader>
            <OrganizationArt />
            <EmptyTitle>{copy.title}</EmptyTitle>
            <EmptyDescription>{copy.description}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            {isChoosing ? <OrganizationList memberships={memberships} /> : null}
            <CreateOrganizationForm />
          </EmptyContent>
        </Empty>
      </section>
    </main>
  );
};
