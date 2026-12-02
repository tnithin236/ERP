import { prisma } from "@/lib/prisma";

export async function getDashboardData() {
  const [
    paidInvoicesAgg,
    pendingInvoicesAgg,
    pendingInvoicesCount,
    totalOrders,
    products,
    recentAuditLogs,
    recentOrders,
  ] = await Promise.all([
    prisma.invoice.aggregate({
      where: { status: "PAID" },
      _sum: { totalAmount: true },
    }),
    prisma.invoice.aggregate({
      where: { status: { in: ["UNPAID", "DRAFT"] } },
      _sum: { totalAmount: true },
    }),
    prisma.invoice.count({
      where: { status: { in: ["UNPAID", "DRAFT"] } },
    }),
    prisma.salesOrder.count(),
    prisma.product.findMany({
      orderBy: { currentStock: "asc" },
    }),
    prisma.auditLog.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: { name: true, email: true, role: { select: { name: true } } },
        },
      },
    }),
    prisma.salesOrder.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { name: true } },
        invoice: { select: { invoiceNumber: true, status: true } },
      },
    }),
  ]);

  const lowStockProducts = products.filter(
    (p) => p.currentStock <= p.reorderLevel
  );

  return {
    kpis: {
      totalRevenue: paidInvoicesAgg._sum.totalAmount ?? 0,
      pendingInvoicesCount,
      pendingInvoicesAmount: pendingInvoicesAgg._sum.totalAmount ?? 0,
      lowStockCount: lowStockProducts.length,
      totalOrders,
      totalProducts: products.length,
    },
    lowStockProducts,
    recentAuditLogs,
    recentOrders,
  };
}
