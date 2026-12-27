import { z } from "zod";

import { nameSchema } from "@/lib/validation";
import { GENDERS } from "@/types/patient";

export const patientSchema = z.object({
  firstName: nameSchema("First name"),
  lastName: nameSchema("Last name"),
  /** `yyyy-MM-dd`, or empty when unknown. */
  dateOfBirth: z
    .string()
    .refine(
      (value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value),
      "Date of birth is invalid"
    )
    .refine(
      (value) => value === "" || new Date(value) <= new Date(),
      "Date of birth cannot be in the future"
    ),
  gender: z.union([z.enum(GENDERS), z.literal("")]),
  notes: z.string().trim(),
});

export type PatientInput = z.infer<typeof patientSchema>;
