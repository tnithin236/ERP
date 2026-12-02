import { Prisma } from "@prisma/client";

export type TaxType = "CGST_SGST" | "IGST";

export interface GstBreakdown {
  taxType: TaxType;
  subtotal: number;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  taxAmount: number;
  totalAmount: number;
}

export function calculateGst(
  subtotal: number,
  taxType: TaxType,
  gstRate = 18
): GstBreakdown {
  const roundedSub = Math.round(subtotal * 100) / 100;

  if (taxType === "IGST") {
    const igstAmount = Math.round(roundedSub * (gstRate / 100) * 100) / 100;
    return {
      taxType,
      subtotal: roundedSub,
      cgstRate: 0,
      sgstRate: 0,
      igstRate: gstRate,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount,
      taxAmount: igstAmount,
      totalAmount: Math.round((roundedSub + igstAmount) * 100) / 100,
    };
  }

  const halfRate = gstRate / 2;
  const cgstAmount = Math.round(roundedSub * (halfRate / 100) * 100) / 100;
  const sgstAmount = Math.round(roundedSub * (halfRate / 100) * 100) / 100;
  const taxAmount = Math.round((cgstAmount + sgstAmount) * 100) / 100;

  return {
    taxType: "CGST_SGST",
    subtotal: roundedSub,
    cgstRate: halfRate,
    sgstRate: halfRate,
    igstRate: 0,
    cgstAmount,
    sgstAmount,
    igstAmount: 0,
    taxAmount,
    totalAmount: Math.round((roundedSub + taxAmount) * 100) / 100,
  };
}

export async function generateNextOrderNumber(
  tx: Prisma.TransactionClient
): Promise<string> {
  const year = new Date().getFullYear();
  const count = await tx.salesOrder.count();
  const seq = String(count + 1).padStart(4, "0");
  return `SO-${year}-${seq}`;
}

export async function generateNextInvoiceNumber(
  tx: Prisma.TransactionClient
): Promise<string> {
  const year = new Date().getFullYear();
  const count = await tx.invoice.count();
  const seq = String(count + 1).padStart(4, "0");
  return `INV-${year}-${seq}`;
}
