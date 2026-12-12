import { useSignIn } from "@clerk/react";
import { revalidateLogic } from "@tanstack/react-form";
import { Link, useNavigate } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import {
  Form,
  FormError,
  FormSubmit,
  PasswordFormField,
} from "@/components/ui/form";
import { useAppForm } from "@/hooks/use-app-form";
import { signInSchema } from "@/modules/auth/auth.schemas";
import { EmailField } from "@/modules/auth/components/email-field";
import { formErrors } from "@/modules/auth/lib/errors";
import { goHome } from "@/modules/auth/lib/navigation";
import {
  needsSecondFactor,
  sendSecondFactorCode,
} from "@/modules/auth/lib/second-factor";

export const SignInForm = () => {
  const { signIn } = useSignIn();
  const navigate = useNavigate();
  const form = useAppForm({
    defaultValues: { email: "", password: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: signInSchema,
      onSubmitAsync: async ({ value }) => {
        const errors = formErrors(
          await signIn.password({
            emailAddress: value.email,
            password: value.password,
          }),
          { email_address: "email", identifier: "email", password: "password" }
        );
        if (errors) {
          return errors;
        }
        // The sign-in page switches to the second step on this status.
        if (needsSecondFactor(signIn)) {
          return formErrors(await sendSecondFactorCode(signIn));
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
          <form.AppField name="email">{() => <EmailField />}</form.AppField>
          <form.AppField name="password">
            {() => (
              <PasswordFormField
                label="Password"
                autoComplete="current-password"
                labelAction={
                  <Button
                    variant="link-muted"
                    nativeButton={false}
                    render={<Link to="/forgot-password" />}
                  >
                    Forgot password?
                  </Button>
                }
              />
            )}
          </form.AppField>
        </FieldGroup>
        <FormError />
        <FormSubmit>Sign in</FormSubmit>
      </Form>
    </form.AppForm>
  );
};
