import { describe, expect, it } from "vitest";

import { getOrderQuote, getPriceLines, getRushFee, type PricedService } from "./pricing";

const crown: PricedService = { productId: "crown", productName: "Crown", unitPrice: 12_000 };
const implant: PricedService = { productId: "implant", productName: "Implant", unitPrice: 32_000 };
const nightGuard: PricedService = {
  productId: "night-guard",
  productName: "Night guard",
  unitPrice: 9_000,
};

describe("getPriceLines", () => {
  it("returns no lines for no services", () => {
    expect(getPriceLines([])).toEqual([]);
  });

  it("makes one line per service of a different product", () => {
    expect(getPriceLines([crown, implant])).toEqual([
      { productId: "crown", productName: "Crown", quantity: 1, unitPrice: 12_000, total: 12_000 },
      {
        productId: "implant",
        productName: "Implant",
        quantity: 1,
        unitPrice: 32_000,
        total: 32_000,
      },
    ]);
  });

  it("groups services of the same product and multiplies the unit price", () => {
    expect(getPriceLines([crown, crown, crown])).toEqual([
      { productId: "crown", productName: "Crown", quantity: 3, unitPrice: 12_000, total: 36_000 },
    ]);
  });

  it("keeps the order in which products were first added", () => {
    const lines = getPriceLines([implant, crown, nightGuard, crown, implant, implant]);

    expect(lines.map((line) => [line.productId, line.quantity, line.total])).toEqual([
      ["implant", 3, 96_000],
      ["crown", 2, 24_000],
      ["night-guard", 1, 9_000],
    ]);
  });

  it("does not change the services it is given", () => {
    const services = [crown, crown];
    getPriceLines(services);

    expect(services).toEqual([
      { productId: "crown", productName: "Crown", unitPrice: 12_000 },
      { productId: "crown", productName: "Crown", unitPrice: 12_000 },
    ]);
  });
});

describe("getRushFee", () => {
  it("is zero at standard priority", () => {
    expect(getRushFee(12_000, "standard", 25)).toBe(0);
  });

  it("is the given percentage of the subtotal for rush work", () => {
    expect(getRushFee(12_000, "rush", 25)).toBe(3_000);
    expect(getRushFee(12_000, "rush", 100)).toBe(12_000);
  });

  it("is zero when the rush percentage is zero", () => {
    expect(getRushFee(12_000, "rush", 0)).toBe(0);
  });

  it("rounds to whole cents, halves upwards", () => {
    // 25 % of 123.45 is 30.8625
    expect(getRushFee(12_345, "rush", 25)).toBe(3_086);
    // 25 % of 123.46 is 30.865
    expect(getRushFee(12_346, "rush", 25)).toBe(3_087);
    // 25 % of 123.47 is 30.8675
    expect(getRushFee(12_347, "rush", 25)).toBe(3_087);
  });
});

describe("getOrderQuote", () => {
  it("is all zero for an empty order", () => {
    expect(getOrderQuote([], "rush", 25)).toEqual({ lines: [], subtotal: 0, rushFee: 0, total: 0 });
  });

  it("totals the lines at standard priority without a surcharge", () => {
    const quote = getOrderQuote([crown, crown, nightGuard], "standard", 25);

    expect(quote.lines).toHaveLength(2);
    expect(quote.subtotal).toBe(33_000);
    expect(quote.rushFee).toBe(0);
    expect(quote.total).toBe(33_000);
  });

  it("adds the rush surcharge on top of the subtotal", () => {
    const quote = getOrderQuote([crown, crown, nightGuard], "rush", 25);

    expect(quote.subtotal).toBe(33_000);
    expect(quote.rushFee).toBe(8_250);
    expect(quote.total).toBe(41_250);
  });

  it("returns whole cents when the surcharge needs rounding", () => {
    const oddPrice: PricedService = { productId: "odd", productName: "Odd", unitPrice: 3_333 };
    const quote = getOrderQuote([oddPrice], "rush", 25);

    // 25 % of 33.33 is 8.3325
    expect(quote.rushFee).toBe(833);
    expect(quote.total).toBe(4_166);
    expect(Number.isInteger(quote.total)).toBe(true);
  });
});
