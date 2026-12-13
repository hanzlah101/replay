import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import type { api } from "@/modules/common/lib/orpc";
import {
  CancelMeetingDialog,
  EditMeetingDialog,
  ShareMeetingDialog,
} from "@/modules/meetings/components/meeting-actions";
import { MeetingInsights } from "@/modules/meetings/components/meeting-insights";
import { MeetingPeople } from "@/modules/meetings/components/meeting-people";
import { MeetingPlayer } from "@/modules/meetings/components/meeting-player";
import { MeetingRecap } from "@/modules/meetings/components/meeting-recap";
import { MeetingRecording } from "@/modules/meetings/components/meeting-recording";
import { MeetingStatusBadge } from "@/modules/meetings/components/meeting-status-badge";
import { MeetingSummary } from "@/modules/meetings/components/meeting-summary";
import { useMeetingPlayer } from "@/modules/meetings/hooks/use-meeting-player";
import { useNow } from "@/modules/meetings/hooks/use-now";
import type { OrganizationMember } from "@/modules/meetings/hooks/use-organization-members";
import { formatDuration, formatRelative } from "@/modules/meetings/lib/format";
import type { RecordingState } from "@/modules/meetings/lib/recorder";
import { topicAt } from "@/modules/meetings/lib/topics";

/** How often "in 12 minutes" is brought up to date. */
const CLOCK_MS = 60_000;

const WHEN = new Intl.DateTimeFormat(undefined, {
  dateStyle: "full",
  timeStyle: "short",
});

/** The notes beside what came out of them and who's in the meeting. */
export const MEETING_COLUMNS =
  "grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_18rem]";

/** A meeting as `meetings.get` returns it. */
export type MeetingDetail = Awaited<ReturnType<typeof api.meetings.get>>;

export const BackLink = () => (
  <Button
    variant="ghost"
    size="sm"
    className="-ml-2 self-start"
    render={<Link to="/" />}
    nativeButton={false}
  >
    <HugeiconsIcon icon={ArrowLeft01Icon} data-icon="inline-start" />
    Meetings
  </Button>
);

/** How long the recording runs: measured, or else the time between start and end. */
const durationOf = ({ endedAt, startedAt, waveform }: MeetingDetail) => {
  if (waveform) {
    return waveform.durationSeconds;
  }
  return startedAt && endedAt
    ? (endedAt.getTime() - startedAt.getTime()) / 1000
    : null;
};

/**
 * The meeting's title, with its status unless it's simply done, over when it
 * happened (or will), how long it ran and the language it was held in; and
 * the host's actions for the state it's in.
 */
const MeetingHeader = ({
  meeting,
  isHost,
}: {
  meeting: MeetingDetail;
  isHost: boolean;
}) => {
  const now = useNow(CLOCK_MS);
  const isScheduled = meeting.status === "scheduled";
  // Sharing waits for the recording to be done: a scheduled meeting edits its
  // people in the Edit dialog, and a live one has nothing to share yet.
  const canShare =
    meeting.status === "processing" ||
    meeting.status === "ready" ||
    meeting.status === "failed";
  const at = meeting.startedAt ?? meeting.scheduledFor;
  const duration = durationOf(meeting);
  const language = meeting.summary?.spokenLanguage;
  const facts = [
    isScheduled ? formatRelative(at, now) : null,
    duration === null ? null : formatDuration(duration),
    language === undefined || language === "None" ? null : language,
  ].filter((fact) => fact !== null);

  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-3xl font-semibold tracking-tight break-words">
            {meeting.title}
          </h1>
          {meeting.status === "ready" ? null : (
            <MeetingStatusBadge status={meeting.status} />
          )}
        </div>
        <p className="text-muted-foreground text-sm">
          <time dateTime={at.toISOString()}>{WHEN.format(at)}</time>
          {facts.map((fact) => ` · ${fact}`)}
        </p>
      </div>
      {isHost && (isScheduled || canShare) ? (
        <div className="flex flex-wrap gap-2">
          {isScheduled ? <EditMeetingDialog meeting={meeting} /> : null}
          {canShare ? <ShareMeetingDialog meeting={meeting} /> : null}
          {isScheduled ? <CancelMeetingDialog meetingId={meeting.id} /> : null}
        </div>
      ) : null}
    </header>
  );
};

