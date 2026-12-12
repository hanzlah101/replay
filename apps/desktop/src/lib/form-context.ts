import { createFormHookContexts } from "@tanstack/react-form";

// Shared by the Field parts in `ui/field.tsx` and the form hook in
// `components/form.tsx`, so fields read their state from TanStack Form instead
// of taking it as props.
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();
