import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useFormContext } from "@/hooks/use-app-form";
import type { FormErrors } from "@/modules/auth/lib/errors";

/** Asks for a new code; a failure shows as the form's error. */
const ResendCodeButton = ({
  resend,
}: {
  resend: () => Promise<FormErrors<string> | undefined>;
}) => {
  const form = useFormContext();
  const [sending, setSending] = useState(false);
  const send = async () => {
    setSending(true);
    form.setErrorMap({ onSubmit: await resend() });
    setSending(false);
  };

  return (
    <Button
      type="button"
      variant="link-muted"
      loading={sending}
      onClick={() => {
        void send();
      }}
    >
      Resend code
    </Button>
  );
};

/**
 * The row under a code form: go back a step, and resend the code (left out
 * when there is nothing to send, as with an authenticator app).
 */
export const VerificationActions = ({
  backLabel,
  onBack,
  onResend,
}: {
  backLabel: string;
  onBack: () => Promise<unknown>;
  onResend?: () => Promise<FormErrors<string> | undefined>;
}) => (
  <div className="flex items-center justify-between text-sm">
    <Button
      type="button"
      variant="link-muted"
      onClick={() => {
        void onBack();
      }}
    >
      {backLabel}
    </Button>
    {onResend === undefined ? null : <ResendCodeButton resend={onResend} />}
  </div>
);
