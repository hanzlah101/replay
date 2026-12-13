import { sql } from "drizzle-orm";
import {
  index,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import type {
  MeetingSummary,
  MeetingWaveform,
} from "@/server/modules/meetings/meetings.schemas";

/**
 * Where a meeting is in its life:
 * scheduled → live (the host's computer records) → processing (the audio uploads,
 * then Gemini summarizes it) → ready, or failed when the summary couldn't be
 * written. Only a scheduled meeting can be cancelled.
 */
export const meetingStatus = pgEnum("meeting_status", [
  "scheduled",
  "live",
  "processing",
  "ready",
  "failed",
  "cancelled",
]);

export const meetings = pgTable(
  "meetings",
  {
    // Postgres 18 generates time-ordered UUIDs natively.
    id: uuid()
      .primaryKey()
      .default(sql`uuidv7()`),
    // Clerk IDs: the organization that owns it and the host who created it.
    // Only the host edits, records and shares it.
    organizationId: text().notNull(),
    createdBy: text().notNull(),
    title: text().notNull(),
    status: meetingStatus().notNull().default("scheduled"),
    // When it's planned for; "start now" meetings get the time they were made.
    scheduledFor: timestamp({ withTimezone: true }).notNull(),
    startedAt: timestamp({ withTimezone: true }),
    endedAt: timestamp({ withTimezone: true }),
    // The recording's object key in R2, set once the upload is confirmed.
    audioKey: text(),
    // The spoken recap of the summary (WAV, Gemini TTS) in R2, if one was made.
    narrationKey: text(),
    // The spoken recap's length and loudness outline, for its own player.
    narrationWaveform: jsonb().$type<MeetingWaveform>(),
    // The recording's length and loudness outline, for drawing its waveform.
    waveform: jsonb().$type<MeetingWaveform>(),
    summary: jsonb().$type<MeetingSummary>(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  // Narrows a list to one organization's meetings.
  (table) => [index().on(table.organizationId, table.id.desc())]
);

/**
 * Who can see a meeting, its audio and its summary: the host and everyone
 * they added, before or after it happened.
 */
export const meetingMembers = pgTable(
  "meeting_members",
  {
    meetingId: uuid()
      .notNull()
      .references(() => meetings.id, { onDelete: "cascade" }),
    // A Clerk user ID, a member of the meeting's organization.
    userId: text().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.meetingId, table.userId] }),
    // A user's meetings, newest first.
    index().on(table.userId, table.meetingId.desc()),
  ]
);

export type Meeting = typeof meetings.$inferSelect;
export type MeetingStatus = Meeting["status"];
