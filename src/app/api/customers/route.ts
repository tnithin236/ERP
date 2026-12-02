import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";

const customerSchema = z.object({
  name: z.string().min(2, "Customer name is required").max(120),
  email: z.string().email("Valid email is required"),
  phone: z.string().optional(),
  gstin: z.string().optional(),
  address: z.string().optional(),
  state: z.string().min(2, "State is required").default("Karnataka"),
});

export async function GET() {
  const auth = await requireAuth("customers:read");
  if (auth.error) return auth.error;

  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { salesOrders: true } } },
  });

  return NextResponse.json({ customers });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth("customers:write");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = customerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid customer data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const emailNormalized = data.email.toLowerCase().trim();
    const existing = await prisma.customer.findUnique({
      where: { email: emailNormalized },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Customer with this email already exists" },
        { status: 409 }
      );
    }

    const customer = await prisma.$transaction(async (tx) => {
      const created = await tx.customer.create({
        data: {
          name: data.name.trim(),
          email: emailNormalized,
          phone: data.phone?.trim() || null,
          gstin: data.gstin?.trim().toUpperCase() || null,
          address: data.address?.trim() || null,
          state: data.state.trim(),
        },
      });

      await recordAuditLog({
        entityType: "CUSTOMER",
        entityId: created.id,
        action: "CREATE",
        details: `Created customer ${created.name} (${created.email})`,
        userId: auth.user.userId,
        tx,
      });

      return created;
    });

    return NextResponse.json({ customer }, { status: 201 });
  } catch (err) {
    console.error("Create customer error:", err);
    return NextResponse.json(
      { error: "Failed to create customer" },
      { status: 500 }
    );
  }
}
