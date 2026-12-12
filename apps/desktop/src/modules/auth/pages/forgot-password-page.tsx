import { useSignIn } from "@clerk/react";

import { AuthHeading } from "@/modules/auth/components/auth-heading";
import { AuthPrompt } from "@/modules/auth/components/auth-prompt";
import { ForgotPasswordForm } from "@/modules/auth/components/forgot-password-form";
import { ResetPasswordForm } from "@/modules/auth/components/reset-password-form";

export const ForgotPasswordPage = () => {
  const { signIn } = useSignIn();
  const resetting =
    signIn.status === "needs_new_password" ||
    signIn.firstFactorVerification.strategy === "reset_password_email_code";

  if (resetting) {
    return (
      <>
        <AuthHeading title="Set a new password">
          We sent a 6-digit code to {signIn.identifier ?? "your email"}.
        </AuthHeading>
        <ResetPasswordForm />
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Reset your password">
        Enter your email and we&rsquo;ll send you a code to set a new password.
      </AuthHeading>
      <ForgotPasswordForm />
      <AuthPrompt prompt="Remember your password?" to="/sign-in">
        Sign in
      </AuthPrompt>
    </>
  );
};
