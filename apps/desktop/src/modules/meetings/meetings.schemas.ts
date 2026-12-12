import {
  meetingMemberIdsSchema,
  meetingTitleSchema,
} from "@server/modules/meetings/meetings.schemas";
import { z } from "zod";

/** A `datetime-local` value ("2026-12-12T15:30") as a Date in local time. */
export const parseLocalDateTime = (value: string) => new Date(value);

/** A Date as a `datetime-local` value, in local time, to the minute. */
export const toLocalDateTime = (date: Date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
};

const isFuture = (value: string) =>
  parseLocalDateTime(value).getTime() > Date.now();

/** Who's in a meeting: org members besides the host. */
export const meetingMembersFormSchema = z.object({
  memberIds: meetingMemberIdsSchema,
});

/**
 * The new and edit meeting forms. `schedule` off starts the meeting now;
 * on, it needs a time in the future.
 */
export const meetingFormSchema = meetingMembersFormSchema
  .extend({
    schedule: z.boolean(),
    scheduledFor: z.string(),
    title: meetingTitleSchema,
  })
  .refine((value) => !value.schedule || value.scheduledFor !== "", {
    error: "Pick a date and time.",
    path: ["scheduledFor"],
  })
  .refine(
    (value) =>
      !value.schedule ||
      value.scheduledFor === "" ||
      isFuture(value.scheduledFor),
    { error: "Pick a time in the future.", path: ["scheduledFor"] }
  );

export type MeetingFormValues = z.infer<typeof meetingFormSchema>;
