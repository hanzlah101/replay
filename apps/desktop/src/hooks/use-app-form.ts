import { createFormHook, createFormHookContexts } from "@tanstack/react-form";

// Field and form components (`components/ui/field.tsx`, `components/ui/form.tsx`)
// read their state from these contexts, so call sites pass no state props.
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();

export const { useAppForm } = createFormHook({
  fieldComponents: {},
  fieldContext,
  formComponents: {},
  formContext,
});
