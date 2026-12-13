import {
  CalendarRemove01Icon,
  CloudUploadIcon,
  Mic01Icon,
  RecordIcon,
  RefreshIcon,
  SparklesIcon,
  StopIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import type { Meeting } from "@server/db/schema";
import { useMutation } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FormAlert } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { api, orpc } from "@/modules/common/lib/orpc";
import { queryClient } from "@/modules/common/lib/query-client";
import { Elapsed } from "@/modules/meetings/components/elapsed";
import { useMeetingActivity } from "@/modules/meetings/hooks/use-meeting-activity";
import { useNow } from "@/modules/meetings/hooks/use-now";
import { formatRelative } from "@/modules/meetings/lib/format";
import { finishMeeting, startMeeting } from "@/modules/meetings/lib/recorder";
import type { RecordingState } from "@/modules/meetings/lib/recorder";
import { AUTO_START_GRACE_MS } from "@/modules/meetings/meetings.constants";

const CONSENT =
  "Replay records your microphone and everything this computer plays. Let everyone on the call know they're being recorded.";

/** A spinner, a red recording light, or an icon. */
const PanelIcon = ({ icon }: { icon: IconSvgElement | "busy" | "live" }) => {
  if (icon === "busy") {
    return <Spinner className="size-4" />;
  }
  if (icon === "live") {
    return <span className="bg-destructive size-2.5 rounded-full" />;
  }
  return <HugeiconsIcon icon={icon} className="size-4.5" />;
};

const Panel = ({
  icon,
  title,
  children,
  action,
  error,
}: {
  icon: IconSvgElement | "busy" | "live";
  title: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  error?: string;
}) => (
  <Card>
    <CardContent>
      <div className="flex items-start gap-3.5">
        <div className="shadow-skeuo inset-ring-border bg-background dark:bg-input/30 text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-lg inset-ring">
          <PanelIcon icon={icon} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="text-sm font-medium tabular-nums">{title}</h2>
          <p className="text-muted-foreground text-sm">{children}</p>
        </div>
        {action}
      </div>
      <FormAlert message={error} />
    </CardContent>
  </Card>
);

interface StateProps {
  meeting: Meeting;
  isHost: boolean;
  recordingState: RecordingState | undefined;
}

const Scheduled = ({ meeting, isHost }: StateProps) => {
  const activity = useMeetingActivity(meeting.id);
  const isBusy = activity?.status === "busy";
  const now = useNow(30_000);
  // Mirrors `useAutoStart`: on time, and not after a failed start.
  const startsItself =
    activity === undefined &&
    now - meeting.scheduledFor.getTime() <= AUTO_START_GRACE_MS;

  if (!isHost) {
    return (
      <Panel icon={Mic01Icon} title="Not started yet">
        The host records it from their computer. You&rsquo;ll get the recording
        and its summary here.
      </Panel>
    );
  }
  return (
    <Panel
      icon={isBusy ? "busy" : Mic01Icon}
      title={titleOf(isBusy, startsItself, meeting.scheduledFor, now)}
      error={activity?.status === "failed" ? activity.error : undefined}
      action={
        <Button
          loading={isBusy}
          onClick={() => {
            void startMeeting(meeting.id);
          }}
        >
          <HugeiconsIcon icon={RecordIcon} data-icon="inline-start" />
          Start meeting
        </Button>
      }
    >
      {startsItself
        ? "Replay starts recording by itself then, while it's open, or start it now. "
        : null}
      {CONSENT}
    </Panel>
  );
};

const titleOf = (
  isBusy: boolean,
  startsItself: boolean,
  scheduledFor: Date,
  now: number
) => {
  if (isBusy) {
    return "Starting…";
  }
  return startsItself
    ? `Starts by itself ${formatRelative(scheduledFor, now)}`
    : "Ready when you are";
};

