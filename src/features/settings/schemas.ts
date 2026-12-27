import { z } from "zod";

import { CURRENCIES } from "@/types/settings";

const wholeNumber = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .regex(/^\d+$/, `${label} must be a whole number`)
    .refine(
      (value) => Number(value) >= min && Number(value) <= max,
      `${label} must be between ${min} and ${max}`
    );

/** Form values are text; the API converts them to numbers. */
export const settingsSchema = z.object({
  autoCompleteHours: wholeNumber("Auto-complete period", 1, 720),
  rushFeePercent: wholeNumber("Rush fee", 0, 200),
  remakeWindowDays: wholeNumber("Remake period", 0, 365),
  currency: z.enum(CURRENCIES),
});

export type SettingsInput = z.infer<typeof settingsSchema>;
