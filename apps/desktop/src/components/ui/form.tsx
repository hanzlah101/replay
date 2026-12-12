import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import { useSelector } from "@tanstack/react-form";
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
import { useFieldContext, useFormContext } from "@/hooks/use-app-form";
import { cn } from "@/lib/utils";

// Render these inside `form.AppForm` / `form.AppField` (`useAppForm`). They read
// value, validity and submission state from TanStack Form through context, and
// Base UI wires each label, description and error to its control, so call
// sites pass only what is specific to them (label, type, autocomplete).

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
const FormField = ({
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

type TextFormFieldProps = InputProps &
  FieldShellProps & {
    /** A leading icon, shown in an input group addon. */
    icon?: IconSvgElement;
  };

const TextFormField = ({
  label,
  description,
  labelAction,
  icon,
  variant,
  ...props
}: TextFormFieldProps) => (
  <FormField label={label} description={description} labelAction={labelAction}>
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
  </FormField>
);

const PasswordFormField = ({
  label,
  description,
  labelAction,
  ...props
}: Omit<TextFormFieldProps, "type" | "icon" | "variant">) => (
  <FormField label={label} description={description} labelAction={labelAction}>
    {(control) => <PasswordField {...control} {...props} />}
  </FormField>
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

/** Errors that belong to the whole form, such as a failed request. */
const FormError = () => {
  const form = useFormContext();
  const message = useSelector(form.store, (state) => {
    const error: unknown = state.errorMap.onSubmit;
    return typeof error === "string" ? error : undefined;
  });

  return <FormAlert message={message} />;
};

const FormSubmit = (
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

export { Form, FormError, FormSubmit, PasswordFormField, TextFormField };
