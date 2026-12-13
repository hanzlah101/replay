import { ORPCError } from "@orpc/server";
import {
  and,
  asc,
  desc,
  eq,
  exists,
  ilike,
  inArray,
  isNull,
  ne,
  sql,
} from "drizzle-orm";

import { db } from "@/server/db/client";
import { meetingMembers, meetings } from "@/server/db/schema";
import type { Meeting, MeetingStatus } from "@/server/db/schema";
import {
  MEETINGS_PAGE_SIZE,
  MEETINGS_UPCOMING_MAX,
  MEETING_LIST_PEAKS,
} from "@/server/modules/meetings/meetings.constants";
import {
  createMeetingSchema,
  getMeetingSchema,
  listMeetingsSchema,
  MEETING_MEMBERS_MAX,
  meetingActionSchema,
  upcomingMeetingsSchema,
  updateMeetingSchema,
  uploadedMeetingSchema,
} from "@/server/modules/meetings/meetings.schemas";
import type { MeetingListItem } from "@/server/modules/meetings/meetings.schemas";
import { summarizeMeeting } from "@/server/modules/meetings/meetings.summary";
import { clerk, protectedOS } from "@/server/orpc";
import { objectExists, presignDownload, presignUpload } from "@/server/storage";

interface Caller {
  organizationId: string;
  userId: string;
}

/** Escapes LIKE's wildcards, so a search for "50%" finds that text. */
const escapeLike = (value: string) => value.replaceAll(/[\\%_]/gu, "\\$&");

/** A minute of slack, so "now" from a slow clock still counts as now. */
const PAST_TOLERANCE_MS = 60_000;

const isMember = (userId: string) =>
  exists(
    db
      .select()
      .from(meetingMembers)
      .where(
        and(
          eq(meetingMembers.meetingId, meetings.id),
          eq(meetingMembers.userId, userId)
        )
      )
  );

/** The meeting, if it's in the caller's organization and shared with them. */
const findMeeting = async (caller: Caller, id: string) => {
  const [meeting] = await db
    .select()
    .from(meetings)
    .where(
      and(
        eq(meetings.id, id),
        eq(meetings.organizationId, caller.organizationId),
        isMember(caller.userId)
      )
    );
  if (!meeting) {
    throw new ORPCError("NOT_FOUND", {
      message: "This meeting doesn't exist or isn't shared with you.",
    });
  }
  return meeting;
};

/** The meeting, if the caller hosts it and it's in one of `statuses`. */
const findHostedMeeting = async (
  caller: Caller,
  id: string,
  statuses: MeetingStatus[]
) => {
  const meeting = await findMeeting(caller, id);
  if (meeting.createdBy !== caller.userId) {
    throw new ORPCError("FORBIDDEN", {
      message: "Only the host can do that.",
    });
  }
  if (!statuses.includes(meeting.status)) {
    throw new ORPCError("CONFLICT", {
      message: `The meeting is ${meeting.status}, so that can't be done now.`,
    });
  }
  return meeting;
};

/**
 * Moves a meeting from one status to the next. The status check is part of
 * the update, so two racing calls can't both make the same move.
 */
const transition = async (
  meeting: Meeting,
  from: MeetingStatus,
  changes: Partial<Meeting>
) => {
  const [updated] = await db
    .update(meetings)
    .set(changes)
    .where(and(eq(meetings.id, meeting.id), eq(meetings.status, from)))
    .returning();
  if (!updated) {
    throw new ORPCError("CONFLICT", {
      message: "The meeting changed meanwhile. Reload and try again.",
    });
  }
  return updated;
};

const checkScheduledFor = (date: Date) => {
  if (date.getTime() < Date.now() - PAST_TOLERANCE_MS) {
    throw new ORPCError("BAD_REQUEST", {
      message: "Pick a time in the future.",
    });
  }
};

