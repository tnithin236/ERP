import { describe, it, expect } from "vitest";
import { calculateGst } from "../gst";

describe("calculateGst", () => {
  it("computes CGST (9%) + SGST (9%) for intra-state orders", () => {
    const res = calculateGst(10000, "CGST_SGST");
    expect(res.taxType).toBe("CGST_SGST");
    expect(res.cgstRate).toBe(9);
    expect(res.sgstRate).toBe(9);
    expect(res.igstRate).toBe(0);
    expect(res.cgstAmount).toBe(900);
    expect(res.sgstAmount).toBe(900);
    expect(res.igstAmount).toBe(0);
    expect(res.taxAmount).toBe(1800);
    expect(res.totalAmount).toBe(11800);
  });

  it("computes IGST (18%) for inter-state orders", () => {
    const res = calculateGst(20000, "IGST");
    expect(res.taxType).toBe("IGST");
    expect(res.cgstRate).toBe(0);
    expect(res.sgstRate).toBe(0);
    expect(res.igstRate).toBe(18);
    expect(res.igstAmount).toBe(3600);
    expect(res.taxAmount).toBe(3600);
    expect(res.totalAmount).toBe(23600);
  });

  it("rounds fractional amounts to 2 decimal places", () => {
    const res = calculateGst(99.99, "CGST_SGST");
    expect(res.subtotal).toBe(99.99);
    expect(res.cgstAmount).toBe(9);
    expect(res.sgstAmount).toBe(9);
    expect(res.totalAmount).toBe(117.99);
  });
});
