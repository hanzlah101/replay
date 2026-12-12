import { useSignUp } from "@clerk/react";
import { revalidateLogic } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";

import { Form, FormError, FormSubmit } from "@/components/ui/form";
import { useAppForm } from "@/hooks/use-app-form";
import { verifyCodeSchema } from "@/modules/auth/auth.schemas";
import { CodeField } from "@/modules/auth/components/code-field";
import { VerificationActions } from "@/modules/auth/components/verification-actions";
import { formErrors } from "@/modules/auth/lib/errors";
import { goHome } from "@/modules/auth/lib/navigation";

export const VerifyEmailForm = () => {
  const { signUp } = useSignUp();
  const navigate = useNavigate();
  const form = useAppForm({
    defaultValues: { code: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: verifyCodeSchema,
      onSubmitAsync: async ({ value }) =>
        formErrors(
          await signUp.verifications.verifyEmailCode({ code: value.code }),
          { code: "code" }
        ) ?? formErrors(await signUp.finalize({ navigate: goHome(navigate) })),
    },
  });

  return (
    <form.AppForm>
      <Form>
        <form.AppField name="code">{() => <CodeField />}</form.AppField>
        <FormError />
        <FormSubmit>Verify email</FormSubmit>
        <VerificationActions
          backLabel="Use a different email"
          onBack={async () => {
            await signUp.reset();
          }}
          onResend={async () =>
            formErrors(await signUp.verifications.sendEmailCode())
          }
        />
      </Form>
    </form.AppForm>
  );
};
