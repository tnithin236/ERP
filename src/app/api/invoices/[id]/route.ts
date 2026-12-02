import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";

const updateInvoiceSchema = z.object({
  status: z.enum(["DRAFT", "UNPAID", "PAID", "CANCELLED"]),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("invoices:read");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: {
      salesOrder: {
        include: {
          customer: true,
          createdBy: { select: { name: true, email: true } },
          items: { include: { product: true } },
        },
      },
    },
  });

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  return NextResponse.json({ invoice });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("invoices:write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = updateInvoiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid status" },
        { status: 400 }
      );
    }

    const existing = await prisma.invoice.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const newStatus = parsed.data.status;
    const invoice = await prisma.$transaction(async (tx) => {
      const updated = await tx.invoice.update({
        where: { id },
        data: {
          status: newStatus,
          paidAt: newStatus === "PAID" ? new Date() : null,
        },
      });

      await recordAuditLog({
        entityType: "INVOICE",
        entityId: updated.id,
        action: "STATUS_CHANGE",
        details: `Invoice ${updated.invoiceNumber} status changed: ${existing.status} -> ${newStatus}`,
        userId: auth.user.userId,
        tx,
      });

      return updated;
    });

    return NextResponse.json({ invoice });
  } catch (err) {
    console.error("Update invoice error:", err);
    return NextResponse.json(
      { error: "Failed to update invoice" },
      { status: 500 }
    );
  }
}
