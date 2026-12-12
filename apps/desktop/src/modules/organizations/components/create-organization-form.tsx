import { useClerk } from "@clerk/react";
import type { LoadedClerk } from "@clerk/shared/types";
import { Building06Icon } from "@hugeicons/core-free-icons";
import { revalidateLogic } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";

import {
  Form,
  FormError,
  FormSubmit,
  TextFormField,
} from "@/components/ui/form";
import { useAppForm } from "@/hooks/use-app-form";
import { formErrors } from "@/modules/auth/lib/errors";
import { createOrganizationSchema } from "@/modules/organizations/organizations.schemas";

/** Creates an organization and makes it the active one, in the `{ error }` shape `formErrors` reads. */
const createOrganization = async (clerk: LoadedClerk, name: string) => {
  try {
    const organization = await clerk.createOrganization({ name });
    // Also clears the session's "choose an organization" task, if it had one.
    await clerk.setActive({ organization });
    return { error: null };
  } catch (error) {
    return { error };
  }
};

/** Creates an organization and opens the app in it. */
export const CreateOrganizationForm = () => {
  const clerk = useClerk();
  const navigate = useNavigate();
  const form = useAppForm({
    defaultValues: { name: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: createOrganizationSchema,
      onSubmitAsync: async ({ value }) => {
        const errors = formErrors(
          await createOrganization(clerk, value.name.trim()),
          { name: "name" }
        );
        if (!errors) {
          await navigate({ replace: true, to: "/" });
        }
        return errors;
      },
    },
  });

  return (
    <form.AppForm>
      <Form>
        <form.AppField name="name">
          {() => (
            <TextFormField
              label="Organization name"
              autoComplete="organization"
              icon={Building06Icon}
              placeholder="Acme Inc."
            />
          )}
        </form.AppField>
        <FormError />
        <FormSubmit>Create organization</FormSubmit>
      </Form>
    </form.AppForm>
  );
};
