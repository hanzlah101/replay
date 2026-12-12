import { isClerkAPIResponseError } from "@clerk/react/errors";
import type {
  ClerkAPIError,
  SetActiveNavigate,
  SignInFutureResource,
} from "@clerk/shared/types";
import type { UseNavigateResult } from "@tanstack/react-router";
import { z } from "zod";

/** Form-level and per-field errors, in the shape TanStack Form validators return. */
interface FormErrors<Field extends string> {
  form?: string;
  fields: Partial<Record<Field, string>>;
}

const fallbackMessage = "Something went wrong. Please try again.";

/**
 * Turns the result of a Clerk call into TanStack Form errors, or `undefined`
 * when it succeeded. Clerk names fields after its API params (`identifier`,
 * `email_address`, `password`, `code`); `params` maps them to our form field
 * names. Anything unmapped becomes a form error.
 */
const formErrors = <Field extends string = never>(
  { error }: { error: unknown },
  params: Partial<Record<string, Field>> = {}
): FormErrors<Field> | undefined => {
  if (error === null || error === undefined) {
    return undefined;
  }
  if (!isClerkAPIResponseError(error)) {
    return {
      fields: {},
      form: error instanceof Error ? error.message : fallbackMessage,
    };
  }

  const result: FormErrors<Field> = { fields: {} };
  for (const {
    longMessage,
    message,
    meta,
  } of error.errors as ClerkAPIError[]) {
    const text = longMessage ?? message;
    const field =
      meta?.paramName === undefined ? undefined : params[meta.paramName];
    if (field === undefined) {
      result.form ??= text;
    } else {
      result.fields[field] ??= text;
    }
  }
  return result;
};

/** For `finalize()`: once the new session is active, leave the auth screens. */
const goHome =
  (navigate: UseNavigateResult<string>): SetActiveNavigate =>
  async ({ decorateUrl }) => {
    const url = decorateUrl("/");
    if (url.startsWith("http")) {
      window.location.href = url;
      return;
    }
    await navigate({ href: url, replace: true });
  };

const emailSchema = z.email("Enter a valid email address.");
const newPasswordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.");
const codeSchema = z.string().regex(/^\d{6}$/u, "Enter the 6-digit code.");

/** Second factors Replay can verify, best first. */
const secondFactors = ["totp", "email_code", "phone_code"] as const;
type SecondFactor = (typeof secondFactors)[number];

const needsSecondFactor = (signIn: SignInFutureResource) =>
  signIn.status === "needs_second_factor" ||
  signIn.status === "needs_client_trust";

const secondFactorOf = (
  signIn: SignInFutureResource
): SecondFactor | undefined => {
  const strategies = new Set(
    signIn.supportedSecondFactors.map((factor) => factor.strategy)
  );
  return secondFactors.find((strategy) => strategies.has(strategy));
};

/** Sends the second-factor code by email or SMS. Authenticator apps need nothing sent. */
const sendSecondFactorCode = async (signIn: SignInFutureResource) => {
  const factor = secondFactorOf(signIn);
  if (factor === "email_code") {
    return await signIn.mfa.sendEmailCode();
  }
  if (factor === "phone_code") {
    return await signIn.mfa.sendPhoneCode();
  }
  return { error: null };
};

const verifySecondFactor = async (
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

export {
  codeSchema,
  emailSchema,
  formErrors,
  goHome,
  needsSecondFactor,
  newPasswordSchema,
  secondFactorOf,
  sendSecondFactorCode,
  verifySecondFactor,
};
export type { FormErrors };
