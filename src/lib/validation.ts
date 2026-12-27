import { z } from "zod";

/**
 * Email rule carried over from the previous app, which rejected dots before the
 * `@` (`first.last@lab.com`); those are accepted here.
 */
const EMAIL_PATTERN = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email address is required")
  .regex(EMAIL_PATTERN, "Email address is invalid");

export const contactNumberSchema = z
  .string()
  .trim()
  .min(1, "Contact number is required")
  .min(8, "Contact number must have at least 8 digits")
  .max(15, "Contact number can have at most 15 digits")
  .regex(/^\d+$/, "Contact number must contain digits only");

/** Required name of at least three characters, with messages using `label`. */
export function nameSchema(label: string) {
  return z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .min(3, `${label} must have at least 3 characters`);
}

export const addressSchema = z.object({
  country: z.string().trim(),
  stateName: z.string().trim(),
  city: z.string().trim(),
  zipCode: z.string().trim(),
});

export const requiredAddressSchema = z.object({
  country: z.string().trim().min(1, "Country is required"),
  stateName: z.string().trim().min(1, "State Name is required"),
  city: z.string().trim().min(1, "City is required"),
  zipCode: z.string().trim().min(1, "Zip Code is required"),
});
