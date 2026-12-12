import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import { createFormHook, useSelector } from "@tanstack/react-form";
import { cn } from "cn";
import { useState } from "react";
import type { ComponentProps, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FormAlert,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { PasswordField } from "@/components/ui/password-field";
import type { FormErrors } from "@/lib/clerk";
import {
  fieldContext,
  formContext,
  useFieldContext,
  useFormContext,
} from "@/lib/form-context";

// Field and form components read their state from TanStack Form's store
// through context, so call sites only pass what is specific to them (label,
// type, autocomplete). `Field` (ui/field.tsx) reads validity and submission
// state itself, and Base UI wires the label, description and error to the
// control, so the only props a control needs here are its value and events.

type InputProps = Omit<
  ComponentProps<typeof Input>,
  "id" | "name" | "value" | "defaultValue" | "onChange" | "onBlur"
>;

/** What the field wires into its control. */
type ControlProps = Pick<
  ComponentProps<typeof Input>,
  "value" | "onBlur" | "onChange"
>;

interface FieldShellProps {
  label: string;
  description?: ReactNode;
  /** A link at the end of the label row, such as "Forgot password?". */
  labelAction?: ReactNode;
}

/** Label, control, description, then the field's error. */
const InputField = ({
  label,
  description,
  labelAction,
  children,
}: FieldShellProps & { children: (control: ControlProps) => ReactNode }) => {
  const field = useFieldContext<string>();
  const value = useSelector(field.store, (state) => state.value);

  return (
    <Field>
      {labelAction === undefined ? (
        <FieldLabel>{label}</FieldLabel>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <FieldLabel>{label}</FieldLabel>
          {labelAction}
        </div>
      )}
      {children({
        onBlur: field.handleBlur,
        onChange: (event) => {
          field.handleChange(event.target.value);
        },
        value,
      })}
      {description === undefined ? null : (
        <FieldDescription>{description}</FieldDescription>
      )}
      <FieldError />
    </Field>
  );
};

type TextFieldProps = InputProps &
  FieldShellProps & {
    /** A leading icon, shown in an input group addon. */
    icon?: IconSvgElement;
  };

const TextField = ({
  label,
  description,
  labelAction,
  icon,
  variant,
  ...props
}: TextFieldProps) => (
  <InputField label={label} description={description} labelAction={labelAction}>
    {(control) =>
      icon === undefined ? (
        <Input variant={variant} {...control} {...props} />
      ) : (
        <InputGroup>
          <InputGroupInput {...control} {...props} />
          <InputGroupAddon>
            <HugeiconsIcon icon={icon} aria-hidden="true" />
          </InputGroupAddon>
        </InputGroup>
      )
    }
  </InputField>
);

const PasswordFormField = ({
  label,
  description,
  labelAction,
  ...props
}: Omit<TextFieldProps, "type" | "icon" | "variant">) => (
  <InputField label={label} description={description} labelAction={labelAction}>
    {(control) => <PasswordField {...control} {...props} />}
  </InputField>
);

const CodeField = (props: Omit<TextFieldProps, "type">) => (
  <TextField
    type="text"
    inputMode="numeric"
    autoComplete="one-time-code"
    maxLength={6}
    variant="code"
    {...props}
  />
);

/**
 * A `<form>` wired to the surrounding form: submits through TanStack Form, no
 * native validation. Children are spaced with margins, not `gap`, so a form
 * error opening between them animates instead of jumping.
 */
const Form = ({
  className,
  ...props
}: Omit<ComponentProps<"form">, "onSubmit" | "noValidate">) => {
  const form = useFormContext();

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
      className={cn("flex flex-col *:mt-6 [&>*:first-child]:mt-0", className)}
      {...props}
    />
  );
};

const SubmitButton = (
  props: Omit<ComponentProps<typeof Button>, "type" | "loading">
) => {
  const form = useFormContext();
  const isSubmitting = useSelector(form.store, (state) => state.isSubmitting);

  return (
    <Button
      type="submit"
      size="xl"
      className="w-full"
      loading={isSubmitting}
      {...props}
    />
  );
};

/** Asks for a new verification code; a failure shows as a form error. */
const ResendButton = ({
  send,
}: {
  send: () => Promise<FormErrors<string> | undefined>;
}) => {
  const form = useFormContext();
  const [sending, setSending] = useState(false);
  const resend = async () => {
    setSending(true);
    form.setErrorMap({ onSubmit: await send() });
    setSending(false);
  };

  return (
    <Button
      type="button"
      variant="link-muted"
      loading={sending}
      onClick={() => {
        void resend();
      }}
    >
      Resend code
    </Button>
  );
};

/** Errors that belong to the whole form, such as a failed request. */
const FormError = () => {
  const form = useFormContext();
  const message = useSelector(form.store, (state) => {
    const error: unknown = state.errorMap.onSubmit;
    return typeof error === "string" ? error : undefined;
  });

  return <FormAlert message={message} />;
};

const { useAppForm } = createFormHook({
  fieldComponents: {
    CodeField,
    PasswordField: PasswordFormField,
    TextField,
  },
  fieldContext,
  formComponents: { Form, FormError, ResendButton, SubmitButton },
  formContext,
});

export { useAppForm };
