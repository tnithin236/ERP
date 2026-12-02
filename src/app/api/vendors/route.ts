import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";

const vendorSchema = z.object({
  name: z.string().min(2, "Vendor name is required").max(120),
  email: z.string().email("Valid email is required").optional().or(z.literal("")),
  phone: z.string().optional(),
  gstin: z.string().optional(),
  address: z.string().optional(),
});

export async function GET() {
  const auth = await requireAuth("vendors:read");
  if (auth.error) return auth.error;

  const vendors = await prisma.vendor.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { products: true, purchaseOrders: true } },
    },
  });

  return NextResponse.json({ vendors });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth("vendors:write");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = vendorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid vendor data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const emailNormalized = data.email?.trim().toLowerCase() || null;
    if (emailNormalized) {
      const existing = await prisma.vendor.findUnique({
        where: { email: emailNormalized },
      });
      if (existing) {
        return NextResponse.json(
          { error: "Vendor with this email already exists" },
          { status: 409 }
        );
      }
    }

    const vendor = await prisma.$transaction(async (tx) => {
      const created = await tx.vendor.create({
        data: {
          name: data.name.trim(),
          email: emailNormalized,
          phone: data.phone?.trim() || null,
          gstin: data.gstin?.trim().toUpperCase() || null,
          address: data.address?.trim() || null,
        },
      });

      await recordAuditLog({
        entityType: "VENDOR",
        entityId: created.id,
        action: "CREATE",
        details: `Created vendor ${created.name}`,
        userId: auth.user.userId,
        tx,
      });

      return created;
    });

    return NextResponse.json({ vendor }, { status: 201 });
  } catch (err) {
    console.error("Create vendor error:", err);
    return NextResponse.json(
      { error: "Failed to create vendor" },
      { status: 500 }
    );
  }
}
