import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Mini-ERP database...");

  // 1. Seed Roles
  const adminRole = await prisma.role.upsert({
    where: { name: "ADMIN" },
    update: {},
    create: {
      name: "ADMIN",
      description: "Full system access across all ERP modules and audit logs",
    },
  });

  const inventoryRole = await prisma.role.upsert({
    where: { name: "INVENTORY_MANAGER" },
    update: {},
    create: {
      name: "INVENTORY_MANAGER",
      description: "Manage products, warehouse stock, and stock movements",
    },
  });

  const salesRole = await prisma.role.upsert({
    where: { name: "SALES_FINANCE" },
    update: {},
    create: {
      name: "SALES_FINANCE",
      description: "Manage customers, sales orders, and GST invoices",
    },
  });

  // 2. Seed Users
  const adminPasswordHash = await bcrypt.hash("Admin@123", 10);
  const invPasswordHash = await bcrypt.hash("Inventory@123", 10);
  const salesPasswordHash = await bcrypt.hash("Sales@123", 10);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@erp.local" },
    update: {},
    create: {
      email: "admin@erp.local",
      name: "System Admin",
      passwordHash: adminPasswordHash,
      roleId: adminRole.id,
    },
  });

  const invUser = await prisma.user.upsert({
    where: { email: "inventory@erp.local" },
    update: {},
    create: {
      email: "inventory@erp.local",
      name: "Priya Sharma (Warehouse)",
      passwordHash: invPasswordHash,
      roleId: inventoryRole.id,
    },
  });

  const salesUser = await prisma.user.upsert({
    where: { email: "sales@erp.local" },
    update: {},
    create: {
      email: "sales@erp.local",
      name: "Arjun Mehta (Sales & Finance)",
      passwordHash: salesPasswordHash,
      roleId: salesRole.id,
    },
  });

  // 3. Seed Vendors
  const vendor1 = await prisma.vendor.upsert({
    where: { email: "supply@techcomponents.in" },
    update: {},
    create: {
      name: "TechComponents India Pvt Ltd",
      email: "supply@techcomponents.in",
      phone: "+91-80-4123-9876",
      gstin: "29AABCT1332L1ZT",
      address: "Electronic City Phase 1, Bengaluru, Karnataka",
    },
  });

  const vendor2 = await prisma.vendor.upsert({
    where: { email: "orders@apexindustrial.in" },
    update: {},
    create: {
      name: "Apex Industrial Supplies",
      email: "orders@apexindustrial.in",
      phone: "+91-22-6789-1122",
      gstin: "27AAACA4455M1Z5",
      address: "Andheri East, Mumbai, Maharashtra",
    },
  });

  // 4. Seed Products
  const productsData = [
    {
      sku: "SKU-ELC-001",
      name: "Industrial IoT Gateway Pro",
      category: "Electronics",
      description: "Dual-band industrial gateway with RS485 & MQTT support",
      unitPrice: 14500,
      costPrice: 9800,
      currentStock: 42,
      reorderLevel: 10,
      vendorId: vendor1.id,
    },
    {
      sku: "SKU-ELC-002",
      name: "Smart Barcode Scanner X2",
      category: "Hardware",
      description: "2D wireless handheld barcode scanner with charging dock",
      unitPrice: 5200,
      costPrice: 3400,
      currentStock: 4, // Low stock!
      reorderLevel: 8,
      vendorId: vendor1.id,
    },
    {
      sku: "SKU-PKG-003",
      name: "Thermal Shipping Labels (1000/roll)",
      category: "Consumables",
      description: "4x6 inch direct thermal adhesive labels",
      unitPrice: 650,
      costPrice: 380,
      currentStock: 120,
      reorderLevel: 25,
      vendorId: vendor2.id,
    },
    {
      sku: "SKU-NET-004",
      name: "Managed PoE+ 24-Port Switch",
      category: "Networking",
      description: "Gigabit L2 managed switch for warehouse APs & cameras",
      unitPrice: 22000,
      costPrice: 16500,
      currentStock: 3, // Low stock!
      reorderLevel: 5,
      vendorId: vendor1.id,
    },
    {
      sku: "SKU-PWR-005",
      name: "Online UPS 2kVA Rackmount",
      category: "Power",
      description: "Double-conversion online UPS with LCD telemetry",
      unitPrice: 18900,
      costPrice: 13900,
      currentStock: 15,
      reorderLevel: 4,
      vendorId: vendor2.id,
    },
    {
      sku: "SKU-SEN-006",
      name: "Cold-Chain Temp & Humidity Sensor",
      category: "Electronics",
      description: "LoRaWAN environmental sensor with 3-year battery",
      unitPrice: 3800,
      costPrice: 2250,
      currentStock: 65,
      reorderLevel: 15,
      vendorId: vendor1.id,
    },
  ];

  const products: Record<string, { id: string; unitPrice: number; currentStock: number }> = {};
  for (const p of productsData) {
    const created = await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: p,
    });
    products[p.sku] = created;
  }

  // 5. Seed Customers
  const cust1 = await prisma.customer.upsert({
    where: { email: "procurement@blrlogistics.in" },
    update: {},
    create: {
      name: "Bengaluru Smart Logistics Pvt Ltd",
      email: "procurement@blrlogistics.in",
      phone: "+91-80-2233-4455",
      gstin: "29AABCB1234F1Z2",
      address: "Whitefield Main Rd, Bengaluru",
      state: "Karnataka",
    },
  });

  const cust2 = await prisma.customer.upsert({
    where: { email: "accounts@mumbairetail.co.in" },
    update: {},
    create: {
      name: "Mumbai Retail Mart LLP",
      email: "accounts@mumbairetail.co.in",
      phone: "+91-22-4090-8877",
      gstin: "27AAACM9876K1Z9",
      address: "Lower Parel, Mumbai",
      state: "Maharashtra",
    },
  });

  const cust3 = await prisma.customer.upsert({
    where: { email: "ops@chennaipharm.com" },
    update: {},
    create: {
      name: "Chennai ColdChain Pharma",
      email: "ops@chennaipharm.com",
      phone: "+91-44-2811-6600",
      gstin: "33AAACC5544D1Z1",
      address: "Guindy Industrial Estate, Chennai",
      state: "Tamil Nadu",
    },
  });

  // 6. Seed Sample Orders & Invoices (only if no orders exist yet)
  const existingOrders = await prisma.salesOrder.count();
  if (existingOrders === 0) {
    const p1 = products["SKU-ELC-001"];
    const p3 = products["SKU-PKG-003"];
    const p5 = products["SKU-PWR-005"];

    // Order 1: Paid CGST+SGST Order
    const sub1 = p1.unitPrice * 2 + p3.unitPrice * 10; // 29000 + 6500 = 35500
    const cgst1 = sub1 * 0.09;
    const sgst1 = sub1 * 0.09;
    const total1 = sub1 + cgst1 + sgst1;

    const order1 = await prisma.salesOrder.create({
      data: {
        orderNumber: "SO-2026-0001",
        customerId: cust1.id,
        status: "CONFIRMED",
        taxType: "CGST_SGST",
        subtotal: sub1,
        taxAmount: cgst1 + sgst1,
        totalAmount: total1,
        notes: "Priority dispatch to Whitefield hub",
        createdById: salesUser.id,
        confirmedAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
        items: {
          create: [
            { productId: p1.id, quantity: 2, unitPrice: p1.unitPrice, lineTotal: p1.unitPrice * 2 },
            { productId: p3.id, quantity: 10, unitPrice: p3.unitPrice, lineTotal: p3.unitPrice * 10 },
          ],
        },
        invoice: {
          create: {
            invoiceNumber: "INV-2026-0001",
            status: "PAID",
            taxType: "CGST_SGST",
            subtotal: sub1,
            cgstRate: 9,
            sgstRate: 9,
            igstRate: 0,
            cgstAmount: cgst1,
            sgstAmount: sgst1,
            igstAmount: 0,
            totalAmount: total1,
            issuedAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
            dueDate: new Date(Date.now() - 1000 * 60 * 60 * 24),
            paidAt: new Date(Date.now() - 1000 * 60 * 60 * 20),
          },
        },
      },
    });

    // Order 2: Unpaid IGST Order
    const sub2 = p5.unitPrice * 1;
    const igst2 = sub2 * 0.18;
    const total2 = sub2 + igst2;

    const order2 = await prisma.salesOrder.create({
      data: {
        orderNumber: "SO-2026-0002",
        customerId: cust2.id,
        status: "CONFIRMED",
        taxType: "IGST",
        subtotal: sub2,
        taxAmount: igst2,
        totalAmount: total2,
        notes: "Inter-state delivery (Maharashtra)",
        createdById: salesUser.id,
        confirmedAt: new Date(Date.now() - 1000 * 60 * 60 * 12),
        items: {
          create: [
            { productId: p5.id, quantity: 1, unitPrice: p5.unitPrice, lineTotal: sub2 },
          ],
        },
        invoice: {
          create: {
            invoiceNumber: "INV-2026-0002",
            status: "UNPAID",
            taxType: "IGST",
            subtotal: sub2,
            cgstRate: 0,
            sgstRate: 0,
            igstRate: 18,
            cgstAmount: 0,
            sgstAmount: 0,
            igstAmount: igst2,
            totalAmount: total2,
            issuedAt: new Date(Date.now() - 1000 * 60 * 60 * 12),
            dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
          },
        },
      },
    });

    // Stock movements for demo
    await prisma.stockMovement.createMany({
      data: [
        {
          productId: p1.id,
          type: "STOCK_IN",
          quantity: 44,
          previousStock: 0,
          newStock: 44,
          reason: "Initial warehouse opening balance",
          userId: invUser.id,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72),
        },
        {
          productId: p1.id,
          type: "STOCK_OUT",
          quantity: -2,
          previousStock: 44,
          newStock: 42,
          reason: "Sales Order SO-2026-0001 confirmed",
          referenceId: order1.id,
          userId: salesUser.id,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
        },
        {
          productId: p5.id,
          type: "STOCK_OUT",
          quantity: -1,
          previousStock: 16,
          newStock: 15,
          reason: "Sales Order SO-2026-0002 confirmed",
          referenceId: order2.id,
          userId: salesUser.id,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12),
        },
      ],
    });

    // Initial Audit logs
    await prisma.auditLog.createMany({
      data: [
        {
          entityType: "PRODUCT",
          entityId: p1.id,
          action: "CREATE",
          details: "Seeded initial product catalog (6 SKUs)",
          userId: adminUser.id,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72),
        },
        {
          entityType: "SALES_ORDER",
          entityId: order1.id,
          action: "CONFIRM",
          details: "Confirmed SO-2026-0001 and generated INV-2026-0001",
          userId: salesUser.id,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
        },
        {
          entityType: "INVOICE",
          entityId: "INV-2026-0001",
          action: "STATUS_CHANGE",
          details: "Marked INV-2026-0001 as PAID",
          userId: salesUser.id,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 20),
        },
        {
          entityType: "SALES_ORDER",
          entityId: order2.id,
          action: "CONFIRM",
          details: "Confirmed SO-2026-0002 and generated INV-2026-0002",
          userId: salesUser.id,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12),
        },
      ],
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
