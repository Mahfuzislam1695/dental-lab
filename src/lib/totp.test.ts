import { describe, expect, it } from "vitest";

import { generateTotpSecret, getTotpCode, getTotpUri, verifyTotpCode } from "./totp";

/** "12345678901234567890" in base32: the shared secret of the RFC 6238 test vectors. */
const RFC_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

describe("getTotpCode", () => {
  it.each([
    [59, "287082"],
    [1_111_111_109, "081804"],
    [1_234_567_890, "005924"],
    [2_000_000_000, "279037"],
  ])("matches the RFC 6238 vector at %i seconds", async (seconds, code) => {
    expect(await getTotpCode(RFC_SECRET, new Date(seconds * 1000))).toBe(code);
  });
});

describe("verifyTotpCode", () => {
  const at = new Date(1_234_567_890 * 1000);

  it("accepts the current code, with or without spaces", async () => {
    expect(await verifyTotpCode(RFC_SECRET, "005924", at)).toBe(true);
    expect(await verifyTotpCode(RFC_SECRET, "005 924", at)).toBe(true);
  });

  it("accepts the code of the neighbouring step", async () => {
    const previous = await getTotpCode(RFC_SECRET, new Date(at.getTime() - 30_000));
    expect(await verifyTotpCode(RFC_SECRET, previous, at)).toBe(true);
  });

  it("rejects an old code, a wrong code and anything that is not six digits", async () => {
    const old = await getTotpCode(RFC_SECRET, new Date(at.getTime() - 120_000));
    expect(await verifyTotpCode(RFC_SECRET, old, at)).toBe(false);
    expect(await verifyTotpCode(RFC_SECRET, "000000", at)).toBe(false);
    expect(await verifyTotpCode(RFC_SECRET, "12345", at)).toBe(false);
    expect(await verifyTotpCode(RFC_SECRET, "abcdef", at)).toBe(false);
  });
});

describe("generateTotpSecret", () => {
  it("makes a different 32-character base32 secret each time", () => {
    const first = generateTotpSecret();
    expect(first).toMatch(/^[A-Z2-7]{32}$/);
    expect(generateTotpSecret()).not.toBe(first);
  });
});

describe("getTotpUri", () => {
  it("names the issuer, the account and the secret", () => {
    expect(getTotpUri("ABC", "lab@example.com", "DentalLab")).toBe(
      "otpauth://totp/DentalLab%3Alab%40example.com?secret=ABC&issuer=DentalLab&digits=6&period=30"
    );
  });
});
