import { useSignIn } from "@clerk/react";
import { Mail01Icon } from "@hugeicons/core-free-icons";
import { revalidateLogic } from "@tanstack/react-form";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";

import { AuthHeading } from "@/components/auth-heading";
import { useAppForm } from "@/components/form";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import {
  codeSchema,
  emailSchema,
  formErrors,
  goHome,
  needsSecondFactor,
  newPasswordSchema,
  sendSecondFactorCode,
} from "@/lib/clerk";

const RequestStep = () => {
  const { signIn } = useSignIn();
  const form = useAppForm({
    defaultValues: { email: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: z.object({ email: emailSchema }),
      onSubmitAsync: async ({ value }) =>
        formErrors(await signIn.create({ identifier: value.email }), {
          identifier: "email",
        }) ?? formErrors(await signIn.resetPasswordEmailCode.sendCode()),
    },
  });

  return (
    <>
      <AuthHeading title="Reset your password">
        Enter your email and we&rsquo;ll send you a code to set a new password.
      </AuthHeading>
      <form.AppForm>
        <form.Form>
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
          <form.FormError />
          <form.SubmitButton>Send code</form.SubmitButton>
        </form.Form>
      </form.AppForm>
      <p className="text-muted-foreground text-center text-sm">
        Remember your password?{" "}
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

const resetSchema = z.object({
  code: codeSchema,
  password: newPasswordSchema,
});

const ResetStep = () => {
  const { signIn } = useSignIn();
  const navigate = useNavigate();
  const form = useAppForm({
    defaultValues: { code: "", password: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: resetSchema,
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
    <>
      <AuthHeading title="Set a new password">
        We sent a 6-digit code to {signIn.identifier ?? "your email"}.
      </AuthHeading>
      <form.AppForm>
        <form.Form>
          <FieldGroup>
            <form.AppField name="code">
              {(field) => <field.CodeField label="Verification code" />}
            </form.AppField>
            <form.AppField name="password">
              {(field) => (
                <field.PasswordField
                  label="New password"
                  autoComplete="new-password"
                />
              )}
            </form.AppField>
          </FieldGroup>
          <form.FormError />
          <form.SubmitButton>Reset password</form.SubmitButton>
          <div className="flex items-center justify-between text-sm">
            <Button
              type="button"
              variant="link-muted"
              onClick={() => {
                void signIn.reset();
              }}
            >
              Use a different email
            </Button>
            <form.ResendButton
              send={async () =>
                formErrors(await signIn.resetPasswordEmailCode.sendCode())
              }
            />
          </div>
        </form.Form>
      </form.AppForm>
    </>
  );
};

const ForgotPasswordPage = () => {
  const { signIn } = useSignIn();
  const resetting =
    signIn.status === "needs_new_password" ||
    signIn.firstFactorVerification.strategy === "reset_password_email_code";
  return resetting ? <ResetStep /> : <RequestStep />;
};

export const Route = createFileRoute("/_auth/forgot-password")({
  component: ForgotPasswordPage,
});
