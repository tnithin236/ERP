import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { createPurchaseOrder } from "@/modules/purchasing/service";

const createPoSchema = z.object({
  vendorId: z.string().min(1, "Vendor is required"),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().positive("Quantity must be > 0"),
        unitCost: z.coerce.number().nonnegative().optional(),
      })
    )
    .min(1, "At least one product is required"),
});

export async function GET() {
  const auth = await requireAuth("purchases:read");
  if (auth.error) return auth.error;

  const purchaseOrders = await prisma.purchaseOrder.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      vendor: { select: { id: true, name: true, email: true } },
      createdBy: { select: { name: true, email: true } },
      items: {
        include: {
          product: { select: { id: true, sku: true, name: true, currentStock: true } },
        },
      },
    },
  });

  return NextResponse.json({ purchaseOrders });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth("purchases:write");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createPoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid purchase order data" },
        { status: 400 }
      );
    }

    const purchaseOrder = await createPurchaseOrder({
      ...parsed.data,
      userId: auth.user.userId,
    });

    return NextResponse.json({ purchaseOrder }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create purchase order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
