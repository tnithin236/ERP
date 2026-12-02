import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";

const updateProductSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  category: z.string().min(2).max(60).optional(),
  description: z.string().nullable().optional(),
  unitPrice: z.coerce.number().positive().optional(),
  costPrice: z.coerce.number().nonnegative().optional(),
  reorderLevel: z.coerce.number().int().min(0).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("inventory:write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const product = await prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id },
        data: parsed.data,
      });

      await recordAuditLog({
        entityType: "PRODUCT",
        entityId: updated.id,
        action: "UPDATE",
        details: `Updated product ${updated.sku} (${updated.name})`,
        userId: auth.user.userId,
        tx,
      });

      return updated;
    });

    return NextResponse.json({ product });
  } catch (err) {
    console.error("Update product error:", err);
    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("inventory:write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { _count: { select: { orderItems: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (existing._count.orderItems > 0) {
      return NextResponse.json(
        {
          error:
            "Cannot delete a product that is referenced in existing sales orders",
        },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.product.delete({ where: { id } });
      await recordAuditLog({
        entityType: "PRODUCT",
        entityId: id,
        action: "DELETE",
        details: `Deleted product ${existing.sku} (${existing.name})`,
        userId: auth.user.userId,
        tx,
      });
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete product error:", err);
    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 }
    );
  }
}
