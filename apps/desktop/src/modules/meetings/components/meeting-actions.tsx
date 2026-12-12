import {
  Cancel01Icon,
  PencilEdit02Icon,
  UserAdd01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FormAlert } from "@/components/ui/field";
import { api, orpc } from "@/modules/common/lib/orpc";
import { queryClient } from "@/modules/common/lib/query-client";
import { MeetingForm } from "@/modules/meetings/components/meeting-form";
import type { EditedMeeting } from "@/modules/meetings/components/meeting-form";
import { MembersForm } from "@/modules/meetings/components/members-form";

/** Edits a scheduled meeting's title, time and people. */
export const EditMeetingDialog = ({ meeting }: { meeting: EditedMeeting }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button variant="outline" />}>
        <HugeiconsIcon icon={PencilEdit02Icon} data-icon="inline-start" />
        Edit
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit meeting</DialogTitle>
          <DialogDescription>
            Change its title, time or who&rsquo;s in it.
          </DialogDescription>
        </DialogHeader>
        <MeetingForm
          meeting={meeting}
          onDone={() => {
            setIsOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
};

/** Gives people access to a meeting, or takes it away, during or after it. */
export const ShareMeetingDialog = ({
  meeting,
}: {
  meeting: Pick<EditedMeeting, "id" | "createdBy" | "memberIds">;
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button variant="outline" />}>
        <HugeiconsIcon icon={UserAdd01Icon} data-icon="inline-start" />
        Share
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share meeting</DialogTitle>
          <DialogDescription>
            Choose who can play the recording and read the summary.
          </DialogDescription>
        </DialogHeader>
        <MembersForm
          meetingId={meeting.id}
          hostId={meeting.createdBy}
          memberIds={meeting.memberIds}
          onDone={() => {
            setIsOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
};

/** Cancels a scheduled meeting, after asking. */
export const CancelMeetingDialog = ({ meetingId }: { meetingId: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const cancel = useMutation({
    mutationFn: async () => {
      await api.meetings.cancel({ id: meetingId });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: orpc.meetings.key() });
      setIsOpen(false);
    },
  });

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        cancel.reset();
      }}
    >
      <DialogTrigger render={<Button variant="destructive-outline" />}>
        <HugeiconsIcon icon={Cancel01Icon} data-icon="inline-start" />
        Cancel meeting
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel this meeting?</DialogTitle>
          <DialogDescription>
            It stays in the list as cancelled, and it can&rsquo;t be started
            anymore.
          </DialogDescription>
        </DialogHeader>
        <FormAlert
          message={cancel.error?.message}
          attempt={cancel.submittedAt}
        />
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Keep it
          </DialogClose>
          <Button
            variant="destructive"
            loading={cancel.isPending}
            onClick={() => {
              cancel.mutate();
            }}
          >
            Cancel meeting
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
