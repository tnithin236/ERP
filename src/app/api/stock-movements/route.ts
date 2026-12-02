import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";

export async function GET() {
  const auth = await requireAuth("inventory:read");
  if (auth.error) return auth.error;

  const movements = await prisma.stockMovement.findMany({
    take: 100,
    orderBy: { createdAt: "desc" },
    include: {
      product: { select: { sku: true, name: true } },
      user: { select: { name: true, email: true } },
    },
  });

  return NextResponse.json({ movements });
}
