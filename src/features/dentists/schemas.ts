import { z } from "zod";

import { contactNumberSchema, emailSchema, nameSchema } from "@/lib/validation";

const optional = <TSchema extends z.ZodType<string>>(schema: TSchema) =>
  z.union([z.literal(""), schema]);

export const dentistSchema = z.object({
  name: nameSchema("Dentist name"),
  clinicName: z.string().trim(),
  contactNumber: optional(contactNumberSchema),
  emailAddress: optional(emailSchema),
  licenseNumber: z.string().trim(),
});

export type DentistInput = z.infer<typeof dentistSchema>;
