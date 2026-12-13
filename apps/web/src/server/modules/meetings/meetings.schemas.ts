import { z } from "zod";

import type { MeetingStatus } from "@/server/db/schema";

export const MEETING_TITLE_MAX_LENGTH = 120;
/** Clerk looks up at most 100 user IDs per request. */
export const MEETING_MEMBERS_MAX = 100;

export const meetingTitleSchema = z
  .string()
  .trim()
  .min(1, { error: "Name your meeting." })
  .max(MEETING_TITLE_MAX_LENGTH, {
    error: `Use at most ${MEETING_TITLE_MAX_LENGTH} characters.`,
  });

/** Clerk user IDs of the people to add, besides the host (always a member). */
export const meetingMemberIdsSchema = z
  .array(z.string().min(1))
  .max(MEETING_MEMBERS_MAX, {
    error: `Add at most ${MEETING_MEMBERS_MAX} people.`,
  });

const meetingIdSchema = z.object({ id: z.uuid() });

export const createMeetingSchema = z.object({
  memberIds: meetingMemberIdsSchema,
  /** When it's planned for. Null starts it now. */
  scheduledFor: z.date().nullable(),
  title: meetingTitleSchema,
});

/**
 * The host's changes. Title and time change only while it's scheduled;
 * members change any time before it's cancelled, so people can be given
 * access to the audio and summary afterwards.
 */
export const updateMeetingSchema = meetingIdSchema.extend({
  memberIds: meetingMemberIdsSchema.optional(),
  scheduledFor: z.date().optional(),
  title: meetingTitleSchema.optional(),
});

export const getMeetingSchema = meetingIdSchema;
export const meetingActionSchema = meetingIdSchema;

const meetingQuerySchema = z
  .string()
  .trim()
  .max(MEETING_TITLE_MAX_LENGTH)
  .optional()
  .transform((value) => (value === "" ? undefined : value));

/** The meetings that are live or still to come. */
export const upcomingMeetingsSchema = z.object({
  /** Matches anywhere in the title, ignoring case. Blank means no filter. */
  query: meetingQuerySchema,
});

/** The meetings that are over, newest first. */
export const listMeetingsSchema = upcomingMeetingsSchema.extend({
  /** Where the previous page ended: its last meeting's time and ID. */
  cursor: z.object({ at: z.date(), id: z.uuid() }).optional(),
});

/** The most loudness values a recording's waveform holds. */
export const WAVEFORM_PEAKS_MAX = 1000;

/**
 * A recording's outline: how long it is and how loud it gets, as evenly
 * spaced values from 0 to 1. The host's computer computes it while encoding, so
 * players draw the waveform without downloading and decoding the audio.
 */
export const meetingWaveformSchema = z.object({
  durationSeconds: z.number().positive(),
  peaks: z.array(z.number().min(0).max(1)).max(WAVEFORM_PEAKS_MAX),
});

export type MeetingWaveform = z.infer<typeof meetingWaveformSchema>;

export const uploadedMeetingSchema = meetingIdSchema.extend({
  /** Null when the computer that recorded it has no outline of it. */
  waveform: meetingWaveformSchema.nullable(),
});

/** Whole seconds into the recording, or null when the moment is unknown. */
export type MeetingMoment = number | null;

/** What Gemini writes from a meeting's audio, always in English. */
export interface MeetingSummary {
  actionItems: {
    at: MeetingMoment;
    /** The deadline as it was said ("Friday"), or null. */
    due: string | null;
    /** Who took it on, as named in the meeting, or null. */
    owner: string | null;
    task: string;
  }[];
  decisions: { at: MeetingMoment; text: string }[];
  /** Questions and disagreements the meeting left unsettled. */
  openQuestions: { at: MeetingMoment; text: string }[];
  overview: string;
  /** The language the meeting was held in, in English ("Urdu and English"). */
  spokenLanguage: string;
  /** What was discussed, in the order it came up. */
  topics: { at: MeetingMoment; points: string[]; title: string }[];
}

/** A meeting as the lists show it. */
export interface MeetingListItem {
  createdBy: string;
  /** The recording's length, once it has one. */
  durationSeconds: number | null;
  endedAt: Date | null;
  id: string;
  memberIds: string[];
  /** The summary's overview, once it's written. */
  overview: string | null;
  /** A short outline of the recording's loudness, from 0 to 1. */
  peaks: number[] | null;
  scheduledFor: Date;
  startedAt: Date | null;
  status: MeetingStatus;
  title: string;
}
