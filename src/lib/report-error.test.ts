import { describe, expect, it } from "vitest";

import { toErrorReport } from "./report-error";

describe("toErrorReport", () => {
  it("keeps message, stack and source of an error", () => {
    const report = toErrorReport(new Error("Boom"), "dashboard-boundary");

    expect(report).toMatchObject({ message: "Boom", source: "dashboard-boundary" });
    expect(report.stack).toContain("Boom");
    expect(report.occurredAt).toBe(new Date().toISOString());
  });

  it("accepts values that are not errors", () => {
    expect(toErrorReport("plain text", "window.onerror")).toMatchObject({
      message: "plain text",
      stack: undefined,
    });
  });

  it("cuts a very long stack", () => {
    const error = new Error("Deep");
    error.stack = "x".repeat(10_000);

    expect(toErrorReport(error, "test").stack).toHaveLength(4_000);
  });
});
