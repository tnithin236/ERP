import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";

const createProductSchema = z.object({
  sku: z.string().min(2, "SKU is required").max(40),
  name: z.string().min(2, "Product name is required").max(120),
  category: z.string().min(2, "Category is required").max(60),
  description: z.string().optional(),
  unitPrice: z.coerce.number().positive("Unit price must be positive"),
  costPrice: z.coerce.number().nonnegative("Cost price must be non-negative"),
  currentStock: z.coerce.number().int().min(0, "Stock cannot be negative"),
  reorderLevel: z.coerce.number().int().min(0, "Reorder level cannot be negative"),
});

export async function GET() {
  const auth = await requireAuth("inventory:read");
  if (auth.error) return auth.error;

  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    include: { vendor: { select: { id: true, name: true } } },
  });

  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth("inventory:write");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const existing = await prisma.product.findUnique({
      where: { sku: data.sku.trim().toUpperCase() },
    });
    if (existing) {
      return NextResponse.json(
        { error: `SKU "${data.sku.trim().toUpperCase()}" already exists` },
        { status: 409 }
      );
    }

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          sku: data.sku.trim().toUpperCase(),
          name: data.name.trim(),
          category: data.category.trim(),
          description: data.description?.trim() || null,
          unitPrice: data.unitPrice,
          costPrice: data.costPrice,
          currentStock: data.currentStock,
          reorderLevel: data.reorderLevel,
        },
      });

      if (created.currentStock > 0) {
        await tx.stockMovement.create({
          data: {
            productId: created.id,
            type: "STOCK_IN",
            quantity: created.currentStock,
            previousStock: 0,
            newStock: created.currentStock,
            reason: "Initial stock on product creation",
            userId: auth.user.userId,
          },
        });
      }

      await recordAuditLog({
        entityType: "PRODUCT",
        entityId: created.id,
        action: "CREATE",
        details: `Created product ${created.sku} (${created.name}) with stock ${created.currentStock} at ₹${created.unitPrice}`,
        userId: auth.user.userId,
        tx,
      });

      return created;
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    console.error("Create product error:", err);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
