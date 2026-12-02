import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";

const updateCustomerSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  email: z.string().email().optional(),
  phone: z.string().nullable().optional(),
  gstin: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  state: z.string().min(2).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("customers:write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = updateCustomerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const existing = await prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    const customer = await prisma.$transaction(async (tx) => {
      const updated = await tx.customer.update({
        where: { id },
        data: {
          ...parsed.data,
          email: parsed.data.email?.toLowerCase().trim(),
          gstin:
            parsed.data.gstin !== undefined
              ? parsed.data.gstin?.trim().toUpperCase() || null
              : undefined,
        },
      });

      await recordAuditLog({
        entityType: "CUSTOMER",
        entityId: updated.id,
        action: "UPDATE",
        details: `Updated customer ${updated.name}`,
        userId: auth.user.userId,
        tx,
      });

      return updated;
    });

    return NextResponse.json({ customer });
  } catch (err) {
    console.error("Update customer error:", err);
    return NextResponse.json(
      { error: "Failed to update customer" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("customers:write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const existing = await prisma.customer.findUnique({
      where: { id },
      include: { _count: { select: { salesOrders: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }
    if (existing._count.salesOrders > 0) {
      return NextResponse.json(
        { error: "Cannot delete customer with existing sales orders" },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.customer.delete({ where: { id } });
      await recordAuditLog({
        entityType: "CUSTOMER",
        entityId: id,
        action: "DELETE",
        details: `Deleted customer ${existing.name}`,
        userId: auth.user.userId,
        tx,
      });
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete customer error:", err);
    return NextResponse.json(
      { error: "Failed to delete customer" },
      { status: 500 }
    );
  }
}