const Live = ({ meeting, isHost, recordingState }: StateProps) => {
  const activity = useMeetingActivity(meeting.id);

  if (!isHost) {
    return (
      <Panel icon="live" title="Live now">
        The host is recording it. The recording and its summary appear here once
        it ends.
      </Panel>
    );
  }
  const endButton = (
    <Button
      variant="destructive"
      loading={activity?.status === "busy"}
      onClick={() => {
        void finishMeeting(meeting.id);
      }}
    >
      <HugeiconsIcon icon={StopIcon} data-icon="inline-start" />
      End meeting
    </Button>
  );
  const error = activity?.status === "failed" ? activity.error : undefined;

  if (activity?.status === "busy") {
    return (
      <Panel icon="busy" title="Saving the recording…" action={endButton}>
        Mixing your microphone with the call&rsquo;s audio.
      </Panel>
    );
  }
  if (recordingState === "recording") {
    return (
      <Panel
        icon="live"
        title={
          meeting.startedAt === null ? (
            "Recording"
          ) : (
            <>
              Recording · <Elapsed since={meeting.startedAt} />
            </>
          )
        }
        action={endButton}
        error={error}
      >
        {CONSENT}
      </Panel>
    );
  }
  return (
    <Panel
      icon={Mic01Icon}
      title="Not recording on this computer"
      action={endButton}
      error={error}
    >
      Replay stopped recording, maybe because it quit. End the meeting to upload
      what was saved.
    </Panel>
  );
};

const Uploading = ({ meeting, isHost, recordingState }: StateProps) => {
  const activity = useMeetingActivity(meeting.id);

  if (!isHost) {
    return (
      <Panel icon="busy" title="Uploading the recording…">
        The host&rsquo;s computer is uploading it. The summary follows.
      </Panel>
    );
  }
  if (activity?.status === "busy") {
    return (
      <Panel icon="busy" title="Uploading the recording…">
        It keeps going in the background while you use the rest of Replay.
      </Panel>
    );
  }
  const error = activity?.status === "failed" ? activity.error : undefined;
  if (recordingState === "saved") {
    return (
      <Panel
        icon={CloudUploadIcon}
        title="Recording not uploaded"
        error={error}
        action={
          <Button
            variant="outline"
            onClick={() => {
              void finishMeeting(meeting.id);
            }}
          >
            <HugeiconsIcon icon={RefreshIcon} data-icon="inline-start" />
            Upload
          </Button>
        }
      >
        The recording is saved on this computer. Upload it to get the summary.
      </Panel>
    );
  }
  return (
    <Panel
      icon={CloudUploadIcon}
      title="No recording on this computer"
      error={error}
    >
      The recording was lost before it could be saved.
    </Panel>
  );
};

const SummaryFailed = ({ meeting, isHost }: StateProps) => {
  const retry = useMutation({
    mutationFn: async () => {
      await api.meetings.retrySummary({ id: meeting.id });
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: orpc.meetings.key() });
    },
  });

  return (
    <Panel
      icon={SparklesIcon}
      title="The summary couldn't be written"
      error={retry.error?.message}
      action={
        isHost ? (
          <Button
            variant="outline"
            loading={retry.isPending}
            onClick={() => {
              retry.mutate();
            }}
          >
            <HugeiconsIcon icon={RefreshIcon} data-icon="inline-start" />
            Try again
          </Button>
        ) : undefined
      }
    >
      The recording is safe.{" "}
      {isHost ? "Try again in a moment." : "The host can try again."}
    </Panel>
  );
};

/**
 * What's happening with the meeting's recording, and the host's controls for
 * it: start, end, retry an upload or a summary. Nothing for a meeting that's
 * ready.
 */
export const MeetingRecording = (props: StateProps) => {
  const { meeting } = props;
  if (meeting.status === "scheduled") {
    return <Scheduled {...props} />;
  }
  if (meeting.status === "live") {
    return <Live {...props} />;
  }
  if (meeting.status === "processing" && meeting.audioKey === null) {
    return <Uploading {...props} />;
  }
  if (meeting.status === "processing") {
    return (
      <Panel icon="busy" title="Writing the summary…">
        The agent is listening to the recording. This takes a minute or two.
      </Panel>
    );
  }
  if (meeting.status === "failed") {
    return <SummaryFailed {...props} />;
  }
  if (meeting.status === "cancelled") {
    return (
      <Panel icon={CalendarRemove01Icon} title="This meeting was cancelled">
        The host cancelled it before it started, so there&rsquo;s no recording
        or summary.
      </Panel>
    );
  }
  return null;
};
