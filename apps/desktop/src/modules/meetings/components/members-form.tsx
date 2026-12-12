import { revalidateLogic } from "@tanstack/react-form";
import { useId } from "react";

import { DialogBody, DialogFooter } from "@/components/ui/dialog";
import { Form, FormError, FormSubmit } from "@/components/ui/form";
import { useAppForm } from "@/hooks/use-app-form";
import { formErrors } from "@/modules/auth/lib/errors";
import { api, orpc } from "@/modules/common/lib/orpc";
import { queryClient } from "@/modules/common/lib/query-client";
import { MembersField } from "@/modules/meetings/components/members-field";
import { meetingMembersFormSchema } from "@/modules/meetings/meetings.schemas";

/** Changes who can see a meeting, its recording and its summary, at any point after it's made. */
export const MembersForm = ({
  meetingId,
  hostId,
  memberIds,
  onDone,
}: {
  meetingId: string;
  hostId: string;
  memberIds: string[];
  onDone: () => void;
}) => {
  // The submit button sits in the dialog's footer, outside the scrolling
  // <form>, and joins it through the `form` attribute.
  const formId = useId();
  const form = useAppForm({
    defaultValues: { memberIds: memberIds.filter((id) => id !== hostId) },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: meetingMembersFormSchema,
      onSubmitAsync: async ({ value }) => {
        let error: unknown = null;
        try {
          await api.meetings.update({
            id: meetingId,
            memberIds: value.memberIds,
          });
        } catch (error_) {
          error = error_;
        }
        const errors = formErrors({ error });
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
          <form.AppField name="memberIds">
            {() => (
              <MembersField description="Everyone checked can play the recording and read the summary." />
            )}
          </form.AppField>
          <FormError />
        </Form>
      </DialogBody>
      <DialogFooter>
        <FormSubmit form={formId}>Save access</FormSubmit>
      </DialogFooter>
    </form.AppForm>
  );
};
