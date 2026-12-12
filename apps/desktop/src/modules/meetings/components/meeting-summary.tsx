import type { MeetingSummary as Summary } from "@server/modules/meetings/meetings.schemas";

import { MomentButton } from "@/modules/meetings/components/moment-button";
import type { SeekHandler } from "@/modules/meetings/components/moment-button";

/**
 * The summary's narrative: the overview, then the topics in the order they
 * came up, each with the moment it starts at. `activeTopic` is the index of
 * the topic being played, or -1.
 */
export const MeetingSummary = ({
  summary,
  activeTopic,
  onSeek,
}: {
  summary: Summary;
  activeTopic: number;
  onSeek: SeekHandler;
}) => (
  <div className="flex flex-col gap-10">
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold tracking-tight">Overview</h2>
      <p className="max-w-[70ch] text-base/relaxed text-pretty">
        {summary.overview}
      </p>
    </section>

    {summary.topics.length === 0 ? null : (
      <section className="flex flex-col gap-5">
        <h2 className="text-lg font-semibold tracking-tight">Topics</h2>
        <ol className="flex flex-col gap-7">
          {summary.topics.map((topic, index) => (
            <li
              key={`${topic.at}-${topic.title}`}
              className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-4"
            >
              <div className="flex h-6 items-center">
                <MomentButton
                  at={topic.at}
                  onSeek={onSeek}
                  isActive={index === activeTopic}
                />
              </div>
              <div className="flex max-w-[70ch] flex-col gap-2">
                <h3 className="font-sans text-base/6 font-semibold">
                  {topic.title}
                </h3>
                <ul className="marker:text-muted-foreground/50 flex list-disc flex-col gap-1.5 pl-4 text-sm/relaxed">
                  {topic.points.map((point) => (
                    <li key={point} className="pl-1 text-pretty">
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </section>
    )}
  </div>
);
