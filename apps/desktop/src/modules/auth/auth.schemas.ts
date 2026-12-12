import { z } from "zod";

import {
  CODE_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/modules/auth/auth.constants";

const emailSchema = z.email({ error: "Enter a valid email address." });

const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, {
    error: `Use at least ${String(PASSWORD_MIN_LENGTH)} characters.`,
  })
  .max(PASSWORD_MAX_LENGTH, {
    error: `Use at most ${String(PASSWORD_MAX_LENGTH)} characters.`,
  });

const codeSchema = z
  .string()
  .length(CODE_LENGTH, {
    error: `Enter the ${String(CODE_LENGTH)}-digit code.`,
  })
  .regex(/^\d+$/u, { error: `Enter the ${String(CODE_LENGTH)}-digit code.` });

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { error: "Enter your password." }),
});

export const signUpSchema = z.object({
  email: emailSchema,
  password: newPasswordSchema,
});

export const verifyCodeSchema = z.object({ code: codeSchema });

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  code: codeSchema,
  password: newPasswordSchema,
});
