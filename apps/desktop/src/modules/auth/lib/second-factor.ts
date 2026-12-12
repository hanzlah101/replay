import type { SignInFutureResource } from "@clerk/shared/types";

/** Second factors Replay can verify, best first. */
const SECOND_FACTORS = ["totp", "email_code", "phone_code"] as const;
export type SecondFactor = (typeof SECOND_FACTORS)[number];

export const needsSecondFactor = (signIn: SignInFutureResource) =>
  signIn.status === "needs_second_factor" ||
  signIn.status === "needs_client_trust";

export const secondFactorOf = (
  signIn: SignInFutureResource
): SecondFactor | undefined => {
  const strategies = new Set(
    signIn.supportedSecondFactors.map((factor) => factor.strategy)
  );
  return SECOND_FACTORS.find((strategy) => strategies.has(strategy));
};

/** Sends the second-factor code by email or SMS. Authenticator apps need nothing sent. */
export const sendSecondFactorCode = async (signIn: SignInFutureResource) => {
  const factor = secondFactorOf(signIn);
  if (factor === "email_code") {
    return await signIn.mfa.sendEmailCode();
  }
  if (factor === "phone_code") {
    return await signIn.mfa.sendPhoneCode();
  }
  return { error: null };
};

export const verifySecondFactor = async (
  signIn: SignInFutureResource,
  code: string
) => {
  const factor = secondFactorOf(signIn);
  if (factor === "totp") {
    return await signIn.mfa.verifyTOTP({ code });
  }
  if (factor === "email_code") {
    return await signIn.mfa.verifyEmailCode({ code });
  }
  if (factor === "phone_code") {
    return await signIn.mfa.verifyPhoneCode({ code });
  }
  return {
    error: new Error(
      "This account uses a second factor Replay doesn't support yet."
    ),
  };
};
