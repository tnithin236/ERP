import React from "react";

type BadgeVariant =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "purple";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-slate-100 text-slate-700 ring-slate-200",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  warning: "bg-amber-50 text-amber-700 ring-amber-200",
  danger: "bg-rose-50 text-rose-700 ring-rose-200",
  info: "bg-sky-50 text-sky-700 ring-sky-200",
  purple: "bg-indigo-50 text-indigo-700 ring-indigo-200",
};

export function Badge({
  children,
  variant = "default",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${VARIANT_CLASSES[variant]}`}
    >
      {children}
    </span>
  );
}

export function statusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case "PAID":
    case "CONFIRMED":
    case "RECEIVED":
    case "STOCK_IN":
    case "CREATE":
      return "success";
    case "UNPAID":
    case "ADJUSTMENT":
    case "UPDATE":
    case "CONFIRM":
      return "warning";
    case "CANCELLED":
    case "STOCK_OUT":
    case "DELETE":
      return "danger";
    case "DRAFT":
    case "ORDERED":
    case "STATUS_CHANGE":
      return "info";
    default:
      return "default";
  }
}
