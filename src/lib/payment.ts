import { z } from "zod";

/** Luhn checksum, the same sanity check card forms run before charging. */
function passesLuhn(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

function isInFuture(expiry: string): boolean {
  const [month, year] = expiry.split("/").map(Number);
  const now = new Date();
  const currentYear = now.getFullYear() % 100;
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

export const cardSchema = z.object({
  number: z
    .string()
    .transform((value) => value.replaceAll(/\s+/g, ""))
    .pipe(
      z
        .string()
        .regex(/^\d{13,19}$/, "Your card number is incomplete.")
        .refine(passesLuhn, "Your card number is invalid.")
    ),
  expiry: z
    .string()
    .trim()
    .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Your card's expiration date is incomplete.")
    .refine(isInFuture, "Your card's expiration date is in the past."),
  cvc: z
    .string()
    .trim()
    .regex(/^\d{3,4}$/, "Your card's security code is incomplete."),
});

export type CardInput = z.input<typeof cardSchema>;

/** Test card offered for autofill on the payment step. */
export const TEST_CARD: CardInput = {
  number: "4242 4242 4242 4242",
  expiry: "12/34",
  cvc: "123",
};

/** Card number that the mock gateway always declines, to exercise the error path. */
export const DECLINED_CARD_NUMBER = "4000000000000002";
