import { motion } from "motion/react";
import type { Variants } from "motion/react";

import { buttonVariants } from "@/components/ui/button";
import { RevealGroup, RevealItem } from "@/modules/landing/components/reveal";
import { PRICE_PER_MONTH } from "@/modules/landing/landing.constants";
import {
  EASE_OUT,
  reveal,
  stagger,
  VIEWPORT,
} from "@/modules/landing/lib/motion";

const INCLUDED = [
  "Record any call from your computer, with no bot",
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

// A line drawn left to right: a tick, or a strike through what isn't charged.
const draw: Variants = {
  hidden: { pathLength: 0 },
  shown: { pathLength: 1, transition: { duration: 0.4, ease: EASE_OUT } },
};

const strike: Variants = {
  hidden: { scaleX: 0 },
  shown: { scaleX: 1, transition: { duration: 0.45, ease: EASE_OUT } },
};

const DrawnCheck = () => (
  <svg
    aria-hidden
    className="text-sky mt-0.5 size-5 shrink-0"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={1.75}
    viewBox="0 0 24 24"
  >
    <motion.path d="m5 12.5 4.5 4.5L19 7.5" variants={draw} />
  </svg>
);

export const Pricing = () => (
  <section
    aria-labelledby="pricing-title"
    className="mx-auto grid max-w-6xl items-start gap-12 px-4 py-24 sm:px-8 sm:py-32 lg:grid-cols-2 lg:gap-20"
    id="pricing"
  >
    <RevealGroup>
      <RevealItem>
        <h2
          className="font-display-tight text-title font-bold text-balance"
          id="pricing-title"
        >
          One plan, with everything in it.
        </h2>
      </RevealItem>
      <RevealItem>
        <p className="text-muted-foreground mt-5 max-w-md text-lg text-pretty">
          One price for your organization, with everyone in it included. Every
          feature is in it, and there is nothing to unlock later.
        </p>
      </RevealItem>
      <RevealItem className="mt-10">
        <p className="text-muted-foreground text-sm">
          What you won&apos;t pay for
        </p>
        <motion.ul
          className="mt-3 flex flex-wrap gap-2"
          variants={stagger(0.12, 0.3)}
        >
          {NOT_CHARGED.map((item) => (
            <li
              className="text-muted-foreground ring-line relative rounded-full px-3 py-1.5 text-sm ring-1 ring-inset"
              key={item}
            >
              <s className="no-underline">{item}</s>
              <motion.span
                aria-hidden
                className="bg-faint absolute inset-x-2.5 top-1/2 h-px origin-left"
                variants={strike}
              />
            </li>
          ))}
        </motion.ul>
      </RevealItem>
    </RevealGroup>

    <motion.div
      className="surface rounded-3xl p-8 sm:p-10"
      data-reveal
      initial="hidden"
      variants={reveal}
      viewport={VIEWPORT}
      whileInView="shown"
    >
      <p className="text-fg font-medium">Replay</p>
      <p className="mt-6 flex items-baseline gap-2">
        <span className="font-display-tight text-fg text-7xl font-bold tabular-nums">
          ${PRICE_PER_MONTH}
        </span>
        <span className="text-muted-foreground">
          per month, for your whole organization
        </span>
      </p>
      <motion.ul
        className="mt-8 flex flex-col gap-3.5"
        variants={stagger(0.08, 0.35)}
      >
        {INCLUDED.map((item) => (
          <li className="text-fg/90 flex gap-3 text-pretty" key={item}>
            <DrawnCheck />
            {item}
          </li>
        ))}
      </motion.ul>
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
    </motion.div>
  </section>
);
