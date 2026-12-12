import { useSignIn } from "@clerk/react";
import { revalidateLogic } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";

import { FieldGroup } from "@/components/ui/field";
import {
  Form,
  FormError,
  FormSubmit,
  PasswordFormField,
} from "@/components/ui/form";
import { useAppForm } from "@/hooks/use-app-form";
import { resetPasswordSchema } from "@/modules/auth/auth.schemas";
import { CodeField } from "@/modules/auth/components/code-field";
import { VerificationActions } from "@/modules/auth/components/verification-actions";
import { formErrors } from "@/modules/auth/lib/errors";
import { goHome } from "@/modules/auth/lib/navigation";
import {
  needsSecondFactor,
  sendSecondFactorCode,
} from "@/modules/auth/lib/second-factor";

export const ResetPasswordForm = () => {
  const { signIn } = useSignIn();
  const navigate = useNavigate();
  const form = useAppForm({
    defaultValues: { code: "", password: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: resetPasswordSchema,
      onSubmitAsync: async ({ value }) => {
        // A retry after a rejected password skips the code, which Clerk has
        // already accepted.
        if (signIn.status !== "needs_new_password") {
          const errors = formErrors(
            await signIn.resetPasswordEmailCode.verifyCode({
              code: value.code,
            }),
            { code: "code" }
          );
          if (errors) {
            return errors;
          }
        }
        const errors = formErrors(
          await signIn.resetPasswordEmailCode.submitPassword({
            password: value.password,
          }),
          { password: "password" }
        );
        if (errors) {
          return errors;
        }
        if (needsSecondFactor(signIn)) {
          // The sign-in screen picks up the second step from here.
          const sendErrors = formErrors(await sendSecondFactorCode(signIn));
          if (!sendErrors) {
            await navigate({ replace: true, to: "/sign-in" });
          }
          return sendErrors;
        }
        return formErrors(
          await signIn.finalize({ navigate: goHome(navigate) })
        );
      },
    },
  });

  return (
    <form.AppForm>
      <Form>
        <FieldGroup>
          <form.AppField name="code">{() => <CodeField />}</form.AppField>
          <form.AppField name="password">
            {() => (
              <PasswordFormField
                label="New password"
                autoComplete="new-password"
              />
            )}
          </form.AppField>
        </FieldGroup>
        <FormError />
        <FormSubmit>Reset password</FormSubmit>
        <VerificationActions
          backLabel="Use a different email"
          onBack={async () => {
            await signIn.reset();
          }}
          onResend={async () =>
            formErrors(await signIn.resetPasswordEmailCode.sendCode())
          }
        />
      </Form>
    </form.AppForm>
  );
};
