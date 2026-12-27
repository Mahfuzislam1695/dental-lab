/**
 * Time-based one-time passwords (RFC 6238) as authenticator apps produce them:
 * six digits from HMAC-SHA1 over the number of 30-second steps since 1970.
 */

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP_SECONDS = 30;
const DIGITS = 6;
/** A code of the step before or after the current one is accepted, for clocks that drift. */
const ALLOWED_DRIFT_STEPS = 1;

/** A new random shared secret: 160 bits as 32 base32 characters. */
export function generateTotpSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => BASE32_ALPHABET[byte % 32]).join("");
}

function decodeBase32(secret: string): Uint8Array<ArrayBuffer> {
  const clean = secret.toUpperCase().replaceAll(/[^A-Z2-7]/g, "");
  const bytes = new Uint8Array(Math.floor((clean.length * 5) / 8));
  let buffer = 0;
  let bits = 0;
  let index = 0;
  for (const character of clean) {
    buffer = (buffer << 5) | BASE32_ALPHABET.indexOf(character);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes[index++] = (buffer >>> bits) & 0xff;
    }
  }
  return bytes;
}

async function codeAtStep(secret: string, step: number): Promise<string> {
  const counter = new ArrayBuffer(8);
  // The counter is a 64-bit big-endian integer; steps fit in its lower half for millennia.
  new DataView(counter).setUint32(4, step);
  const key = await crypto.subtle.importKey(
    "raw",
    decodeBase32(secret),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, counter));
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    (digest[offset + 1] << 16) |
    (digest[offset + 2] << 8) |
    digest[offset + 3];
  return String(binary % 10 ** DIGITS).padStart(DIGITS, "0");
}

/** The code an authenticator app shows for `secret` at `at`. */
export function getTotpCode(secret: string, at: Date = new Date()): Promise<string> {
  return codeAtStep(secret, Math.floor(at.getTime() / 1000 / STEP_SECONDS));
}

/** True when `code` is valid for `secret` now, or was one step ago or will be one step ahead. */
export async function verifyTotpCode(
  secret: string,
  code: string,
  at: Date = new Date()
): Promise<boolean> {
  const entered = code.replaceAll(/\s/g, "");
  if (!/^\d{6}$/.test(entered)) return false;
  const step = Math.floor(at.getTime() / 1000 / STEP_SECONDS);
  for (let drift = -ALLOWED_DRIFT_STEPS; drift <= ALLOWED_DRIFT_STEPS; drift++) {
    if ((await codeAtStep(secret, step + drift)) === entered) return true;
  }
  return false;
}

/** The address an authenticator app reads from a QR code or opens as a link. */
export function getTotpUri(secret: string, account: string, issuer: string): string {
  const label = encodeURIComponent(`${issuer}:${account}`);
  const query = new URLSearchParams({ secret, issuer, digits: String(DIGITS), period: "30" });
  return `otpauth://totp/${label}?${query.toString()}`;
}
