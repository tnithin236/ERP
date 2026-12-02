import { NextResponse } from "next/server";
import { getSession, RoleName, SessionUser } from "./auth";

export type Permission =
  | "dashboard:view"
  | "inventory:read"
  | "inventory:write"
  | "customers:read"
  | "customers:write"
  | "vendors:read"
  | "vendors:write"
  | "orders:read"
  | "orders:write"
  | "purchases:read"
  | "purchases:write"
  | "invoices:read"
  | "invoices:write"
  | "users:read"
  | "users:write"
  | "settings:read"
  | "settings:write"
  | "audit:read";

const ROLE_PERMISSIONS: Record<RoleName, Permission[]> = {
  ADMIN: [
    "dashboard:view",
    "inventory:read",
    "inventory:write",
    "customers:read",
    "customers:write",
    "vendors:read",
    "vendors:write",
    "orders:read",
    "orders:write",
    "purchases:read",
    "purchases:write",
    "invoices:read",
    "invoices:write",
    "users:read",
    "users:write",
    "settings:read",
    "settings:write",
    "audit:read",
  ],
  INVENTORY_MANAGER: [
    "dashboard:view",
    "settings:read",
    "inventory:read",
    "inventory:write",
    "vendors:read",
    "vendors:write",
    "purchases:read",
    "purchases:write",
  ],
  SALES_FINANCE: [
    "dashboard:view",
    "settings:read",
    "inventory:read", // Needed to view live stock when creating sales orders
    "customers:read",
    "customers:write",
    "orders:read",
    "orders:write",
    "invoices:read",
    "invoices:write",
  ],
};

export function hasPermission(role: RoleName, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export async function requireAuth(
  permission?: Permission
): Promise<
  { user: SessionUser; error?: never } | { user?: never; error: NextResponse }
> {
  const user = await getSession();
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Unauthorized: Please log in" },
        { status: 401 }
      ),
    };
  }

  if (permission && !hasPermission(user.role, permission)) {
    return {
      error: NextResponse.json(
        { error: `Forbidden: Role ${user.role} lacks ${permission}` },
        { status: 403 }
      ),
    };
  }

  return { user };
}
