import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";
import {
  calculateGst,
  generateNextInvoiceNumber,
  generateNextOrderNumber,
  TaxType,
} from "@/modules/invoicing/gst";

export interface CreateOrderItemInput {
  productId: string;
  quantity: number;
}

export interface CreateOrderInput {
  customerId: string;
  taxType: TaxType;
  notes?: string;
  items: CreateOrderItemInput[];
  userId: string;
}

export async function createSalesOrder({
  customerId,
  taxType,
  notes,
  items,
  userId,
}: CreateOrderInput) {
  if (!items.length) {
    throw new Error("Order must contain at least one item");
  }

  return prisma.$transaction(async (tx) => {
    const customer = await tx.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer) {
      throw new Error("Customer not found");
    }

    const productIds = items.map((i) => i.productId);
    const products = await tx.product.findMany({
      where: { id: { in: productIds } },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    let subtotal = 0;
    const orderItemsData: {
      productId: string;
      quantity: number;
      unitPrice: number;
      lineTotal: number;
    }[] = [];

    for (const item of items) {
      if (item.quantity <= 0) {
        throw new Error("Item quantity must be greater than zero");
      }
      const product = productMap.get(item.productId);
      if (!product) {
        throw new Error(`Product ${item.productId} not found`);
      }
      if (item.quantity > product.currentStock) {
        throw new Error(
          `Insufficient stock for "${product.name}" (${product.sku}). Available: ${product.currentStock}, Requested: ${item.quantity}`
        );
      }

      const lineTotal = Math.round(product.unitPrice * item.quantity * 100) / 100;
      subtotal += lineTotal;
      orderItemsData.push({
        productId: product.id,
        quantity: item.quantity,
        unitPrice: product.unitPrice,
        lineTotal,
      });
    }

    const gst = calculateGst(subtotal, taxType);
    const orderNumber = await generateNextOrderNumber(tx);

    const order = await tx.salesOrder.create({
      data: {
        orderNumber,
        customerId,
        status: "DRAFT",
        taxType: gst.taxType,
        subtotal: gst.subtotal,
        taxAmount: gst.taxAmount,
        totalAmount: gst.totalAmount,
        notes: notes || null,
        createdById: userId,
        items: {
          create: orderItemsData,
        },
      },
      include: {
        customer: true,
        items: { include: { product: true } },
      },
    });

    await recordAuditLog({
      entityType: "SALES_ORDER",
      entityId: order.id,
      action: "CREATE",
      details: `Created draft order ${order.orderNumber} for ${customer.name} (Total: ₹${order.totalAmount.toFixed(2)})`,
      userId,
      tx,
    });

    return order;
  });
}

export async function confirmSalesOrder(orderId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.salesOrder.findUnique({
      where: { id: orderId },
      include: {
        customer: true,
        items: { include: { product: true } },
        invoice: true,
      },
    });

    if (!order) {
      throw new Error("Sales order not found");
    }
    if (order.status !== "DRAFT") {
      throw new Error(`Order ${order.orderNumber} is already ${order.status}`);
    }

    // 1. Re-verify live stock and deduct quantities atomically
    for (const item of order.items) {
      const freshProduct = await tx.product.findUnique({
        where: { id: item.productId },
      });
      if (!freshProduct) {
        throw new Error(`Product ${item.product.name} no longer exists`);
      }
      if (freshProduct.currentStock < item.quantity) {
        throw new Error(
          `Insufficient stock for ${freshProduct.name} (${freshProduct.sku}). Available: ${freshProduct.currentStock}, Required: ${item.quantity}`
        );
      }

      const newStock = freshProduct.currentStock - item.quantity;
      await tx.product.update({
        where: { id: freshProduct.id },
        data: { currentStock: newStock },
      });

      const movement = await tx.stockMovement.create({
        data: {
          productId: freshProduct.id,
          type: "STOCK_OUT",
          quantity: -item.quantity,
          previousStock: freshProduct.currentStock,
          newStock,
          reason: `Sales Order ${order.orderNumber} confirmed`,
          referenceId: order.id,
          userId,
        },
      });

      await recordAuditLog({
        entityType: "STOCK_MOVEMENT",
        entityId: movement.id,
        action: "CREATE",
        details: `STOCK_OUT ${freshProduct.sku}: ${freshProduct.currentStock} -> ${newStock} for ${order.orderNumber}`,
        userId,
        tx,
      });
    }

    // 2. Update order status to CONFIRMED
    const confirmedOrder = await tx.salesOrder.update({
      where: { id: order.id },
      data: {
        status: "CONFIRMED",
        confirmedAt: new Date(),
      },
    });

    // 3. Generate numbered GST-ready Invoice
    const gst = calculateGst(order.subtotal, order.taxType as TaxType);
    const invoiceNumber = await generateNextInvoiceNumber(tx);
    const dueDate = new Date(Date.now() + 1000 * 60 * 60 * 24 * 15); // Net 15 days

    const invoice = await tx.invoice.create({
      data: {
        invoiceNumber,
        salesOrderId: order.id,
        status: "UNPAID",
        taxType: gst.taxType,
        subtotal: gst.subtotal,
        cgstRate: gst.cgstRate,
        sgstRate: gst.sgstRate,
        igstRate: gst.igstRate,
        cgstAmount: gst.cgstAmount,
        sgstAmount: gst.sgstAmount,
        igstAmount: gst.igstAmount,
        totalAmount: gst.totalAmount,
        dueDate,
      },
    });

    await recordAuditLog({
      entityType: "SALES_ORDER",
      entityId: order.id,
      action: "CONFIRM",
      details: `Confirmed ${order.orderNumber} for ${order.customer.name} and generated invoice ${invoiceNumber}`,
      userId,
      tx,
    });

    await recordAuditLog({
      entityType: "INVOICE",
      entityId: invoice.id,
      action: "CREATE",
      details: `Auto-generated GST invoice ${invoiceNumber} (₹${invoice.totalAmount.toFixed(2)}) from ${order.orderNumber}`,
      userId,
      tx,
    });

    return { order: confirmedOrder, invoice };
  });
}

export async function cancelSalesOrder(orderId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.salesOrder.findUnique({
      where: { id: orderId },
      include: { invoice: true },
    });

    if (!order) {
      throw new Error("Sales order not found");
    }
    if (order.status === "CANCELLED") {
      throw new Error("Order is already cancelled");
    }
    if (order.status === "CONFIRMED") {
      throw new Error(
        "Confirmed orders cannot be cancelled directly; cancel the associated invoice instead"
      );
    }

    const updated = await tx.salesOrder.update({
      where: { id: orderId },
      data: { status: "CANCELLED" },
    });

    await recordAuditLog({
      entityType: "SALES_ORDER",
      entityId: order.id,
      action: "STATUS_CHANGE",
      details: `Cancelled draft order ${order.orderNumber}`,
      userId,
      tx,
    });

    return updated;
  });
}
