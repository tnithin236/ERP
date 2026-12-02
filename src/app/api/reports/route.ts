import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

export async function GET() {
  const auth = await requireAuth("dashboard:view");
  if (auth.error) return auth.error;

  const [products, invoices, confirmedOrderItems] = await Promise.all([
    prisma.product.findMany(),
    prisma.invoice.findMany({
      where: { status: { not: "CANCELLED" } },
    }),
    prisma.salesOrderItem.findMany({
      where: { salesOrder: { status: "CONFIRMED" } },
      include: { product: { select: { sku: true, name: true, category: true } } },
    }),
  ]);

  const inventoryValuation = products.reduce(
    (acc, p) => {
      acc.totalUnits += p.currentStock;
      acc.costValue += p.currentStock * p.costPrice;
      acc.retailValue += p.currentStock * p.unitPrice;
      if (p.currentStock <= p.reorderLevel) acc.lowStockCount += 1;
      return acc;
    },
    { totalUnits: 0, costValue: 0, retailValue: 0, lowStockCount: 0 }
  );

  const gstSummary = invoices.reduce(
    (acc, inv) => {
      acc.taxableSubtotal += inv.subtotal;
      acc.cgstTotal += inv.cgstAmount;
      acc.sgstTotal += inv.sgstAmount;
      acc.igstTotal += inv.igstAmount;
      acc.grandTotal += inv.totalAmount;
      if (inv.status === "PAID") acc.paidTotal += inv.totalAmount;
      if (inv.status === "UNPAID" || inv.status === "DRAFT") {
        acc.unpaidTotal += inv.totalAmount;
      }
      return acc;
    },
    {
      taxableSubtotal: 0,
      cgstTotal: 0,
      sgstTotal: 0,
      igstTotal: 0,
      grandTotal: 0,
      paidTotal: 0,
      unpaidTotal: 0,
    }
  );

  const productSalesMap = new Map<
    string,
    { sku: string; name: string; category: string; unitsSold: number; revenue: number }
  >();

  for (const item of confirmedOrderItems) {
    const existing = productSalesMap.get(item.productId) || {
      sku: item.product.sku,
      name: item.product.name,
      category: item.product.category,
      unitsSold: 0,
      revenue: 0,
    };
    existing.unitsSold += item.quantity;
    existing.revenue += item.lineTotal;
    productSalesMap.set(item.productId, existing);
  }

  const topProducts = Array.from(productSalesMap.values()).sort(
    (a, b) => b.revenue - a.revenue
  );

  return NextResponse.json({
    inventoryValuation,
    gstSummary,
    topProducts,
  });
}
