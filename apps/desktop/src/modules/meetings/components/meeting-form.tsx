import {
  getLocalTimeZone,
  now,
  toCalendarDateTime,
} from "@internationalized/date";
import { revalidateLogic } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { useId } from "react";

import { DialogBody, DialogFooter } from "@/components/ui/dialog";
import {
  CheckboxFormField,
  DateTimeFormField,
  Form,
  FormError,
  FormReveal,
  FormSubmit,
  TextFormField,
} from "@/components/ui/form";
import { useAppForm } from "@/hooks/use-app-form";
import { formErrors } from "@/modules/auth/lib/errors";
import { api, orpc } from "@/modules/common/lib/orpc";
import { queryClient } from "@/modules/common/lib/query-client";
import { MembersField } from "@/modules/meetings/components/members-field";
import { startMeeting } from "@/modules/meetings/lib/recorder";
import {
  meetingFormSchema,
  parseLocalDateTime,
  toLocalDateTime,
} from "@/modules/meetings/meetings.schemas";
import type { MeetingFormValues } from "@/modules/meetings/meetings.schemas";

const HOUR_MS = 60 * 60 * 1000;

/** The next full hour: a sensible first guess for a scheduled meeting. */
const nextHour = () =>
  new Date(Math.ceil((Date.now() + 1) / HOUR_MS) * HOUR_MS);

const submitLabel = (isEditing: boolean, schedule: boolean) => {
  if (isEditing) {
    return "Save changes";
  }
  return schedule ? "Schedule meeting" : "Start meeting";
};

/** Runs a request, in the `{ error }` shape `formErrors` reads. */
const attempt = async (request: () => Promise<unknown>) => {
  try {
    await request();
    return { error: null };
  } catch (error) {
    return { error };
  }
};

/** The meeting being edited. Without one, the form creates a meeting. */
export interface EditedMeeting {
  id: string;
  title: string;
  scheduledFor: Date;
  memberIds: string[];
  createdBy: string;
}

/**
 * Creates a meeting (starting it now or scheduling it) or edits a scheduled
 * one. A new meeting opens its page; one that starts now begins recording
 * there in the background.
 */
export const MeetingForm = ({
  meeting,
  onDone,
}: {
  meeting?: EditedMeeting;
  onDone: () => void;
}) => {
  const navigate = useNavigate();
  const isEditing = meeting !== undefined;

  const save = async (value: MeetingFormValues) => {
    const scheduledFor = value.schedule
      ? parseLocalDateTime(value.scheduledFor)
      : null;
    if (isEditing) {
      await api.meetings.update({
        id: meeting.id,
        memberIds: value.memberIds,
        scheduledFor: scheduledFor ?? undefined,
        title: value.title,
      });
      return;
    }
    const created = await api.meetings.create({
      memberIds: value.memberIds,
      scheduledFor,
      title: value.title,
    });
    void navigate({
      params: { id: created.id },
      to: "/meetings/$id",
    });
    if (scheduledFor === null) {
      void startMeeting(created.id);
    }
  };

  const defaultValues: MeetingFormValues = {
    memberIds:
      meeting?.memberIds.filter((id) => id !== meeting.createdBy) ?? [],
    schedule: isEditing,
    scheduledFor: toLocalDateTime(meeting?.scheduledFor ?? nextHour()),
    title: meeting?.title ?? "",
  };
  // The submit button sits in the dialog's footer, outside the scrolling
  // <form>, and joins it through the `form` attribute.
  const formId = useId();
  const form = useAppForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: meetingFormSchema,
      onSubmitAsync: async ({ value }) => {
        const errors = formErrors(
          await attempt(async () => {
            await save({ ...value, title: value.title.trim() });
          })
        );
        if (!errors) {
          await queryClient.invalidateQueries({
            queryKey: orpc.meetings.key(),
          });
          onDone();
        }
        return errors;
      },
    },
  });

  return (
    <form.AppForm>
      <DialogBody>
        <Form id={formId}>
          <form.AppField name="title">
            {() => (
              <TextFormField
                label="Title"
                autoComplete="off"
                placeholder="Weekly planning"
              />
            )}
          </form.AppField>
          {isEditing ? null : (
            <form.AppField name="schedule">
              {() => <CheckboxFormField label="Schedule for later" />}
            </form.AppField>
          )}
          <form.Subscribe selector={(state) => state.values.schedule}>
            {(schedule) => (
              <FormReveal open={schedule}>
                <form.AppField name="scheduledFor">
                  {() => (
                    <DateTimeFormField
                      label="Date and time"
                      minValue={toCalendarDateTime(now(getLocalTimeZone()))}
                    />
                  )}
                </form.AppField>
              </FormReveal>
            )}
          </form.Subscribe>
          <form.AppField name="memberIds">
            {() => (
              <MembersField description="They get the recording and its summary, even if they miss the call." />
            )}
          </form.AppField>
          <FormError />
        </Form>
      </DialogBody>
      <DialogFooter>
        <form.Subscribe selector={(state) => state.values.schedule}>
          {(schedule) => (
            <FormSubmit form={formId}>
              {submitLabel(isEditing, schedule)}
            </FormSubmit>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form.AppForm>
  );
};
