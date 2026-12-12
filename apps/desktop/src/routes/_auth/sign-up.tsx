import { useSignUp } from "@clerk/react";
import { Mail01Icon } from "@hugeicons/core-free-icons";
import { revalidateLogic } from "@tanstack/react-form";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";

import { AuthHeading } from "@/components/auth-heading";
import { useAppForm } from "@/components/form";
import { SocialSignIn } from "@/components/social-sign-in";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import {
  codeSchema,
  emailSchema,
  formErrors,
  goHome,
  newPasswordSchema,
} from "@/lib/clerk";

const detailsSchema = z.object({
  email: emailSchema,
  password: newPasswordSchema,
});

const DetailsStep = () => {
  const { signUp } = useSignUp();
  const navigate = useNavigate();
  const form = useAppForm({
    defaultValues: { email: "", password: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: detailsSchema,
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
        return formErrors(await signUp.verifications.sendEmailCode());
      },
    },
  });

  return (
    <>
      <AuthHeading title="Create your account">
        Notes, recaps and tickets from every meeting, made on your Mac.
      </AuthHeading>
      <SocialSignIn />
      <form.AppForm>
        <form.Form>
          <FieldGroup>
            <form.AppField name="email">
              {(field) => (
                <field.TextField
                  label="Email"
                  type="email"
                  autoComplete="email"
                  icon={Mail01Icon}
                  placeholder="you@company.com"
                />
              )}
            </form.AppField>
            <form.AppField name="password">
              {(field) => (
                <field.PasswordField
                  label="Password"
                  autoComplete="new-password"
                />
              )}
            </form.AppField>
          </FieldGroup>
          <form.FormError />
          <form.SubmitButton>Create account</form.SubmitButton>
        </form.Form>
      </form.AppForm>
      <p className="text-muted-foreground text-center text-sm">
        Already have an account?{" "}
        <Button
          variant="link"
          nativeButton={false}
          render={<Link to="/sign-in" />}
        >
          Sign in
        </Button>
      </p>
    </>
  );
};

const VerifyEmailStep = () => {
  const { signUp } = useSignUp();
  const navigate = useNavigate();
  const form = useAppForm({
    defaultValues: { code: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: z.object({ code: codeSchema }),
      onSubmitAsync: async ({ value }) =>
        formErrors(
          await signUp.verifications.verifyEmailCode({ code: value.code }),
          { code: "code" }
        ) ?? formErrors(await signUp.finalize({ navigate: goHome(navigate) })),
    },
  });

  return (
    <>
      <AuthHeading title="Verify your email">
        We sent a 6-digit code to {signUp.emailAddress ?? "your email"}.
      </AuthHeading>
      <form.AppForm>
        <form.Form>
          <form.AppField name="code">
            {(field) => <field.CodeField label="Verification code" />}
          </form.AppField>
          <form.FormError />
          <form.SubmitButton>Verify email</form.SubmitButton>
          <div className="flex items-center justify-between text-sm">
            <Button
              type="button"
              variant="link-muted"
              onClick={() => {
                void signUp.reset();
              }}
            >
              Use a different email
            </Button>
            <form.ResendButton
              send={async () =>
                formErrors(await signUp.verifications.sendEmailCode())
              }
            />
          </div>
        </form.Form>
      </form.AppForm>
    </>
  );
};

const SignUpPage = () => {
  const { signUp } = useSignUp();
  const verifying =
    signUp.status === "missing_requirements" &&
    signUp.unverifiedFields.includes("email_address");
  return verifying ? <VerifyEmailStep /> : <DetailsStep />;
};

export const Route = createFileRoute("/_auth/sign-up")({
  component: SignUpPage,
});
