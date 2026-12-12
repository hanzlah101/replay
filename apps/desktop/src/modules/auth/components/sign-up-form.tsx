import { useSignUp } from "@clerk/react";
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
import { signUpSchema } from "@/modules/auth/auth.schemas";
import { EmailField } from "@/modules/auth/components/email-field";
import { formErrors } from "@/modules/auth/lib/errors";
import { goHome } from "@/modules/auth/lib/navigation";

export const SignUpForm = () => {
  const { signUp } = useSignUp();
  const navigate = useNavigate();
  const form = useAppForm({
    defaultValues: { email: "", password: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: signUpSchema,
      onSubmitAsync: async ({ value }) => {
        const errors = formErrors(
          await signUp.password({
            emailAddress: value.email,
            password: value.password,
          }),
          { email_address: "email", password: "password" }
        );
        if (errors) {
          return errors;
        }
        if (signUp.status === "complete") {
          return formErrors(
            await signUp.finalize({ navigate: goHome(navigate) })
          );
        }
        // The sign-up page switches to email verification once this is sent.
        return formErrors(await signUp.verifications.sendEmailCode());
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
              <PasswordFormField label="Password" autoComplete="new-password" />
            )}
          </form.AppField>
        </FieldGroup>
        <FormError />
        <FormSubmit>Create account</FormSubmit>
      </Form>
    </form.AppForm>
  );
};
