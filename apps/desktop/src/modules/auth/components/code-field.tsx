import { TextFormField } from "@/components/ui/form";
import { CODE_LENGTH } from "@/modules/auth/auth.constants";

/** The 6-digit code Clerk sends by email or SMS, or an authenticator shows. */
export const CodeField = () => (
  <TextFormField
    label="Verification code"
    type="text"
    inputMode="numeric"
    autoComplete="one-time-code"
    maxLength={CODE_LENGTH}
    variant="code"
  />
);
