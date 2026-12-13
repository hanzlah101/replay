import {
  ArrowRight01Icon,
  Mic01Icon,
  SparklesIcon,
  SquareLock02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useNavigate } from "@tanstack/react-router";
import { ViewTransition, startTransition, useState } from "react";

import forgotPasswordArt from "@/assets/auth/forgot-password.webp";
import signInArt from "@/assets/auth/sign-in.webp";
import signUpArt from "@/assets/auth/sign-up.webp";
import logoTile from "@/assets/logo-tile.svg";
import { Button } from "@/components/ui/button";
import { EmptyMedia } from "@/components/ui/empty";
import { cn } from "@/lib/utils";
import { ArtPanel } from "@/modules/common/components/art-panel";
import { markOnboarded } from "@/modules/onboarding/lib/onboarding";

/** What Replay does, one step per artwork. */
const STEPS = [
  {
    art: signInArt,
    caption: {
      body: "Replay listens from your laptop and writes a live transcript, with you as Me and everyone else as Them.",
      title: "Every meeting, to go.",
    },
    icon: Mic01Icon,
    summary: "From your computer, with no bot in the call.",
    title: "Records every call",
  },
  {
    art: signUpArt,
    caption: {
      body: "When the call ends, your rough notes become full notes, a short recap video and tickets you approve before they're sent.",
      title: "The follow-up, done.",
    },
    icon: SparklesIcon,
    summary: "Notes, a recap video and Jira tickets.",
    title: "Does the follow-up",
  },
  {
    art: forgotPasswordArt,
    caption: {
      body: "Transcripts and notes stay on this computer. The recording and its summary go only to the people in the meeting.",
      title: "Your meetings stay yours.",
    },
    icon: SquareLock02Icon,
    summary: "Shared only with the meeting's members.",
    title: "Private to the meeting",
  },
] as const;

/** First run only: what Replay does, then on to the permissions it needs. */
export const WelcomePage = () => {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  // `index` only ever holds a valid step.
  const step = STEPS[index] ?? STEPS[0];
  const isLast = index === STEPS.length - 1;

  // <ViewTransition> only animates updates made in a transition.
  const show = (next: number) => {
    startTransition(() => {
      setIndex(next);
    });
  };

  const advance = async () => {
    if (!isLast) {
      show(index + 1);
      return;
    }
    markOnboarded();
    await navigate({ replace: true, to: "/permissions" });
  };

  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <ViewTransition update="auth-art">
        <ArtPanel
          art={step.art}
          title={step.caption.title}
          body={step.caption.body}
        />
      </ViewTransition>
      <section className="flex flex-col items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-sm flex-col gap-8">
          <img src={logoTile} alt="" className="size-12" />
          <div className="flex flex-col gap-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">
              Welcome to Replay
            </h1>
            <p className="text-muted-foreground text-sm text-pretty">
              Notes, recap video and Jira tickets from every meeting, made on
              your computer.
            </p>
          </div>
          <ol className="flex flex-col gap-1">
            {STEPS.map(({ icon, summary, title }, stepIndex) => (
              <li key={title}>
                <button
                  type="button"
                  aria-current={stepIndex === index ? "step" : undefined}
                  onClick={() => {
                    show(stepIndex);
                  }}
                  className={cn(
                    "focus-visible:ring-ring/40 flex w-full items-center gap-4 rounded-xl p-3 text-left outline-none focus-visible:ring-3",
                    stepIndex === index
                      ? "bg-card shadow-skeuo inset-ring-border inset-ring"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <EmptyMedia variant="icon" className="mb-0 size-10">
                    <HugeiconsIcon icon={icon} className="size-5" />
                  </EmptyMedia>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-foreground text-sm font-medium">
                      {title}
                    </span>
                    <span className="text-muted-foreground text-sm">
                      {summary}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <Button
            size="xl"
            className="w-full"
            onClick={() => {
              void advance();
            }}
          >
            {isLast ? "Set up Replay" : "Next"}
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              data-icon="inline-end"
              aria-hidden="true"
            />
          </Button>
        </div>
      </section>
    </main>
  );
};
