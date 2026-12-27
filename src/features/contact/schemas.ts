import { z } from "zod";

import { emailSchema, nameSchema } from "@/lib/validation";

export const contactSchema = z.object({
  name: nameSchema("Name"),
  emailAddress: emailSchema,
  subject: z.string().trim().min(1, "Subject is required").max(120, "Subject is too long"),
  message: z
    .string()
    .trim()
    .min(1, "Message is required")
    .min(10, "Message must have at least 10 characters")
    .max(2000, "Message is too long"),
});

export type ContactInput = z.infer<typeof contactSchema>;
