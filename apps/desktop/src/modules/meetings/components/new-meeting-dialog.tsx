import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { createMeetingSchema } from "@server/modules/meetings/meetings.schemas";
import { revalidateLogic } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormError,
  FormSubmit,
  TextFormField,
} from "@/components/ui/form";
import { useAppForm } from "@/hooks/use-app-form";
import { formErrors } from "@/modules/auth/lib/errors";
import { api, orpc } from "@/modules/common/lib/orpc";

/** Creates a meeting, in the `{ error }` shape `formErrors` reads. */
const createMeeting = async (title: string) => {
  try {
    await api.meetings.create({ title });
    return { error: null };
  } catch (error) {
    return { error };
  }
};

const NewMeetingForm = ({ onCreated }: { onCreated: () => void }) => {
  const queryClient = useQueryClient();
  const form = useAppForm({
    defaultValues: { title: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: createMeetingSchema,
      onSubmitAsync: async ({ value }) => {
        const errors = formErrors(await createMeeting(value.title.trim()));
        if (!errors) {
          await queryClient.invalidateQueries({
            queryKey: orpc.meetings.list.key(),
          });
          onCreated();
        }
        return errors;
      },
    },
  });

  return (
    <form.AppForm>
      <Form>
        <form.AppField name="title">
          {() => (
            <TextFormField
              label="Title"
              autoComplete="off"
              placeholder="Weekly planning"
            />
          )}
        </form.AppField>
        <FormError />
        <FormSubmit>Create meeting</FormSubmit>
      </Form>
    </form.AppForm>
  );
};

/** A "New meeting" button that opens a dialog to name one. The form mounts fresh each time it opens. */
export const NewMeetingDialog = ({
  size,
}: Pick<ComponentProps<typeof Button>, "size">) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button size={size} />}>
        <HugeiconsIcon icon={PlusSignIcon} data-icon="inline-start" />
        New meeting
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New meeting</DialogTitle>
          <DialogDescription>
            Everyone in your organization can see it.
          </DialogDescription>
        </DialogHeader>
        <NewMeetingForm
          onCreated={() => {
            setIsOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
};
