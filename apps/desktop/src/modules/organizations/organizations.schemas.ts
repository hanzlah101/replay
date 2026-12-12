import { z } from "zod";

export const createOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Name your organization." })
    .max(64, { error: "Use at most 64 characters." }),
});
