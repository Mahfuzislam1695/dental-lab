import { describe, expect, it } from "vitest";

import { ALL_TEETH } from "@/lib/constants/teeth";

import {
  ARCH_CODES,
  ARCH_LABELS,
  formatTooth,
  formatToothLabel,
  getArch,
  isArchCode,
  isToothCode,
  toPalmer,
  toUniversal,
} from "./teeth";

describe("toUniversal", () => {
  it.each([
    [18, 1],
    [16, 3],
    [11, 8],
  ])("upper right: FDI %i → %i", (fdi, universal) => {
    expect(toUniversal(fdi)).toBe(universal);
  });

  it.each([
    [21, 9],
    [26, 14],
    [28, 16],
  ])("upper left: FDI %i → %i", (fdi, universal) => {
    expect(toUniversal(fdi)).toBe(universal);
  });

  it.each([
    [38, 17],
    [36, 19],
    [31, 24],
  ])("lower left: FDI %i → %i", (fdi, universal) => {
    expect(toUniversal(fdi)).toBe(universal);
  });

  it.each([
    [41, 25],
    [46, 30],
    [48, 32],
  ])("lower right: FDI %i → %i", (fdi, universal) => {
    expect(toUniversal(fdi)).toBe(universal);
  });

  it("maps the 32 FDI teeth onto 1 to 32 without gaps or doubles", () => {
    const universal = ALL_TEETH.map(toUniversal).sort((a, b) => a - b);

    expect(universal).toEqual(Array.from({ length: 32 }, (_, index) => index + 1));
  });
});

describe("toPalmer", () => {
  it.each([
    [11, "UR1"],
    [16, "UR6"],
    [18, "UR8"],
    [21, "UL1"],
    [28, "UL8"],
    [31, "LL1"],
    [36, "LL6"],
    [41, "LR1"],
    [48, "LR8"],
  ])("FDI %i → %s", (fdi, palmer) => {
    expect(toPalmer(fdi)).toBe(palmer);
  });

  it("gives every tooth its own notation", () => {
    expect(new Set(ALL_TEETH.map(toPalmer)).size).toBe(32);
  });
});

describe("arch codes", () => {
  it("uses 1 for the upper and 2 for the lower arch", () => {
    expect(ARCH_CODES).toEqual({ upper: 1, lower: 2 });
  });

  it("recognises arch codes only", () => {
    expect(isArchCode(1)).toBe(true);
    expect(isArchCode(2)).toBe(true);
    expect(isArchCode(0)).toBe(false);
    expect(isArchCode(3)).toBe(false);
    expect(isArchCode(11)).toBe(false);
  });

  it("recognises the 32 FDI tooth numbers only", () => {
    expect(ALL_TEETH.every(isToothCode)).toBe(true);
    for (const code of [1, 2, 10, 19, 20, 29, 30, 39, 40, 49, 51]) {
      expect(isToothCode(code)).toBe(false);
    }
  });

  it("never treats a code as both a tooth and an arch", () => {
    for (let code = 0; code <= 50; code++) {
      expect(isToothCode(code) && isArchCode(code)).toBe(false);
    }
  });
});

describe("getArch", () => {
  it("names the arch of an arch code", () => {
    expect(getArch(ARCH_CODES.upper)).toBe("upper");
    expect(getArch(ARCH_CODES.lower)).toBe("lower");
  });

  it("puts FDI quadrants 1 and 2 in the upper jaw", () => {
    expect(getArch(11)).toBe("upper");
    expect(getArch(18)).toBe("upper");
    expect(getArch(21)).toBe("upper");
    expect(getArch(28)).toBe("upper");
  });

  it("puts FDI quadrants 3 and 4 in the lower jaw", () => {
    expect(getArch(31)).toBe("lower");
    expect(getArch(38)).toBe("lower");
    expect(getArch(41)).toBe("lower");
    expect(getArch(48)).toBe("lower");
  });
});

describe("formatTooth", () => {
  it("writes a tooth in the chosen numbering system", () => {
    expect(formatTooth(16, "fdi")).toBe("16");
    expect(formatTooth(16, "universal")).toBe("3");
    expect(formatTooth(16, "palmer")).toBe("UR6");
    expect(formatTooth(36, "universal")).toBe("19");
    expect(formatTooth(36, "palmer")).toBe("LL6");
  });

  it.each(["fdi", "universal", "palmer"] as const)("names an arch in the %s system", (system) => {
    expect(formatTooth(ARCH_CODES.upper, system)).toBe(ARCH_LABELS.upper);
    expect(formatTooth(ARCH_CODES.lower, system)).toBe(ARCH_LABELS.lower);
  });
});

describe("formatToothLabel", () => {
  it("prefixes a tooth number with 'Tooth'", () => {
    expect(formatToothLabel(16, "fdi")).toBe("Tooth 16");
    expect(formatToothLabel(16, "universal")).toBe("Tooth 3");
    expect(formatToothLabel(16, "palmer")).toBe("Tooth UR6");
  });

  it("uses the bare arch name for an arch", () => {
    expect(formatToothLabel(ARCH_CODES.upper, "fdi")).toBe("Upper arch");
    expect(formatToothLabel(ARCH_CODES.lower, "palmer")).toBe("Lower arch");
  });
});