/**
 * A recorded meeting: the player, pinned under the toolbar while the page
 * scrolls, over the notes. The moments in the notes play the recording from
 * there, and the topic being played is marked.
 */
const MeetingNotes = ({
  meeting,
  audioUrl,
  status,
  people,
  onReload,
  isReloading,
}: {
  meeting: MeetingDetail;
  audioUrl: string;
  /** The recording's status panel, when it has one. */
  status: ReactNode;
  people: ReactNode;
  /** Fetches the meeting again, for a fresh link to its recording. */
  onReload: () => Promise<MeetingDetail | undefined>;
  isReloading: boolean;
}) => {
  const player = useMeetingPlayer({
    src: audioUrl,
    waveform: meeting.waveform,
  });
  const { summary } = meeting;
  const topics = summary?.topics ?? [];
  const { isPlaying, seconds } = player.state;
  const hasStarted = isPlaying || seconds > 0;
  const handleSeek = player.playFrom;
  const handleReload = async () => {
    const fresh = await onReload();
    if (fresh !== undefined && fresh.audioUrl !== null) {
      player.reload({ src: fresh.audioUrl, waveform: fresh.waveform });
    }
  };

  return (
    <>
      {/* The backing hides the notes as they scroll under the player, and
          fades them out below it. */}
      <div className="bg-background after:from-background sticky top-13 z-30 -my-3 py-3 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:bg-linear-to-b after:to-transparent">
        <MeetingPlayer
          player={player}
          topics={topics}
          isReloading={isReloading}
          onReload={() => {
            void handleReload();
          }}
        />
      </div>
      <div className={MEETING_COLUMNS}>
        <div className="flex flex-col gap-8">
          {status}
          {summary === null ? null : (
            <MeetingSummary
              summary={summary}
              activeTopic={hasStarted ? topicAt(topics, seconds) : -1}
              onSeek={handleSeek}
            />
          )}
          {meeting.narrationUrl === null ||
          meeting.narrationWaveform === null ? null : (
            <MeetingRecap
              src={meeting.narrationUrl}
              waveform={meeting.narrationWaveform}
            />
          )}
        </div>
        <aside className="flex flex-col gap-8">
          {summary === null ? null : (
            <MeetingInsights summary={summary} onSeek={handleSeek} />
          )}
          {people}
        </aside>
      </div>
    </>
  );
};

/**
 * A meeting: when it is and who's in it; the host's controls to edit,
 * cancel, start, end and share it; then, once it's recorded, the player and
 * the notes the agent wrote from it.
 */
export const MeetingView = ({
  meeting,
  isHost,
  recordingState,
  members,
  isLoadingMembers,
  onReload,
  isReloading,
}: {
  meeting: MeetingDetail;
  isHost: boolean;
  /** What this computer holds of the meeting's recording; undefined while it's read. */
  recordingState: RecordingState | undefined;
  members: OrganizationMember[];
  isLoadingMembers: boolean;
  /** Fetches the meeting again, for a fresh link to its recording. */
  onReload: () => Promise<MeetingDetail | undefined>;
  isReloading: boolean;
}) => {
  const status =
    meeting.status === "ready" ? null : (
      <MeetingRecording
        meeting={meeting}
        isHost={isHost}
        recordingState={recordingState}
      />
    );
  const people = (
    <MeetingPeople
      memberIds={meeting.memberIds}
      hostId={meeting.createdBy}
      members={members}
      isLoading={isLoadingMembers}
    />
  );

  return (
    <article className="flex w-full flex-col gap-8">
      <BackLink />
      <MeetingHeader meeting={meeting} isHost={isHost} />
      {meeting.audioUrl === null ? (
        <div className={MEETING_COLUMNS}>
          {status}
          <aside>{people}</aside>
        </div>
      ) : (
        <MeetingNotes
          meeting={meeting}
          audioUrl={meeting.audioUrl}
          status={status}
          people={people}
          isReloading={isReloading}
          onReload={onReload}
        />
      )}
    </article>
  );
};
