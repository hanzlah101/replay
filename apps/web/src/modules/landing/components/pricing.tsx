import { buttonVariants } from "@/components/ui/button";
import { CheckIcon } from "@/modules/landing/components/icons";
import { PRICE_PER_MONTH } from "@/modules/landing/landing.constants";

const INCLUDED = [
  "Record any call from your Mac, with no bot",
  "Notes for every meeting: topics, decisions, action items, open questions",
  "A narrated recap of every meeting",
  "Recordings shared with the members you choose",
  "Private storage with expiring links",
  "Meetings that start themselves on schedule",
] as const;

const NOT_CHARGED = [
  "Per-seat fees",
  "Setup fees",
  "Add-ons",
  "Per-minute charges",
] as const;

export const Pricing = () => (
  <section
    aria-labelledby="pricing-title"
    className="mx-auto grid max-w-6xl items-start gap-12 px-4 py-24 sm:px-8 sm:py-32 lg:grid-cols-2 lg:gap-20"
    id="pricing"
  >
    <div>
      <h2
        className="font-display-tight text-title font-bold text-balance"
        id="pricing-title"
      >
        One plan, with everything in it.
      </h2>
      <p className="text-muted-foreground mt-5 max-w-md text-lg text-pretty">
        One price for your organization, with everyone in it included. Every
        feature is in it, and there is nothing to unlock later.
      </p>
      <div className="mt-10">
        <p className="text-muted-foreground text-sm">
          What you won&apos;t pay for
        </p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {NOT_CHARGED.map((item) => (
            <li
              className="text-muted-foreground decoration-faint ring-line rounded-full px-3 py-1.5 text-sm line-through ring-1 ring-inset"
              key={item}
            >
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>

    <div className="surface rounded-3xl p-8 sm:p-10">
      <p className="text-fg font-medium">Replay</p>
      <p className="mt-6 flex items-baseline gap-2">
        <span className="font-display-tight text-fg text-7xl font-bold tabular-nums">
          ${PRICE_PER_MONTH}
        </span>
        <span className="text-muted-foreground">
          per month, for your whole organization
        </span>
      </p>
      <ul className="mt-8 flex flex-col gap-3.5">
        {INCLUDED.map((item) => (
          <li className="text-fg/90 flex gap-3 text-pretty" key={item}>
            <CheckIcon className="text-sky mt-0.5 size-5 shrink-0" />
            {item}
          </li>
        ))}
      </ul>
      <a
        className={buttonVariants({ className: "mt-10 w-full", size: "xl" })}
        href="#install"
      >
        Install Replay
      </a>
      <p className="text-muted-foreground mt-4 text-center text-sm">
        An admin subscribes in the app. Cancel any time from your
        organization&apos;s billing settings.
      </p>
    </div>
  </section>
);
