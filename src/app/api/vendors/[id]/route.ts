import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";

const updateVendorSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  email: z.string().email().nullable().optional().or(z.literal("")),
  phone: z.string().nullable().optional(),
  gstin: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("vendors:write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = updateVendorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const existing = await prisma.vendor.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
    }

    const vendor = await prisma.$transaction(async (tx) => {
      const updated = await tx.vendor.update({
        where: { id },
        data: {
          ...parsed.data,
          email:
            parsed.data.email !== undefined
              ? parsed.data.email?.trim().toLowerCase() || null
              : undefined,
          gstin:
            parsed.data.gstin !== undefined
              ? parsed.data.gstin?.trim().toUpperCase() || null
              : undefined,
        },
      });

      await recordAuditLog({
        entityType: "VENDOR",
        entityId: updated.id,
        action: "UPDATE",
        details: `Updated vendor ${updated.name}`,
        userId: auth.user.userId,
        tx,
      });

      return updated;
    });

    return NextResponse.json({ vendor });
  } catch (err) {
    console.error("Update vendor error:", err);
    return NextResponse.json(
      { error: "Failed to update vendor" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("vendors:write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const existing = await prisma.vendor.findUnique({
      where: { id },
      include: { _count: { select: { purchaseOrders: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
    }
    if (existing._count.purchaseOrders > 0) {
      return NextResponse.json(
        { error: "Cannot delete vendor with existing purchase orders" },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.vendor.delete({ where: { id } });
      await recordAuditLog({
        entityType: "VENDOR",
        entityId: id,
        action: "DELETE",
        details: `Deleted vendor ${existing.name}`,
        userId: auth.user.userId,
        tx,
      });
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete vendor error:", err);
    return NextResponse.json(
      { error: "Failed to delete vendor" },
      { status: 500 }
    );
  }
}
