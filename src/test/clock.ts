import { vi } from "vitest";

export const MINUTE_MS = 60 * 1000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

/**
 * The moment every test starts at: Wednesday 11 March 2026, 10:00 local time.
 * The demo seed is dated relative to "now", so a fixed clock makes it repeatable.
 */
export const TEST_NOW = new Date(2026, 2, 11, 10, 0, 0);

/** Moves the faked clock forward. No timers fire; only `Date` changes. */
export function advanceTime(ms: number): void {
  vi.setSystemTime(Date.now() + ms);
}
