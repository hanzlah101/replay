import { useSignIn } from "@clerk/react";
import { revalidateLogic } from "@tanstack/react-form";

import { Form, FormError, FormSubmit } from "@/components/ui/form";
import { useAppForm } from "@/hooks/use-app-form";
import { forgotPasswordSchema } from "@/modules/auth/auth.schemas";
import { EmailField } from "@/modules/auth/components/email-field";
import { formErrors } from "@/modules/auth/lib/errors";

export const ForgotPasswordForm = () => {
  const { signIn } = useSignIn();
  const form = useAppForm({
    defaultValues: { email: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: forgotPasswordSchema,
      // The page switches to the reset step once the code is sent.
      onSubmitAsync: async ({ value }) =>
        formErrors(await signIn.create({ identifier: value.email }), {
          identifier: "email",
        }) ?? formErrors(await signIn.resetPasswordEmailCode.sendCode()),
    },
  });

  return (
    <form.AppForm>
      <Form>
        <form.AppField name="email">{() => <EmailField />}</form.AppField>
        <FormError />
        <FormSubmit>Send code</FormSubmit>
      </Form>
    </form.AppForm>
  );
};
