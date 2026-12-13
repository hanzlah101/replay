import type { MeetingWaveform } from "@server/modules/meetings/meetings.schemas";
import { invoke } from "@tauri-apps/api/core";

import { FALLBACK_ERROR } from "@/modules/auth/lib/errors";
import { api, orpc } from "@/modules/common/lib/orpc";
import { queryClient } from "@/modules/common/lib/query-client";

/** Mirrors `RecordingState` in `src-tauri/src/recorder.rs`. */
export type RecordingState = "recording" | "saved" | "none";

/**
 * Starting and finishing a meeting run in the background, wherever the user
 * goes next. Finishing is several steps: stop recording, mark it ended,
 * upload the audio, confirm the upload, delete this computer's copy. Each skips
 * itself when it's already done, so a retry picks up where a failure left off.
 */
export type MeetingAction = "start" | "finish";

export type MeetingActivity =
  | { status: "busy"; action: MeetingAction }
  | { status: "failed"; action: MeetingAction; error: string };

const activities = new Map<string, MeetingActivity>();
const listeners = new Set<() => void>();

const setActivity = (meetingId: string, next: MeetingActivity | undefined) => {
  if (next === undefined) {
    activities.delete(meetingId);
  } else {
    activities.set(meetingId, next);
  }
  for (const listener of listeners) {
    listener();
  }
};

export const subscribeMeetingActivity = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getMeetingActivity = (meetingId: string) =>
  activities.get(meetingId);

export const recordingStateKey = (meetingId: string) =>
  ["recording-state", meetingId] as const;

export const getRecordingState = async (meetingId: string) =>
  await invoke<RecordingState>("recording_state", { meetingId });

const refresh = async (meetingId: string) => {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: recordingStateKey(meetingId) }),
    queryClient.invalidateQueries({ queryKey: orpc.meetings.key() }),
  ]);
};

/** Rust and the API both reject with messages written for the user. */
const messageOf = (error: unknown) => {
  if (typeof error === "string") {
    return error;
  }
  return error instanceof Error ? error.message : FALLBACK_ERROR;
};

const run = async (
  meetingId: string,
  action: MeetingAction,
  steps: () => Promise<void>
) => {
  if (getMeetingActivity(meetingId)?.status === "busy") {
    return;
  }
  setActivity(meetingId, { action, status: "busy" });
  try {
    await steps();
    setActivity(meetingId, undefined);
  } catch (error) {
    setActivity(meetingId, {
      action,
      error: messageOf(error),
      status: "failed",
    });
  } finally {
    await refresh(meetingId);
  }
};

/** Starts recording on this computer, then marks the meeting live. */
export const startMeeting = async (meetingId: string) => {
  await run(meetingId, "start", async () => {
    await invoke("start_recording", { meetingId });
    try {
      await api.meetings.start({ id: meetingId });
    } catch (error) {
      // Don't leave this computer recording a meeting that never went live.
      await invoke("stop_recording", { meetingId }).catch(console.error);
      throw error;
    }
  });
};

/** Ends the meeting and uploads its audio. Safe to call again after a failure. */
export const finishMeeting = async (meetingId: string) => {
  await run(meetingId, "finish", async () => {
    if ((await getRecordingState(meetingId)) === "recording") {
      await invoke("stop_recording", { meetingId });
    }
    const meeting = await api.meetings.get({ id: meetingId });
    if (meeting.status === "live") {
      await api.meetings.end({ id: meetingId });
    }
    if (meeting.audioKey === null) {
      const { url } = await api.meetings.uploadUrl({ id: meetingId });
      const waveform = await invoke<MeetingWaveform | null>(
        "upload_recording",
        { meetingId, url }
      );
      await api.meetings.uploaded({ id: meetingId, waveform });
    }
    // The server has the recording now, so this computer's copy can go.
    await invoke("discard_recording", { meetingId });
  });
};
