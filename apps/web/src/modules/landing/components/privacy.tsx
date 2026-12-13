import { motion } from "motion/react";

import { RevealGroup, RevealItem } from "@/modules/landing/components/reveal";
import { reveal, stagger, VIEWPORT } from "@/modules/landing/lib/motion";

const ROWS = [
  {
    text: "Your microphone and the meeting's sound, as separate tracks while you record. When the call ends they're mixed into one recording, uploaded, and the copy on your computer is deleted.",
    dot: "bg-sky",
    where: "On your computer",
  },
  {
    text: "The speech model for live transcription on your computer, downloaded once during setup. Nothing is sent back.",
    dot: "bg-sky",
    where: "Also on your computer",
  },
  {
    text: "The recording, in a private bucket. Only the meeting's members can play it, through links that expire within hours.",
    dot: "bg-cobalt-hi",
    where: "In private storage",
  },
  {
    text: "The recording and the names of the people invited, sent from our server to the model that writes the notes, so owners are named as they were addressed. Its key never reaches your computer.",
    dot: "bg-signal-5",
    where: "For the notes",
  },
  {
    text: "A bot in your call. A public link to your recording. Anyone outside the meeting seeing it.",
    dot: "bg-live",
    where: "Never",
  },
] as const;

export const Privacy = () => (
  <section
    aria-labelledby="privacy-title"
    className="mx-auto grid max-w-6xl gap-12 px-4 py-24 sm:px-8 sm:py-32 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20"
    id="privacy"
  >
    <RevealGroup className="lg:sticky lg:top-28 lg:self-start">
      <RevealItem>
        <h2
          className="font-display-tight text-title font-bold text-balance"
          id="privacy-title"
        >
          What leaves your computer, and who sees it.
        </h2>
      </RevealItem>
      <RevealItem>
        <p className="text-muted-foreground mt-5 max-w-md text-lg text-pretty">
          A meeting belongs to the people in it. Here is exactly where its
          recording goes.
        </p>
      </RevealItem>
    </RevealGroup>
    <motion.dl
      className="divide-line border-line divide-y border-y"
      data-reveal
      initial="hidden"
      variants={stagger(0.08)}
      viewport={VIEWPORT}
      whileInView="shown"
    >
      {ROWS.map(({ dot, text, where }) => (
        <motion.div
          className="grid gap-2 py-6 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-8"
          key={where}
          variants={reveal}
        >
          <dt className="text-fg flex items-center gap-2.5 font-medium">
            <span aria-hidden className={`size-1.5 rounded-full ${dot}`} />
            {where}
          </dt>
          <dd className="text-muted-foreground text-pretty">{text}</dd>
        </motion.div>
      ))}
    </motion.dl>
  </section>
);
