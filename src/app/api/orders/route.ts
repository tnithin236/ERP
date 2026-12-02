import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { createSalesOrder } from "@/modules/sales/service";

const createOrderSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  taxType: z.enum(["CGST_SGST", "IGST"]).default("CGST_SGST"),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().positive("Quantity must be > 0"),
      })
    )
    .min(1, "At least one product is required"),
});

export async function GET() {
  const auth = await requireAuth("orders:read");
  if (auth.error) return auth.error;

  const orders = await prisma.salesOrder.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      customer: { select: { id: true, name: true, email: true, state: true } },
      createdBy: { select: { name: true, email: true } },
      items: {
        include: {
          product: { select: { id: true, sku: true, name: true, currentStock: true } },
        },
      },
      invoice: { select: { id: true, invoiceNumber: true, status: true } },
    },
  });

  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth("orders:write");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid order data" },
        { status: 400 }
      );
    }

    const order = await createSalesOrder({
      ...parsed.data,
      userId: auth.user.userId,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create sales order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
