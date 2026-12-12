import { Mail01Icon } from "@hugeicons/core-free-icons";

import { TextFormField } from "@/components/ui/form";

export const EmailField = () => (
  <TextFormField
    label="Email"
    type="email"
    autoComplete="email"
    icon={Mail01Icon}
    placeholder="you@company.com"
  />
);
