"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Printer, Download } from "lucide-react";
import { downloadCsv } from "@/lib/csv";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";

interface Invoice {
  id: string;
  invoiceNumber: string;
  status: "DRAFT" | "UNPAID" | "PAID" | "CANCELLED";
  taxType: string;
  subtotal: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalAmount: number;
  issuedAt: string;
  dueDate: string | null;
  salesOrder: {
    orderNumber: string;
    customer: { name: string; gstin: string | null };
  };
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const loadInvoices = useCallback(async () => {
    const res = await fetch("/api/invoices");
    if (res.ok) {
      const data = await res.json();
      setInvoices(data.invoices || []);
    }
  }, []);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  async function handleStatusChange(id: string, status: string) {
    const res = await fetch(`/api/invoices/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error || "Failed to update status");
      return;
    }
    await loadInvoices();
  }

  const filtered = invoices.filter(
    (inv) => statusFilter === "ALL" || inv.status === statusFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            GST Invoices
          </h1>
          <p className="text-sm text-slate-500">
            Manage invoice payment statuses and print GST-compliant tax invoices.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadCsv(
              "gst-invoices-report.csv",
              [
                "InvoiceNumber",
                "OrderNumber",
                "Customer",
                "GSTIN",
                "TaxType",
                "Subtotal",
                "CGST",
                "SGST",
                "IGST",
                "TotalAmount",
                "Status",
                "IssuedAt",
              ],
              filtered.map((inv) => [
                inv.invoiceNumber,
                inv.salesOrder.orderNumber,
                inv.salesOrder.customer.name,
                inv.salesOrder.customer.gstin || "Unregistered",
                inv.taxType,
                inv.subtotal,
                inv.cgstAmount,
                inv.sgstAmount,
                inv.igstAmount,
                inv.totalAmount,
                inv.status,
                new Date(inv.issuedAt).toISOString(),
              ])
            )
          }
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" />
          Export GST CSV
        </button>
      </div>

      <div className="flex gap-2 rounded-xl bg-white p-3 ring-1 ring-slate-200">
        {["ALL", "DRAFT", "UNPAID", "PAID", "CANCELLED"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === st
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {st === "ALL" ? "All Invoices" : st}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl bg-white shadow-xs ring-1 ring-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Invoice #</th>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Tax Breakdown</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-right">Manage / Print</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((inv) => (
              <tr key={inv.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                  {inv.invoiceNumber}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600">
                  {inv.salesOrder.orderNumber}
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">
                    {inv.salesOrder.customer.name}
                  </p>
                  <p className="text-xs text-slate-500 font-mono">
                    {inv.salesOrder.customer.gstin || "Unregistered"}
                  </p>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {inv.taxType === "CGST_SGST"
                    ? `CGST ₹${inv.cgstAmount.toFixed(2)} + SGST ₹${inv.sgstAmount.toFixed(2)}`
                    : `IGST ₹${inv.igstAmount.toFixed(2)}`}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900">
                  ₹{inv.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </td>
                <td className="px-4 py-3 text-center">
                  <Badge variant={statusBadgeVariant(inv.status)}>
                    {inv.status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <select
                      value={inv.status}
                      onChange={(e) =>
                        handleStatusChange(inv.id, e.target.value)
                      }
                      className="rounded-md border border-slate-300 px-2 py-1 text-xs bg-white"
                    >
                      <option value="DRAFT">DRAFT</option>
                      <option value="UNPAID">UNPAID</option>
                      <option value="PAID">PAID</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                    <Link
                      href={`/invoices/${inv.id}`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No invoices found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