/** The host and everyone they added, each once, all checked to be in the organization. */
const resolveMembers = async (caller: Caller, memberIds: string[]) => {
  const others = [...new Set(memberIds)].filter((id) => id !== caller.userId);
  if (others.length > 0) {
    const { data } = await clerk.organizations.getOrganizationMembershipList({
      limit: MEETING_MEMBERS_MAX,
      organizationId: caller.organizationId,
      userId: others,
    });
    const found = new Set(data.map((m) => m.publicUserData?.userId));
    if (others.some((id) => !found.has(id))) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Everyone you add must be in your organization.",
      });
    }
  }
  return [caller.userId, ...others];
};

/** The meetings in the caller's organization that are shared with them. */
const sharedWith = (caller: Caller, query: string | undefined) =>
  and(
    eq(meetings.organizationId, caller.organizationId),
    isMember(caller.userId),
    // ponytail: a sequential scan of the organization's titles; add a
    // pg_trgm index if organizations grow to many thousands of meetings.
    query === undefined
      ? undefined
      : ilike(meetings.title, `%${escapeLike(query)}%`)
  );

/** Meetings that haven't happened yet, or are happening. */
const UPCOMING_STATUSES: MeetingStatus[] = ["scheduled", "live"];

/** When a meeting happened, or is planned to. */
const happenedAt = sql`coalesce(${meetings.startedAt}, ${meetings.scheduledFor})`;

/** What a list needs of a meeting: not its whole summary. */
const LIST_COLUMNS = {
  createdBy: meetings.createdBy,
  endedAt: meetings.endedAt,
  id: meetings.id,
  overview: sql<string | null>`${meetings.summary}->>'overview'`,
  scheduledFor: meetings.scheduledFor,
  startedAt: meetings.startedAt,
  status: meetings.status,
  title: meetings.title,
  waveform: meetings.waveform,
};

/** The loudest value in each of `count` equal stretches of `peaks`. */
const downsample = (peaks: number[], count: number) => {
  if (peaks.length <= count) {
    return peaks;
  }
  const size = peaks.length / count;
  return Array.from({ length: count }, (_, index) =>
    Math.max(
      ...peaks.slice(Math.floor(index * size), Math.floor((index + 1) * size))
    )
  );
};

/** A row of `LIST_COLUMNS`. */
type ListRow = Omit<
  MeetingListItem,
  "durationSeconds" | "memberIds" | "peaks"
> &
  Pick<Meeting, "waveform">;

/** The recording's length: measured, or else the time between start and end. */
const durationOf = ({ endedAt, startedAt, waveform }: ListRow) => {
  if (waveform) {
    return waveform.durationSeconds;
  }
  return startedAt && endedAt
    ? (endedAt.getTime() - startedAt.getTime()) / 1000
    : null;
};

/** The rows as list items, each with the people it's shared with. */
const toListItems = async (rows: ListRow[]): Promise<MeetingListItem[]> => {
  if (rows.length === 0) {
    return [];
  }
  const members = await db
    .select()
    .from(meetingMembers)
    .where(
      inArray(
        meetingMembers.meetingId,
        rows.map((row) => row.id)
      )
    );
  return rows.map(({ waveform, ...row }) => ({
    ...row,
    durationSeconds: durationOf({ ...row, waveform }),
    memberIds: members
      .filter((member) => member.meetingId === row.id)
      .map((member) => member.userId),
    peaks: waveform ? downsample(waveform.peaks, MEETING_LIST_PEAKS) : null,
  }));
};

/** Where a meeting's recording lives in the bucket. */
const audioKeyOf = (meeting: Meeting) =>
  `${meeting.organizationId}/meetings/${meeting.id}.m4a`;

