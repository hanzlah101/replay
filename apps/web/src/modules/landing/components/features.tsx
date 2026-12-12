import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PlayIcon } from "@/modules/landing/components/icons";
import { speechPeaks } from "@/modules/landing/lib/demo-meeting";

const ME = speechPeaks(48, 3);
const THEM = speechPeaks(48, 11);
const RECAP = speechPeaks(32, 19);

const MiniBars = ({
  className,
  peaks,
}: {
  className: string;
  peaks: number[];
}) => (
  <span
    aria-hidden
    className={`flex h-8 flex-1 items-center justify-between ${className}`}
  >
    {peaks.map((peak, i) => (
      <span
        className="h-(--peak) w-1 shrink-0 rounded-full bg-current"
        // Peaks never reorder, so the index is a stable key.
        key={i}
        style={{ "--peak": `${peak * 100}%` }}
      />
    ))}
  </span>
);

const Tile = ({
  children,
  className,
  text,
  title,
}: {
  children: ReactNode;
  className: string;
  text: string;
  title: string;
}) => (
  <li
    className={`bg-panel flex flex-col justify-between gap-8 p-6 sm:p-8 ${className}`}
  >
    <div aria-hidden className="flex min-h-24 items-center">
      {children}
    </div>
    <div>
      <h3 className="font-display-tight text-fg text-2xl font-semibold">
        {title}
      </h3>
      <p className="text-muted-foreground mt-2 max-w-md text-pretty">{text}</p>
    </div>
  </li>
);

const Chip = ({ children }: { children: ReactNode }) => (
  <span className="text-fg ring-line rounded-full bg-white/6 px-3 py-1.5 text-sm ring-1 ring-inset">
    {children}
  </span>
);

export const Features = () => (
  <section
    aria-labelledby="features-title"
    className="mx-auto max-w-6xl px-4 py-24 sm:px-8 sm:py-32"
    id="features"
  >
    <h2
      className="font-display-tight text-title max-w-2xl font-bold text-balance"
      id="features-title"
    >
      Built for the meeting after the meeting.
    </h2>
    <p className="text-muted-foreground mt-5 max-w-xl text-lg text-pretty">
      Standups, planning, client calls. Replay keeps what was said and decided,
      and puts it in front of the people who need it.
    </p>

    <ul className="bg-line ring-line mt-14 grid grid-cols-1 gap-px overflow-hidden rounded-3xl ring-1 md:grid-cols-6">
      <Tile
        className="md:col-span-4"
        text="Replay records your microphone and the meeting's sound straight from macOS. It works with any call app, and nobody gets a “Notetaker has joined” message."
        title="Nothing joins the call"
      >
        <div className="flex w-full flex-col gap-3">
          <span className="text-fg flex items-center gap-2 text-sm">
            <span className="relative flex size-2.5">
              <span className="bg-live/70 absolute inset-0 animate-ping rounded-full motion-reduce:hidden" />
              <span className="bg-live relative size-2.5 rounded-full" />
            </span>
            Recording 12:04
          </span>
          <span className="flex items-center gap-4">
            <span className="text-muted-foreground w-12 text-sm">Me</span>
            <MiniBars className="text-sky" peaks={ME} />
          </span>
          <span className="flex items-center gap-4">
            <span className="text-muted-foreground w-12 text-sm">Them</span>
            <MiniBars className="text-cobalt-hi" peaks={THEM} />
          </span>
        </div>
      </Tile>

      <Tile
        className="md:col-span-2"
        text="Schedule a meeting and Replay starts recording at its time, while the app is open."
        title="Starts on time"
      >
        <div className="flex flex-col gap-2">
          <span className="text-muted-foreground text-sm">Design review</span>
          <Chip>Starts by itself at 10:00</Chip>
        </div>
      </Tile>

      <Tile
        className="md:col-span-3"
        text="Pick who's in the meeting from your organization. They get the recording and the notes, even if they missed the call, and you can add people afterwards."
        title="Shared with the people in it"
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex -space-x-2">
            {["A", "M", "P", "S"].map((initial, i) => (
              <span
                className="avatar text-fg ring-panel grid size-9 place-items-center rounded-full text-sm font-semibold ring-2"
                key={initial}
                style={{ "--tint": `${75 - i * 14}%` }}
              >
                {initial}
              </span>
            ))}
          </span>
          <Chip>Daniel added after the call</Chip>
        </div>
      </Tile>

      <Tile
        className="md:col-span-3"
        text="A short narrated summary of every meeting, for the walk to the next one."
        title="A recap you can listen to"
      >
        <div className="ring-line flex w-full max-w-sm items-center gap-4 rounded-2xl bg-white/4 p-3 ring-1 ring-inset">
          <span className={buttonVariants({ size: "icon-xl" })}>
            <PlayIcon />
          </span>
          <MiniBars className="text-sky/80" peaks={RECAP} />
          <span className="text-muted-foreground font-mono text-sm tabular-nums">
            01:04
          </span>
        </div>
      </Tile>

      <Tile
        className="md:col-span-3"
        text="Notes come with topics, decisions, action items and open questions. Every one links to the moment it was said."
        title="Notes that cite the moment"
      >
        <div className="flex items-start gap-3">
          <span className={buttonVariants({ size: "xs", variant: "outline" })}>
            <span className="tabular-nums">13:02</span>
          </span>
          <span>
            <span className="text-fg block">
              Ship the wallet buttons behind a flag
            </span>
            <span className="text-muted-foreground text-sm">
              Marco, by Friday
            </span>
          </span>
        </div>
      </Tile>

      <Tile
        className="md:col-span-3"
        text="Search every meeting you're in by title. Past meetings are grouped by day, upcoming ones wait at the top."
        title="Find it again"
      >
        <div className="text-fg ring-line w-full max-w-sm rounded-xl bg-white/4 px-4 py-3 ring-1 ring-inset">
          <span className="text-muted-foreground">Search</span>{" "}
          <span>pricing</span>
          <span className="bg-sky ml-px inline-block h-4 w-px translate-y-0.5 animate-pulse motion-reduce:animate-none" />
        </div>
      </Tile>
    </ul>
  </section>
);
