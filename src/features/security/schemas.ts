import { z } from "zod";

/** The six digits an authenticator app shows; spaces are allowed while typing. */
export const mfaCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Code is required")
    .regex(/^\d{3}\s?\d{3}$/, "The code has six digits"),
});

export type MfaCodeInput = z.infer<typeof mfaCodeSchema>;
