import {
  OrganizationSwitcher,
  PricingTable,
  useAuth,
  useClerk,
  useOrganization,
  useSession,
} from "@clerk/react";
import { useSubscription } from "@clerk/react/experimental";
import {
  CreditCardIcon,
  Logout01Icon,
  Mic01Icon,
  Note01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { REPLAY_PLAN } from "@server/modules/billing/billing.constants";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TileFan } from "@/modules/common/components/tile-fan";

/** Who can subscribe an organization: its admins, by Clerk's system permission. */
const MANAGE_BILLING = "org:sys_billing:manage";

/** The plan's slug as Clerk's subscription items name it, without the scope. */
const PLAN_SLUG = REPLAY_PLAN.replace(/^org:/u, "");

/**
 * Replay is paid: over the app of an organization without a subscription,
 * a dialog that can't be closed. An admin subscribes in Clerk's checkout;
 * anyone else is asked to get an admin to, or to switch to an organization
 * that pays. Once the subscription is active the session is reloaded, so its
 * token carries the plan and the app opens.
 *
 * Not modal in Base UI's sense: Clerk's checkout drawer portals outside the
 * popup, and a modal dialog would make it inert. The backdrop still covers
 * the app, and nothing dismisses the dialog.
 */
export const SubscribeDialog = () => {
  const clerk = useClerk();
  const { session } = useSession();
  const { has } = useAuth();
  const { organization } = useOrganization();
  const { data: subscription } = useSubscription({ for: "organization" });
  const canSubscribe = has({ permission: MANAGE_BILLING });

  // Clerk refetches the subscription when checkout finishes; the session
  // token still has the old claims until it's reloaded.
  const isActive =
    subscription?.subscriptionItems.some(
      (item) => item.plan.slug === PLAN_SLUG && item.status === "active"
    ) === true;
  useEffect(() => {
    if (isActive) {
      void session?.reload();
    }
  }, [isActive, session]);

  const name = organization?.name ?? "your organization";

  return (
    <Dialog open modal={false} disablePointerDismissal>
      <DialogContent showCloseButton={false} initialFocus={false}>
        <DialogHeader className="items-center text-center">
          <TileFan icons={[Mic01Icon, Note01Icon, CreditCardIcon]} />
          <DialogTitle>Subscribe to Replay</DialogTitle>
          <DialogDescription>
            {canSubscribe
              ? `$20 a month for ${name}, with everyone in it included. Cancel any time from the organization's settings.`
              : `${name} doesn't have a Replay subscription yet. Ask one of its admins to subscribe, or switch to an organization that has one.`}
          </DialogDescription>
        </DialogHeader>
        {canSubscribe ? (
          <DialogBody>
            {/* Room for the card's shadow, which the scroll area would clip. */}
            <div className="pb-3">
              <PricingTable for="organization" />
            </div>
          </DialogBody>
        ) : null}
        <DialogFooter className="items-center sm:justify-between">
          <OrganizationSwitcher
            hidePersonal
            createOrganizationMode="navigation"
            createOrganizationUrl="/create-organization"
            afterSelectOrganizationUrl="/"
          />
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
