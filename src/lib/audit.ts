import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export type AuditEntityType =
  | "PRODUCT"
  | "STOCK_MOVEMENT"
  | "CUSTOMER"
  | "VENDOR"
  | "SALES_ORDER"
  | "PURCHASE_ORDER"
  | "INVOICE"
  | "USER";

export type AuditAction =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "CONFIRM"
  | "STATUS_CHANGE";

interface AuditLogInput {
  entityType: AuditEntityType;
  entityId: string;
  action: AuditAction;
  details: string | Record<string, unknown>;
  userId: string;
  tx?: Prisma.TransactionClient;
}

export async function recordAuditLog({
  entityType,
  entityId,
  action,
  details,
  userId,
  tx,
}: AuditLogInput) {
  const client = tx ?? prisma;
  const serializedDetails =
    typeof details === "string" ? details : JSON.stringify(details);

  return client.auditLog.create({
    data: {
      entityType,
      entityId,
      action,
      details: serializedDetails,
      userId,
    },
  });
}
