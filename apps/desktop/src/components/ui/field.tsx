import { Field as FieldPrimitive } from "@base-ui/react/field";
import { Fieldset as FieldsetPrimitive } from "@base-ui/react/fieldset";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useSelector } from "@tanstack/react-form";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import type { ComponentProps, ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useFieldContext } from "@/hooks/use-app-form";
import { cn } from "@/lib/utils";

const FieldSet = ({ className, ...props }: FieldsetPrimitive.Root.Props) => (
  <FieldsetPrimitive.Root
    data-slot="field-set"
    className={cn(
      "flex min-w-0 flex-col gap-6 has-[>[data-slot=checkbox-group]]:gap-3 has-[>[data-slot=radio-group]]:gap-3",
      className
    )}
    {...props}
  />
);

const FieldLegend = ({
  className,
  variant = "legend",
  ...props
}: FieldsetPrimitive.Legend.Props & { variant?: "legend" | "label" }) => (
  <FieldsetPrimitive.Legend
    data-slot="field-legend"
    data-variant={variant}
    className={cn(
      "mb-3 font-medium data-[variant=label]:text-sm data-[variant=legend]:text-base",
      className
    )}
    {...props}
  />
);

const FieldGroup = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="field-group"
    className={cn(
      "group/field-group @container/field-group flex w-full flex-col gap-5 data-[slot=checkbox-group]:gap-3 *:data-[slot=field-group]:gap-4",
      className
    )}
    {...props}
  />
);

// Children are spaced with margins, not `gap`: an error that opens or closes
// animates its own margin, where a gap would jump.
const fieldVariants = cva(
  "group/field flex w-full *:mt-2 [&>*:first-child]:mt-0",
  {
    variants: {
      orientation: {
        vertical: "flex-col *:w-full [&>.sr-only]:w-auto",
        horizontal:
          "flex-row items-center has-[>[data-slot=field-content]]:items-start *:data-[slot=field-label]:flex-auto has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
      },
    },
    defaultVariants: {
      orientation: "vertical",
    },
  }
);

/**
 * A form field bound to the surrounding TanStack Form field: it marks itself
 * invalid, dirty and touched from the field's state and disables its control
 * while the form submits. Base UI then wires the label, description and error
 * to the control (ids, `aria-invalid`, `aria-describedby`).
 */
const Field = ({
  className,
  orientation = "vertical",
  ...props
}: FieldPrimitive.Root.Props & VariantProps<typeof fieldVariants>) => {
  const field = useFieldContext<unknown>();
  const isValid = useSelector(field.store, (state) => state.meta.isValid);
  const isDirty = useSelector(field.store, (state) => state.meta.isDirty);
  const isTouched = useSelector(field.store, (state) => state.meta.isTouched);
  const isSubmitting = useSelector(
    field.form.store,
    (state) => state.isSubmitting
  );

  return (
    <FieldPrimitive.Root
      data-slot="field"
      data-orientation={orientation}
      name={field.name}
      invalid={isTouched && !isValid}
      dirty={isDirty}
      touched={isTouched}
      disabled={isSubmitting}
      className={cn(fieldVariants({ orientation }), className)}
      {...props}
    />
  );
};

const FieldContent = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="field-content"
    className={cn(
      "group/field-content flex flex-1 flex-col gap-1 leading-snug",
      className
    )}
    {...props}
  />
);

const FieldLabel = ({
  children,
  className,
  required = false,
  optional = false,
  ...props
}: FieldPrimitive.Label.Props & {
  required?: boolean;
  optional?: boolean;
}) => (
  <FieldPrimitive.Label
    // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- only the element to render; Base UI fills in the text and `htmlFor`
    render={<Label />}
    data-slot="field-label"
    className={cn(
      "group/field-label peer/field-label group-data-invalid/field:text-destructive flex w-fit gap-2 leading-snug group-data-disabled/field:opacity-70",
      className
    )}
    {...props}
  >
    {children}
    {/* The asterisk cancels the label's gap so it reads as attached to the
        last word. It is decoration: screen readers hear "(required)". */}
    {required ? (
      <>
        <span aria-hidden="true" className="text-destructive -ml-1.5">
          *
        </span>
        <span className="sr-only">(required)</span>
      </>
    ) : null}
    {optional ? (
      <span className="text-muted-foreground self-center text-xs font-normal">
        Optional
      </span>
    ) : null}
  </FieldPrimitive.Label>
);

