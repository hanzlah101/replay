import { useSignIn } from "@clerk/react";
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
  needsSecondFactor,
  secondFactorOf,
  sendSecondFactorCode,
  verifySecondFactor,
} from "@/lib/clerk";

const passwordSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

const PasswordStep = () => {
  const { signIn } = useSignIn();
  const navigate = useNavigate();
  const form = useAppForm({
    defaultValues: { email: "", password: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: passwordSchema,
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
    <>
      <AuthHeading title="Sign in to Replay">
        Welcome back. Your notes, recaps and tickets are right where you left
        them.
        <SocialSignIn />
      </AuthHeading>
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
          <form.FormError />
          <form.SubmitButton>Sign in</form.SubmitButton>
        </form.Form>
      </form.AppForm>
      <p className="text-muted-foreground text-center text-sm">
        New here?{" "}
        <Button
          variant="link"
          nativeButton={false}
          render={<Link to="/sign-up" />}
        >
          Create an account
        </Button>
      </p>
    </>
  );
};

const secondFactorPrompt = {
  email_code: "We sent a 6-digit code to your email.",
  phone_code: "We sent a 6-digit code to your phone.",
  totp: "Enter the 6-digit code from your authenticator app.",
} as const;

const SecondFactorStep = () => {
  const { signIn } = useSignIn();
  const factor = secondFactorOf(signIn);
  const navigate = useNavigate();
  const form = useAppForm({
    defaultValues: { code: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: z.object({ code: codeSchema }),
      onSubmitAsync: async ({ value }) =>
        formErrors(await verifySecondFactor(signIn, value.code), {
          code: "code",
        }) ?? formErrors(await signIn.finalize({ navigate: goHome(navigate) })),
    },
  });

  return (
    <>
      <AuthHeading title="Check it's you">
        {factor === undefined
          ? "This account needs a second step to sign in."
          : secondFactorPrompt[factor]}
      </AuthHeading>
      <form.AppForm>
        <form.Form>
          <form.AppField name="code">
            {(field) => <field.CodeField label="Verification code" />}
          </form.AppField>
          <form.FormError />
          <form.SubmitButton>Verify</form.SubmitButton>
          <div className="flex items-center justify-between text-sm">
            <Button
              type="button"
              variant="link-muted"
              onClick={() => {
                void signIn.reset();
              }}
            >
              Start over
            </Button>
            {factor === "totp" ? null : (
              <form.ResendButton
                send={async () =>
                  formErrors(await sendSecondFactorCode(signIn))
                }
              />
            )}
          </div>
        </form.Form>
      </form.AppForm>
    </>
  );
};

const SignInPage = () => {
  const { signIn } = useSignIn();
  return needsSecondFactor(signIn) ? <SecondFactorStep /> : <PasswordStep />;
};

export const Route = createFileRoute("/_auth/sign-in")({
  component: SignInPage,
});
