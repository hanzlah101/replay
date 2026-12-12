import { isClerkAPIResponseError } from "@clerk/react/errors";
import type { ClerkAPIError } from "@clerk/shared/types";

/** Form-level and per-field errors, in the shape TanStack Form validators return. */
export interface FormErrors<Field extends string> {
  form?: string;
  fields: Partial<Record<Field, string>>;
}

export const FALLBACK_ERROR = "Something went wrong. Please try again.";

/**
 * Turns the result of a Clerk call into TanStack Form errors, or `undefined`
 * when it succeeded. Clerk names fields after its API params (`identifier`,
 * `email_address`, `password`, `code`); `params` maps them to our form field
 * names. Anything unmapped becomes a form error.
 */
export const formErrors = <Field extends string = never>(
  { error }: { error: unknown },
  params: Partial<Record<string, Field>> = {}
): FormErrors<Field> | undefined => {
  if (error === null || error === undefined) {
    return undefined;
  }
  if (!isClerkAPIResponseError(error)) {
    return {
      fields: {},
      form: error instanceof Error ? error.message : FALLBACK_ERROR,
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