const FieldTitle = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="field-label"
    className={cn(
      "flex w-fit items-center gap-2 text-sm leading-snug font-medium group-data-disabled/field:opacity-70",
      className
    )}
    {...props}
  />
);

const FieldDescription = ({
  className,
  ...props
}: FieldPrimitive.Description.Props) => (
  <FieldPrimitive.Description
    data-slot="field-description"
    className={cn(
      "text-muted-foreground text-left text-sm leading-normal font-normal group-has-data-horizontal/field:text-balance [[data-variant=legend]+&]:-mt-1.5",
      "[&>a:hover]:text-primary [&>a]:underline [&>a]:underline-offset-4",
      className
    )}
    {...props}
  />
);

const FieldSeparator = ({
  children,
  className,
  ...props
}: ComponentProps<"div"> & { children?: ReactNode }) => (
  <div
    data-slot="field-separator"
    data-content={children !== undefined}
    className={cn("relative -my-2 h-5 text-sm", className)}
    {...props}
  >
    <Separator className="absolute inset-0 top-1/2" />
    {children === undefined ? null : (
      <span
        className="bg-background text-muted-foreground relative mx-auto block w-fit px-2"
        data-slot="field-separator-content"
      >
        {children}
      </span>
    )}
  </div>
);

/** Validators report errors as strings or as objects with a `message` (Zod issues). */
const messageOf = (error: unknown) => {
  if (typeof error === "string") {
    return error;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return "";
};

// An error opens its row (height, margin, fade), so the content below slides
// down instead of jumping; a new message replaces the old one with a short
// vertical swap. Reduce-motion keeps the fades and drops the movement.
const reveal = (margin: string) =>
  ({
    animate: { height: "auto", marginTop: margin, opacity: 1 },
    exit: { height: 0, marginTop: 0, opacity: 0 },
    initial: { height: 0, marginTop: 0, opacity: 0 },
    transition: { duration: 0.2, ease: "easeInOut" },
  }) as const;

const swap = {
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 6 },
  initial: { opacity: 0, y: -6 },
  transition: { duration: 0.15, ease: "easeOut" },
} as const;

const errorIcon = (
  <HugeiconsIcon
    icon={AlertCircleIcon}
    aria-hidden="true"
    className="mt-0.5 size-4 shrink-0"
    strokeWidth={2}
  />
);

const MotionFieldError = motion.create(FieldPrimitive.Error);

/** The field's first error, shown once the field is touched and invalid. */
const FieldError = ({ className }: { className?: string }) => {
  const field = useFieldContext<unknown>();
  const message = useSelector(field.store, (state) =>
    state.meta.isTouched ? messageOf(state.meta.errors[0]) : ""
  );

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence initial={false}>
        {message === "" ? null : (
          <motion.div
            key="field-error"
            className="overflow-hidden"
            {...reveal("0.5rem")}
          >
            <AnimatePresence mode="wait" initial={false}>
              <MotionFieldError
                key={message}
                match
                role="alert"
                data-slot="field-error"
                className={cn(
                  "text-destructive flex items-start gap-1.5 text-sm",
                  className
                )}
                {...swap}
              >
                {errorIcon}
                {message}
              </MotionFieldError>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
};

/**
 * An error for the whole form, such as a failed request. It animates like a
 * field error; `margin` is the space it opens above itself.
 */
const FormAlert = ({
  message,
  margin = "1.5rem",
}: {
  message: string | undefined;
  margin?: string;
}) => (
  <MotionConfig reducedMotion="user">
    <AnimatePresence initial={false}>
      {message === undefined || message === "" ? null : (
        <motion.div
          key="form-alert"
          className="overflow-hidden"
          {...reveal(margin)}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={message}
              role="alert"
              data-slot="form-alert"
              className="bg-destructive/8 text-destructive flex items-start gap-1.5 rounded-lg px-3 py-2.5 text-sm"
              {...swap}
            >
              {errorIcon}
              {message}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  </MotionConfig>
);

export {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
  FormAlert,
};
