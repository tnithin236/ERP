import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

export async function GET() {
  const auth = await requireAuth("invoices:read");
  if (auth.error) return auth.error;

  const invoices = await prisma.invoice.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      salesOrder: {
        include: {
          customer: true,
          items: { include: { product: true } },
        },
      },
    },
  });

  return NextResponse.json({ invoices });
}
