import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export type MovementType = "STOCK_IN" | "STOCK_OUT" | "ADJUSTMENT";

interface AdjustStockInput {
  productId: string;
  type: MovementType;
  quantity: number; // positive integer for STOCK_IN / STOCK_OUT, signed or absolute for ADJUSTMENT
  reason: string;
  userId: string;
}

export async function adjustProductStock({
  productId,
  type,
  quantity,
  reason,
  userId,
}: AdjustStockInput) {
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new Error("Product not found");
    }

    let delta = quantity;
    if (type === "STOCK_IN") {
      delta = Math.abs(quantity);
    } else if (type === "STOCK_OUT") {
      delta = -Math.abs(quantity);
    }

    if (delta === 0) {
      throw new Error("Adjustment quantity cannot be zero");
    }

    const newStock = product.currentStock + delta;
    if (newStock < 0) {
      throw new Error(
        `Insufficient stock for ${product.name}. Available: ${product.currentStock}, requested deduction: ${Math.abs(delta)}`
      );
    }

    const updatedProduct = await tx.product.update({
      where: { id: productId },
      data: { currentStock: newStock },
    });

    const movement = await tx.stockMovement.create({
      data: {
        productId,
        type,
        quantity: delta,
        previousStock: product.currentStock,
        newStock,
        reason,
        userId,
      },
    });

    await recordAuditLog({
      entityType: "STOCK_MOVEMENT",
      entityId: movement.id,
      action: "CREATE",
      details: `${type} on ${product.sku} (${product.name}): ${product.currentStock} -> ${newStock} (${delta > 0 ? `+${delta}` : delta}). Reason: ${reason}`,
      userId,
      tx,
    });

    return { product: updatedProduct, movement };
  });
}
