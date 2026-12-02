import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export interface CreatePurchaseOrderItemInput {
  productId: string;
  quantity: number;
  unitCost?: number;
}

export interface CreatePurchaseOrderInput {
  vendorId: string;
  notes?: string;
  items: CreatePurchaseOrderItemInput[];
  userId: string;
}

export async function createPurchaseOrder({
  vendorId,
  notes,
  items,
  userId,
}: CreatePurchaseOrderInput) {
  if (!items.length) {
    throw new Error("Purchase order must contain at least one item");
  }

  return prisma.$transaction(async (tx) => {
    const vendor = await tx.vendor.findUnique({ where: { id: vendorId } });
    if (!vendor) {
      throw new Error("Vendor not found");
    }

    const productIds = items.map((i) => i.productId);
    const products = await tx.product.findMany({
      where: { id: { in: productIds } },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    let totalAmount = 0;
    const poItemsData: {
      productId: string;
      quantity: number;
      unitCost: number;
      lineTotal: number;
    }[] = [];

    for (const item of items) {
      if (item.quantity <= 0) {
        throw new Error("Quantity must be greater than zero");
      }
      const product = productMap.get(item.productId);
      if (!product) {
        throw new Error(`Product ${item.productId} not found`);
      }

      const unitCost =
        item.unitCost !== undefined && item.unitCost >= 0
          ? item.unitCost
          : product.costPrice;
      const lineTotal = Math.round(unitCost * item.quantity * 100) / 100;
      totalAmount += lineTotal;

      poItemsData.push({
        productId: product.id,
        quantity: item.quantity,
        unitCost,
        lineTotal,
      });
    }

    const year = new Date().getFullYear();
    const count = await tx.purchaseOrder.count();
    const poNumber = `PO-${year}-${String(count + 1).padStart(4, "0")}`;

    const po = await tx.purchaseOrder.create({
      data: {
        poNumber,
        vendorId,
        status: "DRAFT",
        totalAmount: Math.round(totalAmount * 100) / 100,
        notes: notes || null,
        createdById: userId,
        items: { create: poItemsData },
      },
      include: {
        vendor: true,
        items: { include: { product: true } },
      },
    });

    await recordAuditLog({
      entityType: "PURCHASE_ORDER",
      entityId: po.id,
      action: "CREATE",
      details: `Created purchase order ${po.poNumber} for ${vendor.name} (Total: ₹${po.totalAmount.toFixed(2)})`,
      userId,
      tx,
    });

    return po;
  });
}

export async function markPurchaseOrderOrdered(poId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const po = await tx.purchaseOrder.findUnique({ where: { id: poId } });
    if (!po) throw new Error("Purchase order not found");
    if (po.status !== "DRAFT") {
      throw new Error(`Only DRAFT purchase orders can be marked as ORDERED`);
    }

    const updated = await tx.purchaseOrder.update({
      where: { id: poId },
      data: { status: "ORDERED", orderedAt: new Date() },
    });

    await recordAuditLog({
      entityType: "PURCHASE_ORDER",
      entityId: po.id,
      action: "STATUS_CHANGE",
      details: `Marked ${po.poNumber} as ORDERED`,
      userId,
      tx,
    });

    return updated;
  });
}

export async function receivePurchaseOrder(poId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const po = await tx.purchaseOrder.findUnique({
      where: { id: poId },
      include: {
        vendor: true,
        items: { include: { product: true } },
      },
    });

    if (!po) throw new Error("Purchase order not found");
    if (po.status !== "DRAFT" && po.status !== "ORDERED") {
      throw new Error(`Purchase order ${po.poNumber} is already ${po.status}`);
    }

    for (const item of po.items) {
      const freshProduct = await tx.product.findUnique({
        where: { id: item.productId },
      });
      if (!freshProduct) {
        throw new Error(`Product ${item.product.name} no longer exists`);
      }

      const newStock = freshProduct.currentStock + item.quantity;
      await tx.product.update({
        where: { id: freshProduct.id },
        data: { currentStock: newStock },
      });

      const movement = await tx.stockMovement.create({
        data: {
          productId: freshProduct.id,
          type: "STOCK_IN",
          quantity: item.quantity,
          previousStock: freshProduct.currentStock,
          newStock,
          reason: `Purchase Order ${po.poNumber} received from ${po.vendor.name}`,
          referenceId: po.id,
          userId,
        },
      });

      await recordAuditLog({
        entityType: "STOCK_MOVEMENT",
        entityId: movement.id,
        action: "CREATE",
        details: `STOCK_IN ${freshProduct.sku}: ${freshProduct.currentStock} -> ${newStock} (+${item.quantity}) from ${po.poNumber}`,
        userId,
        tx,
      });
    }

    const received = await tx.purchaseOrder.update({
      where: { id: po.id },
      data: {
        status: "RECEIVED",
        receivedAt: new Date(),
      },
    });

    await recordAuditLog({
      entityType: "PURCHASE_ORDER",
      entityId: po.id,
      action: "CONFIRM",
      details: `Received goods for ${po.poNumber} from ${po.vendor.name} and updated inventory`,
      userId,
      tx,
    });

    return received;
  });
}

export async function cancelPurchaseOrder(poId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const po = await tx.purchaseOrder.findUnique({ where: { id: poId } });
    if (!po) throw new Error("Purchase order not found");
    if (po.status === "RECEIVED") {
      throw new Error("Cannot cancel a purchase order that has already been received");
    }
    if (po.status === "CANCELLED") {
      throw new Error("Purchase order is already cancelled");
    }

    const updated = await tx.purchaseOrder.update({
      where: { id: poId },
      data: { status: "CANCELLED" },
    });

    await recordAuditLog({
      entityType: "PURCHASE_ORDER",
      entityId: po.id,
      action: "STATUS_CHANGE",
      details: `Cancelled purchase order ${po.poNumber}`,
      userId,
      tx,
    });

    return updated;
  });
}
