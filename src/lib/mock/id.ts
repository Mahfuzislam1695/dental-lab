/** Generates a 24 character hex id, the same shape as the ids of the previous backend. */
export function createId(): string {
  return crypto.randomUUID().replaceAll("-", "").slice(0, 24);
}
