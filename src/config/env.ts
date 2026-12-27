import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_API_URL: z.union([z.url(), z.literal("")]).default(""),
  NEXT_PUBLIC_ERROR_REPORT_URL: z.union([z.url(), z.literal("")]).default(""),
});

/**
 * Public configuration, validated once when the module loads. Each variable is
 * read by its full name so the bundler can inline it for the browser.
 */
export const env = envSchema.parse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || undefined,
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || undefined,
  NEXT_PUBLIC_ERROR_REPORT_URL: process.env.NEXT_PUBLIC_ERROR_REPORT_URL || undefined,
});
