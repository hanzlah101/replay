import { motion } from "motion/react";
import type { ReactNode } from "react";

import { PlusIcon } from "@/modules/landing/components/icons";
import { RevealGroup, RevealItem } from "@/modules/landing/components/reveal";
import { SITE_URL } from "@/modules/landing/landing.constants";
import { reveal, stagger, VIEWPORT } from "@/modules/landing/lib/motion";

const QUESTIONS: { answer: ReactNode; question: string }[] = [
  {
    answer: (
      <>
        It installs the latest release the right way for your computer, without
        the security warning a browser download gets. Run it again to update.
        You can read the{" "}
        <a
          className="text-fg decoration-line-strong hover:decoration-fg underline underline-offset-4"
          href={`${SITE_URL}/install.sh`}
          rel="noreferrer"
          target="_blank"
        >
          Mac and Linux script
        </a>{" "}
        or the{" "}
        <a
          className="text-fg decoration-line-strong hover:decoration-fg underline underline-offset-4"
          href={`${SITE_URL}/install.ps1`}
          rel="noreferrer"
          target="_blank"
        >
          Windows script
        </a>{" "}
        before you run it.
      </>
    ),
    question: "Why a command instead of a download?",
  },
  {
    answer:
      "Mac, Windows and Linux. Pick yours in the install command; it checks the rest.",
    question: "Which computers does it run on?",
  },
  {
    answer:
      "If your computer asks, you let Replay use the microphone and the meeting's sound. Then it downloads its speech model once (874 MB). After that you sign in, and create or join your organization.",
    question: "What happens the first time I open it?",
  },
  {
    answer:
      "No. Only the host records, from their own computer, in any call app. The people they add open the meeting in Replay with their own account in the same organization.",
    question: "Does everyone in the call need Replay?",
  },
  {
    answer:
      "Only its members: the host and the people they added. Nobody else in your organization can find it, and there are no public links.",
    question: "Who can see a meeting?",
  },
  {
    answer:
      "A live transcript on your computer with you and them labelled, your typed notes expanded with what was said, a 60–90 second recap video cut from the real recording, and Jira tickets that are sent only after you approve them.",
    question: "What's coming next?",
  },
];

export const Faq = () => (
  <section
    aria-labelledby="faq-title"
    className="mx-auto grid max-w-6xl gap-12 px-4 py-24 sm:px-8 sm:py-32 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20"
    id="faq"
  >
    <RevealGroup className="lg:sticky lg:top-28 lg:self-start">
      <RevealItem>
        <h2
          className="font-display-tight text-title font-bold text-balance"
          id="faq-title"
        >
          Questions, answered.
        </h2>
      </RevealItem>
    </RevealGroup>
    <motion.div
      className="divide-line border-line divide-y border-y"
      data-reveal
      initial="hidden"
      variants={stagger(0.06)}
      viewport={VIEWPORT}
      whileInView="shown"
    >
      {QUESTIONS.map(({ answer, question }) => (
        <motion.details className="group" key={question} variants={reveal}>
          <summary className="text-fg hover:text-sky flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-medium transition-colors duration-200 [&::-webkit-details-marker]:hidden">
            {question}
            <span className="ring-line group-open:bg-fg/6 grid size-8 shrink-0 place-items-center rounded-full ring-1 transition-colors duration-200 ring-inset">
              <PlusIcon className="text-muted-foreground size-4 transition-transform duration-300 ease-out group-open:rotate-45 motion-reduce:transition-none" />
            </span>
          </summary>
          <div className="text-muted-foreground max-w-prose pb-6 text-pretty">
            {answer}
          </div>
        </motion.details>
      ))}
    </motion.div>
  </section>
);
