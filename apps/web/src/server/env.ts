import { z } from "zod";

/** Server configuration, read once at startup. See .env.example. */
export const env = z
  .object({
    CLERK_SECRET_KEY: z.string().startsWith("sk_"),
    DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/u }),
    GEMINI_API_KEY: z.string().min(1),
    R2_ACCESS_KEY_ID: z.string().min(1),
    R2_BUCKET: z.string().min(1),
    // The account's S3 API endpoint, without the bucket:
    // https://<account id>.r2.cloudflarestorage.com
    R2_ENDPOINT: z.url({ protocol: /^https$/u }),
    R2_SECRET_ACCESS_KEY: z.string().min(1),
    VITE_CLERK_PUBLISHABLE_KEY: z.string().startsWith("pk_"),
  })
  .parse(process.env);
