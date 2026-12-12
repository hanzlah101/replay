import type {
  MeetingMoment,
  MeetingSummary,
} from "@server/modules/meetings/meetings.schemas";
import type { ReactNode } from "react";

import { MomentButton } from "@/modules/meetings/components/moment-button";
import type { SeekHandler } from "@/modules/meetings/components/moment-button";

const Section = ({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) =>
  count === 0 ? null : (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-baseline gap-2 text-base font-semibold tracking-tight">
        {title}
        <span className="text-muted-foreground font-sans text-xs font-normal tabular-nums">
          {count}
        </span>
      </h2>
      <ul className="flex flex-col gap-3.5">{children}</ul>
    </section>
  );

const Item = ({
  at,
  onSeek,
  children,
}: {
  at: MeetingMoment;
  onSeek: SeekHandler;
  children: ReactNode;
}) => (
  <li className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 flex-col gap-0.5 text-sm text-pretty">
      {children}
    </div>
    <MomentButton at={at} onSeek={onSeek} />
  </li>
);

/**
 * What came out of the meeting: the tasks people took on, what was decided
 * and what was left open, each with the moment it was said. One line says so
 * when nothing came out of it.
 */
export const MeetingInsights = ({
  summary: { actionItems, decisions, openQuestions },
  onSeek,
}: {
  summary: MeetingSummary;
  onSeek: SeekHandler;
}) => {
  if (actionItems.length + decisions.length + openQuestions.length === 0) {
    return (
      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold tracking-tight">Outcomes</h2>
        <p className="text-muted-foreground text-sm text-pretty">
          No decisions, action items or open questions came up in this meeting.
        </p>
      </section>
    );
  }
  return (
    <>
      <Section title="Action items" count={actionItems.length}>
        {actionItems.map(({ at, due, owner, task }) => (
          <Item key={`${at}-${task}`} at={at} onSeek={onSeek}>
            <p>{task}</p>
            <p className="text-muted-foreground text-xs">
              <span
                data-owned={owner !== null || undefined}
                className="data-owned:text-foreground data-owned:font-medium"
              >
                {owner ?? "Unassigned"}
              </span>
              {due === null ? null : ` · ${due}`}
            </p>
          </Item>
        ))}
      </Section>
      <Section title="Decisions" count={decisions.length}>
        {decisions.map(({ at, text }) => (
          <Item key={`${at}-${text}`} at={at} onSeek={onSeek}>
            <p>{text}</p>
          </Item>
        ))}
      </Section>
      <Section title="Open questions" count={openQuestions.length}>
        {openQuestions.map(({ at, text }) => (
          <Item key={`${at}-${text}`} at={at} onSeek={onSeek}>
            <p>{text}</p>
          </Item>
        ))}
      </Section>
    </>
  );
};
