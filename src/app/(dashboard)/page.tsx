"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  IndianRupee,
  FileWarning,
  AlertTriangle,
  ShoppingBag,
  Activity,
  ArrowUpRight,
} from "lucide-react";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";

interface DashboardData {
  kpis: {
    totalRevenue: number;
    pendingInvoicesCount: number;
    pendingInvoicesAmount: number;
    lowStockCount: number;
    totalOrders: number;
    totalProducts: number;
  };
  lowStockProducts: {
    id: string;
    sku: string;
    name: string;
    category: string;
    currentStock: number;
    reorderLevel: number;
  }[];
  recentAuditLogs: {
    id: string;
    entityType: string;
    entityId: string;
    action: string;
    details: string;
    createdAt: string;
    user: { name: string; email: string; role: { name: string } };
  }[];
  recentOrders: {
    id: string;
    orderNumber: string;
    status: string;
    totalAmount: number;
    createdAt: string;
    customer: { name: string };
    invoice: { invoiceNumber: string; status: string } | null;
  }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl bg-white p-5 ring-1 ring-slate-200"
            />
          ))}
        </div>
      </div>
    );
  }

  const { kpis, lowStockProducts, recentAuditLogs, recentOrders } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Operations Dashboard
        </h1>
        <p className="text-sm text-slate-500">
          Real-time overview across Inventory, Sales Orders, and GST Invoicing.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-white p-5 shadow-xs ring-1 ring-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Total Revenue (Paid)
            </span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            ₹{kpis.totalRevenue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Collected from paid GST invoices
          </p>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-xs ring-1 ring-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Pending Invoices
            </span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <FileWarning className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {kpis.pendingInvoicesCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            ₹{kpis.pendingInvoicesAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })} receivable
          </p>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-xs ring-1 ring-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Low-Stock Alerts
            </span>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {kpis.lowStockCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Out of {kpis.totalProducts} active SKUs
          </p>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-xs ring-1 ring-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Total Orders
            </span>
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <ShoppingBag className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {kpis.totalOrders}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Sales orders processed
          </p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Low Stock Alerts */}
        <div className="rounded-xl bg-white shadow-xs ring-1 ring-slate-200">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-500" />
              <h2 className="text-sm font-semibold text-slate-900">
                Low-Stock Alerts
              </h2>
            </div>
            <Link
              href="/inventory"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Manage Inventory <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {lowStockProducts.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">
                All products are above their reorder levels.
              </p>
            ) : (
              lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between px-5 py-3.5"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {p.name}
                    </p>
                    <p className="text-xs text-slate-500 font-mono">
                      {p.sku} &bull; {p.category}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge variant="danger">
                      {p.currentStock} left (min {p.reorderLevel})
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Sales Orders */}
        <div className="rounded-xl bg-white shadow-xs ring-1 ring-slate-200">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Recent Sales Orders
              </h2>
            </div>
            <Link
              href="/orders"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              View All <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recentOrders.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">No sales orders yet.</p>
            ) : (
              recentOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between px-5 py-3.5"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {o.orderNumber}{" "}
                      <span className="font-normal text-slate-500">
                        — {o.customer.name}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {o.invoice
                        ? `Invoice: ${o.invoice.invoiceNumber} (${o.invoice.status})`
                        : "Draft — awaiting confirmation"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-slate-900">
                      ₹{o.totalAmount.toLocaleString("en-IN")}
                    </span>
                    <Badge variant={statusBadgeVariant(o.status)}>
                      {o.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Cross-Department Activity Feed */}
      <div className="rounded-xl bg-white shadow-xs ring-1 ring-slate-200">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
          <Activity className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-semibold text-slate-900">
            Cross-Department Activity Feed
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {recentAuditLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5"
            >
              <div className="flex items-start gap-3">
                <Badge variant={statusBadgeVariant(log.action)}>
                  {log.entityType}
                </Badge>
                <div>
                  <p className="text-sm text-slate-800">{log.details}</p>
                  <p className="text-xs text-slate-500">
                    By <span className="font-medium">{log.user.name}</span> (
                    {log.user.role.name})
                  </p>
                </div>
              </div>
              <span className="text-xs text-slate-400 whitespace-nowrap">
                {new Date(log.createdAt).toLocaleString("en-IN")}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
