import { z } from "zod";

export const MEETING_TITLE_MAX_LENGTH = 120;

export const createMeetingSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: "Name your meeting." })
    .max(MEETING_TITLE_MAX_LENGTH, {
      error: `Use at most ${MEETING_TITLE_MAX_LENGTH} characters.`,
    }),
});

export const listMeetingsSchema = z.object({
  /** The last meeting ID of the previous page. IDs are UUIDv7, so they sort by creation time. */
  cursor: z.uuid().optional(),
  /** Matches anywhere in the title, ignoring case. Blank means no filter. */
  query: z
    .string()
    .trim()
    .max(MEETING_TITLE_MAX_LENGTH)
    .optional()
    .transform((value) => (value === "" ? undefined : value)),
});
