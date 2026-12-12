import { useSignIn } from "@clerk/react";

import { AuthHeading } from "@/modules/auth/components/auth-heading";
import { AuthPrompt } from "@/modules/auth/components/auth-prompt";
import { SecondFactorForm } from "@/modules/auth/components/second-factor-form";
import { SignInForm } from "@/modules/auth/components/sign-in-form";
import { SocialSignIn } from "@/modules/auth/components/social-sign-in";
import {
  needsSecondFactor,
  secondFactorOf,
} from "@/modules/auth/lib/second-factor";

const SECOND_FACTOR_PROMPTS = {
  email_code: "We sent a 6-digit code to your email.",
  phone_code: "We sent a 6-digit code to your phone.",
  totp: "Enter the 6-digit code from your authenticator app.",
} as const;

export const SignInPage = () => {
  const { signIn } = useSignIn();

  if (needsSecondFactor(signIn)) {
    const factor = secondFactorOf(signIn);
    return (
      <>
        <AuthHeading title="Check it's you">
          {factor === undefined
            ? "This account needs a second step to sign in."
            : SECOND_FACTOR_PROMPTS[factor]}
        </AuthHeading>
        <SecondFactorForm />
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Sign in to Replay">
        Welcome back. Your notes, recaps and tickets are right where you left
        them.
      </AuthHeading>
      <SocialSignIn />
      <SignInForm />
      <AuthPrompt prompt="New here?" to="/sign-up">
        Create an account
      </AuthPrompt>
    </>
  );
};
