import { useSignIn } from "@clerk/react";
import { revalidateLogic } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";

import { Form, FormError, FormSubmit } from "@/components/ui/form";
import { useAppForm } from "@/hooks/use-app-form";
import { verifyCodeSchema } from "@/modules/auth/auth.schemas";
import { CodeField } from "@/modules/auth/components/code-field";
import { VerificationActions } from "@/modules/auth/components/verification-actions";
import { formErrors } from "@/modules/auth/lib/errors";
import { goHome } from "@/modules/auth/lib/navigation";
import {
  secondFactorOf,
  sendSecondFactorCode,
  verifySecondFactor,
} from "@/modules/auth/lib/second-factor";

export const SecondFactorForm = () => {
  const { signIn } = useSignIn();
  const navigate = useNavigate();
  const form = useAppForm({
    defaultValues: { code: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: verifyCodeSchema,
      onSubmitAsync: async ({ value }) =>
        formErrors(await verifySecondFactor(signIn, value.code), {
          code: "code",
        }) ?? formErrors(await signIn.finalize({ navigate: goHome(navigate) })),
    },
  });

  return (
    <form.AppForm>
      <Form>
        <form.AppField name="code">{() => <CodeField />}</form.AppField>
        <FormError />
        <FormSubmit>Verify</FormSubmit>
        <VerificationActions
          backLabel="Start over"
          onBack={async () => {
            await signIn.reset();
          }}
          onResend={
            // Authenticator apps show the code; there is nothing to send.
            secondFactorOf(signIn) === "totp"
              ? undefined
              : async () => formErrors(await sendSecondFactorCode(signIn))
          }
        />
      </Form>
    </form.AppForm>
  );
};