export const meetingsRouter = {
  /**
   * The meetings that are live or still to come, soonest first, optionally
   * filtered by title.
   */
  upcoming: protectedOS
    .input(upcomingMeetingsSchema)
    .handler(async ({ context, input }) => {
      const rows = await db
        .select(LIST_COLUMNS)
        .from(meetings)
        .where(
          and(
            sharedWith(context, input.query),
            inArray(meetings.status, UPCOMING_STATUSES)
          )
        )
        .orderBy(
          sql`${meetings.status} = 'live' desc`,
          asc(meetings.scheduledFor),
          asc(meetings.id)
        )
        // ponytail: no paging; the ones planned furthest ahead are left out
        // past this many. Page it if people schedule that far ahead.
        .limit(MEETINGS_UPCOMING_MAX);
      return await toListItems(rows);
    }),

  /**
   * One page of the meetings that are over (recorded or cancelled), newest
   * first, optionally filtered by title. Keyset-paginated on when the
   * meeting happened, then its ID: pass `nextCursor` back as `cursor` for
   * the next page; it is null on the last one. `total` counts every meeting
   * that matches, across all pages.
   */
  list: protectedOS
    .input(listMeetingsSchema)
    .handler(async ({ context, input }) => {
      const matches = and(
        sharedWith(context, input.query),
        // ponytail: sorts the organization's past meetings on every page;
        // index (organization_id, coalesce(started_at, scheduled_for)) when
        // an organization has many thousands.
        sql`${meetings.status} not in ('scheduled', 'live')`
      );
      const [rows, total] = await Promise.all([
        db
          .select(LIST_COLUMNS)
          .from(meetings)
          .where(
            and(
              matches,
              input.cursor === undefined
                ? undefined
                : sql`(${happenedAt}, ${meetings.id}) < (${input.cursor.at.toISOString()}::timestamptz, ${input.cursor.id}::uuid)`
            )
          )
          .orderBy(desc(happenedAt), desc(meetings.id))
          // One extra row says whether another page follows.
          .limit(MEETINGS_PAGE_SIZE + 1),
        db.$count(meetings, matches),
      ]);

      const items = await toListItems(rows.slice(0, MEETINGS_PAGE_SIZE));
      const last = items.at(-1);
      return {
        items,
        nextCursor:
          rows.length > MEETINGS_PAGE_SIZE && last
            ? { at: last.startedAt ?? last.scheduledFor, id: last.id }
            : null,
        total,
      };
    }),

  /** A meeting with its members and, once uploaded, a URL to play its audio. */
  get: protectedOS
    .input(getMeetingSchema)
    .handler(async ({ context, input }) => {
      const meeting = await findMeeting(context, input.id);
      const members = await db
        .select({ userId: meetingMembers.userId })
        .from(meetingMembers)
        .where(eq(meetingMembers.meetingId, meeting.id));
      return {
        ...meeting,
        audioUrl:
          meeting.audioKey === null
            ? null
            : await presignDownload(meeting.audioKey),
        narrationUrl:
          meeting.narrationKey === null
            ? null
            : await presignDownload(meeting.narrationKey),
        memberIds: members.map((member) => member.userId),
      };
    }),

  create: protectedOS
    .input(createMeetingSchema)
    .handler(async ({ context, input }) => {
      if (input.scheduledFor !== null) {
        checkScheduledFor(input.scheduledFor);
      }
      const memberIds = await resolveMembers(context, input.memberIds);
      return await db.transaction(async (tx) => {
        const [meeting] = await tx
          .insert(meetings)
          .values({
            createdBy: context.userId,
            organizationId: context.organizationId,
            scheduledFor: input.scheduledFor ?? new Date(),
            title: input.title,
          })
          .returning();
        if (!meeting) {
          throw new Error("The meeting wasn't saved.");
        }
        await tx
          .insert(meetingMembers)
          .values(
            memberIds.map((userId) => ({ meetingId: meeting.id, userId }))
          );
        return meeting;
      });
    }),

  update: protectedOS
    .input(updateMeetingSchema)
    .handler(async ({ context, input }) => {
      const meeting = await findHostedMeeting(context, input.id, [
        "scheduled",
        "live",
        "processing",
        "ready",
        "failed",
      ]);
      const reschedules =
        input.title !== undefined || input.scheduledFor !== undefined;
      if (reschedules && meeting.status !== "scheduled") {
        throw new ORPCError("CONFLICT", {
          message: "The title and time can't change once it has started.",
        });
      }
      if (input.scheduledFor !== undefined) {
        checkScheduledFor(input.scheduledFor);
      }
      const memberIds =
        input.memberIds === undefined
          ? undefined
          : await resolveMembers(context, input.memberIds);

      await db.transaction(async (tx) => {
        if (reschedules) {
          await tx
            .update(meetings)
            .set({ scheduledFor: input.scheduledFor, title: input.title })
            .where(eq(meetings.id, meeting.id));
        }
        if (memberIds !== undefined) {
          await tx
            .delete(meetingMembers)
            .where(
              and(
                eq(meetingMembers.meetingId, meeting.id),
                ne(meetingMembers.userId, context.userId)
              )
            );
          await tx
            .insert(meetingMembers)
            .values(
              memberIds.map((userId) => ({ meetingId: meeting.id, userId }))
            )
            .onConflictDoNothing();
        }
      });
    }),

  cancel: protectedOS
    .input(meetingActionSchema)
    .handler(async ({ context, input }) => {
      const meeting = await findHostedMeeting(context, input.id, ["scheduled"]);
      await transition(meeting, "scheduled", { status: "cancelled" });
    }),

  /** The host's computer has started recording. */
  start: protectedOS
    .input(meetingActionSchema)
    .handler(async ({ context, input }) => {
      const meeting = await findHostedMeeting(context, input.id, ["scheduled"]);
      return await transition(meeting, "scheduled", {
        startedAt: new Date(),
        status: "live",
      });
    }),

  /** The recording stopped; its audio uploads next. */
  end: protectedOS
    .input(meetingActionSchema)
    .handler(async ({ context, input }) => {
      const meeting = await findHostedMeeting(context, input.id, ["live"]);
      return await transition(meeting, "live", {
        endedAt: new Date(),
        status: "processing",
      });
    }),

  /** A presigned URL the host's computer PUTs the recording to (M4A, AAC). */
  uploadUrl: protectedOS
    .input(meetingActionSchema)
    .handler(async ({ context, input }) => {
      const meeting = await findHostedMeeting(context, input.id, [
        "processing",
      ]);
      if (meeting.audioKey !== null) {
        throw new ORPCError("CONFLICT", {
          message: "The audio is already uploaded.",
        });
      }
      return { url: await presignUpload(audioKeyOf(meeting)) };
    }),

  /**
   * The upload finished. Confirms the object is in the bucket, keeps the
   * recording's waveform, then has Gemini summarize it in the background;
   * the meeting turns ready or failed.
   */
  uploaded: protectedOS
    .input(uploadedMeetingSchema)
    .handler(async ({ context, input }) => {
      const meeting = await findHostedMeeting(context, input.id, [
        "processing",
      ]);
      const audioKey = audioKeyOf(meeting);
      if (!(await objectExists(audioKey))) {
        throw new ORPCError("BAD_REQUEST", {
          message: "The audio didn't reach storage. Upload it again.",
        });
      }
      const [updated] = await db
        .update(meetings)
        .set({ audioKey, waveform: input.waveform })
        .where(and(eq(meetings.id, meeting.id), isNull(meetings.audioKey)))
        .returning();
      // ponytail: runs in this server process, so a restart mid-summary
      // leaves the meeting processing; move to a job queue when that matters.
      if (updated) {
        void summarizeMeeting({ ...updated, audioKey });
      }
    }),

  /** Tries the summary again after it failed. */
  retrySummary: protectedOS
    .input(meetingActionSchema)
    .handler(async ({ context, input }) => {
      const meeting = await findHostedMeeting(context, input.id, ["failed"]);
      const { audioKey } = meeting;
      if (audioKey === null) {
        throw new ORPCError("CONFLICT", {
          message: "There's no audio to summarize.",
        });
      }
      const updated = await transition(meeting, "failed", {
        status: "processing",
      });
      void summarizeMeeting({ ...updated, audioKey });
    }),
};
