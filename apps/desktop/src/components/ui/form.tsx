import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import { parseDateTime } from "@internationalized/date";
import type { DateValue } from "@internationalized/date";
import { useSelector } from "@tanstack/react-form";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import type { ComponentProps, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DateTimePicker } from "@/components/ui/date-time-picker";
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

/** A checkbox with its label beside it, for a boolean field. */
const CheckboxFormField = ({
  label,
  description,
}: Omit<FieldShellProps, "labelAction">) => {
  const field = useFieldContext<boolean>();
  const checked = useSelector(field.store, (state) => state.value);

  return (
    <Field>
      <div className="flex items-center gap-2.5">
        <Checkbox
          checked={checked}
          onCheckedChange={(next) => {
            field.handleChange(next);
          }}
          onBlur={field.handleBlur}
        />
        <FieldLabel className="font-normal">{label}</FieldLabel>
      </div>
      {description === undefined ? null : (
        <FieldDescription>{description}</FieldDescription>
      )}
      <FieldError />
    </Field>
  );
};

/**
 * A date and time, bound to a string field holding a `datetime-local` value
 * ("2026-12-12T15:30", local time) or "" for none.
 */
const DateTimeFormField = ({
  label,
  description,
  minValue,
}: Omit<FieldShellProps, "labelAction"> & { minValue?: DateValue }) => {
  const field = useFieldContext<string>();
  const value = useSelector(field.store, (state) => state.value);
  const isInvalid = useSelector(
    field.store,
    (state) => state.meta.isTouched && !state.meta.isValid
  );
  const isSubmitting = useSelector(
    field.form.store,
    (state) => state.isSubmitting
  );

  return (
    <Field>
      <DateTimePicker
        label={label}
        value={value === "" ? null : parseDateTime(value)}
        onChange={(next) => {
          field.handleChange(next === null ? "" : next.toString().slice(0, 16));
        }}
        onBlur={field.handleBlur}
        minValue={minValue}
        isInvalid={isInvalid}
        isDisabled={isSubmitting}
        validationBehavior="aria"
      />
      {description === undefined ? null : (
        <FieldDescription>{description}</FieldDescription>
      )}
      <FieldError />
    </Field>
  );
};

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

// Opens or closes a block between form rows: height and the row's 1.5rem
// margin grow together. It clips only while moving, so a focus ring inside
// isn't cut off once open. Reduce-motion keeps the fade, drops the growth.
const REVEAL = {
  animate: {
    height: "auto",
    marginTop: "1.5rem",
    opacity: 1,
    transitionEnd: { overflow: "visible" },
  },
  exit: { height: 0, marginTop: 0, opacity: 0, overflow: "hidden" },
  initial: { height: 0, marginTop: 0, opacity: 0, overflow: "hidden" },
  transition: { duration: 0.2, ease: "easeInOut" },
} as const;

/** Shows its children as a row of the form while `open`, animating in and out. */
const FormReveal = ({
  open,
  children,
}: {
  open: boolean;
  children: ReactNode;
}) => (
  <MotionConfig reducedMotion="user">
    <AnimatePresence initial={false}>
      {open ? <motion.div {...REVEAL}>{children}</motion.div> : null}
    </AnimatePresence>
  </MotionConfig>
);

/** Errors that belong to the whole form, such as a failed request. */
const FormError = () => {
  const form = useFormContext();
  const message = useSelector(form.store, (state) => {
    const error: unknown = state.errorMap.onSubmit;
    return typeof error === "string" ? error : undefined;
  });
  // Submitting again and failing the same way shows the toast again.
  const attempt = useSelector(form.store, (state) => state.submissionAttempts);

  return <FormAlert message={message} attempt={attempt} />;
};

/**
 * The submit button. A label that changes with the form (say "Start meeting"
 * to "Schedule meeting") slides to the new one.
 */
const FormSubmit = ({
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, "type" | "loading">) => {
  const form = useFormContext();
  const isSubmitting = useSelector(form.store, (state) => state.isSubmitting);

  return (
    <Button
      type="submit"
      size="xl"
      className="w-full"
      loading={isSubmitting}
      {...props}
    >
      <MotionConfig reducedMotion="user">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={typeof children === "string" ? children : undefined}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
          >
            {children}
          </motion.span>
        </AnimatePresence>
      </MotionConfig>
    </Button>
  );
};

export {
  CheckboxFormField,
  DateTimeFormField,
  Form,
  FormError,
  FormReveal,
  FormSubmit,
  PasswordFormField,
  TextFormField,
};
