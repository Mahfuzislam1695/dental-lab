import { afterEach, beforeEach, vi } from "vitest";

import { TEST_NOW } from "./clock";

// The data layer waits on a simulated network delay; tests skip the wait.
vi.mock("@/lib/mock/latency", () => ({
  latency: (): Promise<void> => Promise.resolve(),
}));

/** In-memory stand-in for the browser's `localStorage`, all the mock database needs. */
function createMemoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => {
      items.delete(key);
    },
    setItem: (key, value) => {
      items.set(key, String(value));
    },
  };
}

vi.stubGlobal("localStorage", createMemoryStorage());

beforeEach(() => {
  // Empty storage makes the next read seed a fresh demo database, dated at TEST_NOW.
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"], now: TEST_NOW });
});

afterEach(() => {
  vi.useRealTimers();
});
