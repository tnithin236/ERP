"use client";

import React, { useEffect, useState } from "react";
import { BarChart3, Package, ReceiptIndianRupee } from "lucide-react";

interface ReportsData {
  inventoryValuation: {
    totalUnits: number;
    costValue: number;
    retailValue: number;
    lowStockCount: number;
  };
  gstSummary: {
    taxableSubtotal: number;
    cgstTotal: number;
    sgstTotal: number;
    igstTotal: number;
    grandTotal: number;
    paidTotal: number;
    unpaidTotal: number;
  };
  topProducts: {
    sku: string;
    name: string;
    category: string;
    unitsSold: number;
    revenue: number;
  }[];
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/reports")
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
        <div className="h-48 animate-pulse rounded-xl bg-white ring-1 ring-slate-200" />
      </div>
    );
  }

  const { inventoryValuation, gstSummary, topProducts } = data;
  const potentialMargin =
    inventoryValuation.retailValue - inventoryValuation.costValue;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
          <BarChart3 className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Financial & Inventory Reports
          </h1>
          <p className="text-sm text-slate-500">
            Live inventory valuation, GST tax summary, and top-performing SKUs.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Inventory Valuation */}
        <div className="rounded-xl bg-white p-6 shadow-xs ring-1 ring-slate-200 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Package className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Inventory Valuation
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Total Units on Hand</p>
              <p className="text-xl font-bold text-slate-900">
                {inventoryValuation.totalUnits.toLocaleString("en-IN")}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Low-Stock SKUs</p>
              <p className="text-xl font-bold text-rose-600">
                {inventoryValuation.lowStockCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Stock Cost Value</p>
              <p className="text-lg font-semibold text-slate-900">
                ₹{inventoryValuation.costValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Stock Retail Value</p>
              <p className="text-lg font-semibold text-emerald-700">
                ₹{inventoryValuation.retailValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3 flex justify-between text-sm">
            <span className="text-slate-600">Potential Gross Margin</span>
            <span className="font-bold text-slate-900">
              ₹{potentialMargin.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* GST Tax Summary */}
        <div className="rounded-xl bg-white p-6 shadow-xs ring-1 ring-slate-200 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <ReceiptIndianRupee className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              GST & Revenue Summary (Excl. Cancelled)
            </h2>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Taxable Sales Subtotal</span>
              <span className="font-medium text-slate-900">
                ₹{gstSummary.taxableSubtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">CGST Collected</span>
              <span className="font-medium text-slate-900">
                ₹{gstSummary.cgstTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">SGST Collected</span>
              <span className="font-medium text-slate-900">
                ₹{gstSummary.sgstTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">IGST Collected</span>
              <span className="font-medium text-slate-900">
                ₹{gstSummary.igstTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
              <span>Total Invoiced</span>
              <span>
                ₹{gstSummary.grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs pt-1">
            <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-800">
              Paid: <span className="font-bold">₹{gstSummary.paidTotal.toLocaleString("en-IN")}</span>
            </div>
            <div className="rounded-lg bg-amber-50 p-2.5 text-amber-800">
              Receivable: <span className="font-bold">₹{gstSummary.unpaidTotal.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Selling Products */}
      <div className="overflow-x-auto rounded-xl bg-white shadow-xs ring-1 ring-slate-200">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Top Selling Products (Confirmed Orders)
          </h2>
        </div>
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3 text-right">Units Sold</th>
              <th className="px-4 py-3 text-right">Net Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {topProducts.map((p) => (
              <tr key={p.sku} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-mono text-xs text-slate-600">
                  {p.sku}
                </td>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {p.name}
                </td>
                <td className="px-4 py-3 text-slate-600">{p.category}</td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900">
                  {p.unitsSold}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                  ₹{p.revenue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </td>
              </tr>
            ))}
            {topProducts.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No confirmed sales data yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
