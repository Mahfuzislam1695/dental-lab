import { describe, expect, it } from "vitest";

import { cardSchema, DECLINED_CARD_NUMBER, TEST_CARD, type CardInput } from "./payment";

/** The first error message per field, which is the one a form shows. */
function errorsFor(card: CardInput): Record<string, string> {
  const result = cardSchema.safeParse(card);
  const errors: Record<string, string> = {};
  if (result.success) return errors;
  for (const issue of result.error.issues) {
    const field = String(issue.path[0]);
    errors[field] ??= issue.message;
  }
  return errors;
}

// The suite's clock is fixed at 11 March 2026, see src/test/clock.ts.
describe("cardSchema", () => {
  it("accepts the test card and strips the spaces from its number", () => {
    expect(cardSchema.parse(TEST_CARD)).toEqual({
      number: "4242424242424242",
      expiry: "12/34",
      cvc: "123",
    });
  });

  it("accepts a number typed without spaces", () => {
    expect(errorsFor({ ...TEST_CARD, number: "4242424242424242" })).toEqual({});
  });

  it("accepts the card the mock gateway declines, so the decline happens at the gateway", () => {
    expect(errorsFor({ ...TEST_CARD, number: DECLINED_CARD_NUMBER })).toEqual({});
  });

  it("rejects a number that fails the Luhn check", () => {
    expect(errorsFor({ ...TEST_CARD, number: "4242 4242 4242 4241" })).toEqual({
      number: "Your card number is invalid.",
    });
  });

  it("rejects a number with two digits swapped", () => {
    expect(errorsFor({ ...TEST_CARD, number: "4242 4242 4242 4224" })).toEqual({
      number: "Your card number is invalid.",
    });
  });

  it.each(["", "4242", "4242 4242 4242", "4242 4242 4242 4242 4242"])(
    "reports the number '%s' as incomplete",
    (number) => {
      expect(errorsFor({ ...TEST_CARD, number })).toEqual({
        number: "Your card number is incomplete.",
      });
    }
  );

  it("rejects a number with characters that are not digits", () => {
    expect(errorsFor({ ...TEST_CARD, number: "4242-4242-4242-4242" })).toEqual({
      number: "Your card number is incomplete.",
    });
  });

  it("rejects an expiry date in a past year", () => {
    expect(errorsFor({ ...TEST_CARD, expiry: "12/25" })).toEqual({
      expiry: "Your card's expiration date is in the past.",
    });
  });

  it("rejects an expiry date earlier this year", () => {
    expect(errorsFor({ ...TEST_CARD, expiry: "02/26" })).toEqual({
      expiry: "Your card's expiration date is in the past.",
    });
  });

  it("accepts a card that expires this month or later this year", () => {
    expect(errorsFor({ ...TEST_CARD, expiry: "03/26" })).toEqual({});
    expect(errorsFor({ ...TEST_CARD, expiry: "04/26" })).toEqual({});
    expect(errorsFor({ ...TEST_CARD, expiry: "01/27" })).toEqual({});
  });

  it.each(["", "12", "1/30", "13/30", "00/30", "12/2030", "12-30"])(
    "reports the expiry '%s' as incomplete",
    (expiry) => {
      expect(errorsFor({ ...TEST_CARD, expiry })).toEqual({
        expiry: "Your card's expiration date is incomplete.",
      });
    }
  );

  it("accepts three and four digit security codes", () => {
    expect(errorsFor({ ...TEST_CARD, cvc: "123" })).toEqual({});
    expect(errorsFor({ ...TEST_CARD, cvc: "1234" })).toEqual({});
  });

  it.each(["", "12", "12345", "12a", "abc"])(
    "reports the security code '%s' as incomplete",
    (cvc) => {
      expect(errorsFor({ ...TEST_CARD, cvc })).toEqual({
        cvc: "Your card's security code is incomplete.",
      });
    }
  );

  it("reports every wrong field at once", () => {
    expect(Object.keys(errorsFor({ number: "1", expiry: "1", cvc: "1" })).sort()).toEqual([
      "cvc",
      "expiry",
      "number",
    ]);
  });
});
