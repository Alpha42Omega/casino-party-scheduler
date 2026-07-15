import { describe, expect, it } from "vitest";
import { calculateQuoteTotals, formatCurrency } from "./quotes";

describe("calculateQuoteTotals", () => {
  it("computes a plain subtotal with no discount or tax", () => {
    const result = calculateQuoteTotals(
      [{ quantity: 2, unitPrice: 100 }],
      0,
      "PERCENT",
      0
    );
    expect(result.subtotal).toBe(200);
    expect(result.discountAmount).toBe(0);
    expect(result.taxAmount).toBe(0);
    expect(result.total).toBe(200);
  });

  it("applies a percent discount before tax", () => {
    const result = calculateQuoteTotals(
      [{ quantity: 1, unitPrice: 450 }],
      8,
      "PERCENT",
      10
    );
    expect(result.subtotal).toBe(450);
    expect(result.discountAmount).toBeCloseTo(45, 5);
    expect(result.discountedSubtotal).toBeCloseTo(405, 5);
    expect(result.taxAmount).toBeCloseTo(32.4, 5);
    expect(result.total).toBeCloseTo(437.4, 5);
  });

  it("applies a flat discount before tax", () => {
    const result = calculateQuoteTotals(
      [{ quantity: 1, unitPrice: 200 }],
      10,
      "FLAT",
      50
    );
    expect(result.discountAmount).toBe(50);
    expect(result.discountedSubtotal).toBe(150);
    expect(result.taxAmount).toBeCloseTo(15, 5);
    expect(result.total).toBeCloseTo(165, 5);
  });

  it("clamps a discount larger than the subtotal instead of going negative", () => {
    const result = calculateQuoteTotals(
      [{ quantity: 1, unitPrice: 50 }],
      0,
      "FLAT",
      500
    );
    expect(result.discountAmount).toBe(50);
    expect(result.discountedSubtotal).toBe(0);
    expect(result.total).toBe(0);
  });

  it("sums multiple line items", () => {
    const result = calculateQuoteTotals(
      [
        { quantity: 1, unitPrice: 450 },
        { quantity: 2, unitPrice: 25.5 },
      ],
      0,
      "PERCENT",
      0
    );
    expect(result.subtotal).toBeCloseTo(501, 5);
  });

  it("handles an empty line item list", () => {
    const result = calculateQuoteTotals([], 8, "PERCENT", 10);
    expect(result.subtotal).toBe(0);
    expect(result.total).toBe(0);
  });
});

describe("formatCurrency", () => {
  it("formats with two decimal places and a dollar sign", () => {
    expect(formatCurrency(437.4)).toBe("$437.40");
    expect(formatCurrency(0)).toBe("$0.00");
    expect(formatCurrency(1000)).toBe("$1,000.00");
  });
});
