import type { User } from "@/types/user";

type AccountDefaults = Pick<
  User,
  "status" | "mustChangePassword" | "failedLogins" | "lockedUntil" | "preferences"
>;

/**
 * Fields every new account starts with. Accounts whose password was chosen by
 * somebody else (an admin creating an employee or a lab) must replace it at
 * the first sign-in.
 */
export function newAccountDefaults(passwordChosenByOwner: boolean): AccountDefaults {
  return {
    status: "ACTIVE",
    mustChangePassword: !passwordChosenByOwner,
    failedLogins: 0,
    lockedUntil: null,
    preferences: { toothNumbering: "fdi" },
  };
}

/** Letters and digits that cannot be mistaken for one another when read aloud or copied. */
const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const TEMPORARY_PASSWORD_LENGTH = 12;

/** A random one-time password for an account created on somebody's behalf. */
export function generateTemporaryPassword(): string {
  const random = crypto.getRandomValues(new Uint32Array(TEMPORARY_PASSWORD_LENGTH));
  return Array.from(random, (value) => PASSWORD_ALPHABET[value % PASSWORD_ALPHABET.length]).join(
    ""
  );
}

/** Returned once when an account is created for somebody else, so the creator can pass it on. */
export interface CreatedAccount<TAccount> {
  account: TAccount;
  temporaryPassword: string;
}
