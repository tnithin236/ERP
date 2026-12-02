import { describe, it, expect } from "vitest";
import { hasPermission } from "../rbac";

describe("RBAC permissions matrix", () => {
  it("grants ADMIN full access including audit and user management", () => {
    expect(hasPermission("ADMIN", "audit:read")).toBe(true);
    expect(hasPermission("ADMIN", "users:write")).toBe(true);
    expect(hasPermission("ADMIN", "inventory:write")).toBe(true);
    expect(hasPermission("ADMIN", "orders:write")).toBe(true);
    expect(hasPermission("ADMIN", "purchases:write")).toBe(true);
  });

  it("restricts INVENTORY_MANAGER to inventory, vendors, and purchasing", () => {
    expect(hasPermission("INVENTORY_MANAGER", "inventory:write")).toBe(true);
    expect(hasPermission("INVENTORY_MANAGER", "vendors:write")).toBe(true);
    expect(hasPermission("INVENTORY_MANAGER", "purchases:write")).toBe(true);
    expect(hasPermission("INVENTORY_MANAGER", "orders:write")).toBe(false);
    expect(hasPermission("INVENTORY_MANAGER", "invoices:write")).toBe(false);
    expect(hasPermission("INVENTORY_MANAGER", "audit:read")).toBe(false);
  });

  it("restricts SALES_FINANCE to customers, orders, invoices, and read-only inventory", () => {
    expect(hasPermission("SALES_FINANCE", "inventory:read")).toBe(true);
    expect(hasPermission("SALES_FINANCE", "inventory:write")).toBe(false);
    expect(hasPermission("SALES_FINANCE", "customers:write")).toBe(true);
    expect(hasPermission("SALES_FINANCE", "orders:write")).toBe(true);
    expect(hasPermission("SALES_FINANCE", "invoices:write")).toBe(true);
    expect(hasPermission("SALES_FINANCE", "users:read")).toBe(false);
  });
});
