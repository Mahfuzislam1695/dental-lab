import { describe, expect, it } from "vitest";

import { getInitials } from "./person-cell";

describe("getInitials", () => {
  it("takes the first letters of the first and last word", () => {
    expect(getInitials("Sophia Clark")).toBe("SC");
    expect(getInitials("Smile Dental Clinic")).toBe("SC");
    expect(getInitials("ava")).toBe("A");
  });

  it("skips titles", () => {
    expect(getInitials("Dr. Sarah Mitchell")).toBe("SM");
    expect(getInitials("Dr James Carter")).toBe("JC");
  });

  it("is empty for an empty name", () => {
    expect(getInitials("  ")).toBe("");
  });
});
