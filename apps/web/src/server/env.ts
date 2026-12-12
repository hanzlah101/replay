import { z } from "zod";

/** Server configuration, read once at startup. See .env.example. */
export const env = z
  .object({
    CLERK_SECRET_KEY: z.string().startsWith("sk_"),
    DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/u }),
    VITE_CLERK_PUBLISHABLE_KEY: z.string().startsWith("pk_"),
  })
  .parse(process.env);
