import { useSignUp } from "@clerk/react";

import { AuthHeading } from "@/modules/auth/components/auth-heading";
import { AuthPrompt } from "@/modules/auth/components/auth-prompt";
import { SignUpForm } from "@/modules/auth/components/sign-up-form";
import { SocialSignIn } from "@/modules/auth/components/social-sign-in";
import { VerifyEmailForm } from "@/modules/auth/components/verify-email-form";

export const SignUpPage = () => {
  const { signUp } = useSignUp();
  const verifying =
    signUp.status === "missing_requirements" &&
    signUp.unverifiedFields.includes("email_address");

  if (verifying) {
    return (
      <>
        <AuthHeading title="Verify your email">
          We sent a 6-digit code to {signUp.emailAddress ?? "your email"}.
        </AuthHeading>
        <VerifyEmailForm />
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Create your account">
        Notes, recaps and tickets from every meeting, made on your computer.
      </AuthHeading>
      <SocialSignIn />
      <SignUpForm />
      <AuthPrompt prompt="Already have an account?" to="/sign-in">
        Sign in
      </AuthPrompt>
    </>
  );
};
