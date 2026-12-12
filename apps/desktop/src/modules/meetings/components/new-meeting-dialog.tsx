import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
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
import { MeetingForm } from "@/modules/meetings/components/meeting-form";

/** A "New meeting" button that opens a dialog to start or schedule one. The form mounts fresh each time it opens. */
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
            Start recording now, or schedule it for later. Only the people you
            add can see it.
          </DialogDescription>
        </DialogHeader>
        <MeetingForm
          onDone={() => {
            setIsOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
};
