"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Plus,
  CheckCircle2,
  XCircle,
  Trash2,
  FileText,
  AlertCircle,
} from "lucide-react";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";

interface Product {
  id: string;
  sku: string;
  name: string;
  unitPrice: number;
  currentStock: number;
}

interface Customer {
  id: string;
  name: string;
  state: string;
}

interface SalesOrder {
  id: string;
  orderNumber: string;
  status: string;
  taxType: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  notes: string | null;
  createdAt: string;
  customer: { id: string; name: string; state: string };
  createdBy: { name: string };
  items: {
    id: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    product: { id: string; sku: string; name: string; currentStock: number };
  }[];
  invoice: { id: string; invoiceNumber: string; status: string } | null;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [createOpen, setCreateOpen] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [taxType, setTaxType] = useState<"CGST_SGST" | "IGST">("CGST_SGST");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<{ productId: string; quantity: number }[]>(
    []
  );
  const [formError, setFormError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [oRes, cRes, pRes] = await Promise.all([
      fetch("/api/orders"),
      fetch("/api/customers"),
      fetch("/api/products"),
    ]);
    if (oRes.ok) {
      const oData = await oRes.json();
      setOrders(oData.orders || []);
    }
    if (cRes.ok) {
      const cData = await cRes.json();
      setCustomers(cData.customers || []);
    }
    if (pRes.ok) {
      const pData = await pRes.json();
      setProducts(pData.products || []);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function openCreateModal() {
    setCustomerId(customers[0]?.id || "");
    setTaxType("CGST_SGST");
    setNotes("");
    const firstInStock = products.find((p) => p.currentStock > 0) || products[0];
    setItems(firstInStock ? [{ productId: firstInStock.id, quantity: 1 }] : []);
    setFormError("");
    setCreateOpen(true);
  }

  function addLineItem() {
    const available = products.find(
      (p) => !items.some((i) => i.productId === p.id)
    );
    if (!available) return;
    setItems([...items, { productId: available.id, quantity: 1 }]);
  }

  function updateLineItem(
    index: number,
    patch: Partial<{ productId: string; quantity: number }>
  ) {
    setItems(items.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
  }

  function removeLineItem(index: number) {
    setItems(items.filter((_, idx) => idx !== index));
  }

  const productMap = new Map(products.map((p) => [p.id, p]));

  const hasStockError = items.some((item) => {
    const p = productMap.get(item.productId);
    return !p || item.quantity <= 0 || item.quantity > p.currentStock;
  });

  const draftSubtotal = items.reduce((sum, item) => {
    const p = productMap.get(item.productId);
    return sum + (p ? p.unitPrice * item.quantity : 0);
  }, 0);
  const draftTax = Math.round(draftSubtotal * 0.18 * 100) / 100;
  const draftTotal = Math.round((draftSubtotal + draftTax) * 100) / 100;

  async function handleCreateOrder(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    if (hasStockError) {
      setFormError("Please fix stock quantity errors before creating the order.");
      return;
    }

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId, taxType, notes, items }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFormError(data.error || "Failed to create order");
      return;
    }

    setCreateOpen(false);
    await loadAll();
  }

  async function handleConfirm(order: SalesOrder) {
    setBusyId(order.id);
    try {
      const res = await fetch(`/api/orders/${order.id}/confirm`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to confirm order");
        return;
      }
      await loadAll();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(order: SalesOrder) {
    if (!confirm(`Cancel draft order ${order.orderNumber}?`)) return;
    setBusyId(order.id);
    try {
      const res = await fetch(`/api/orders/${order.id}/cancel`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to cancel order");
        return;
      }
      await loadAll();
    } finally {
      setBusyId(null);
    }
  }

  const filteredOrders = orders.filter(
    (o) => statusFilter === "ALL" || o.status === statusFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Sales Orders
          </h1>
          <p className="text-sm text-slate-500">
            Create orders with live stock checks and confirm to deduct inventory & generate GST invoices.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          New Sales Order
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex gap-2 rounded-xl bg-white p-3 ring-1 ring-slate-200">
        {["ALL", "DRAFT", "CONFIRMED", "CANCELLED"].map((st) => (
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
            {st === "ALL" ? "All Orders" : st}
          </button>
        ))}
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto rounded-xl bg-white shadow-xs ring-1 ring-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Tax</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredOrders.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                  {o.orderNumber}
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{o.customer.name}</p>
                  <p className="text-xs text-slate-500">{o.customer.state}</p>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {o.items.map((it) => (
                    <div key={it.id}>
                      {it.product.name} &times;{" "}
                      <span className="font-semibold">{it.quantity}</span>
                    </div>
                  ))}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {o.taxType === "CGST_SGST" ? "CGST+SGST (18%)" : "IGST (18%)"}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900">
                  ₹{o.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </td>
                <td className="px-4 py-3 text-center">
                  <Badge variant={statusBadgeVariant(o.status)}>
                    {o.status}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  {o.invoice ? (
                    <Link
                      href={`/invoices/${o.invoice.id}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {o.invoice.invoiceNumber}
                    </Link>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  {o.status === "DRAFT" && (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === o.id}
                        onClick={() => handleConfirm(o)}
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirm
                      </button>
                      <button
                        type="button"
                        disabled={busyId === o.id}
                        onClick={() => handleCancel(o)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {filteredOrders.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                  No sales orders found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create Order Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Sales Order"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreateOrder} className="space-y-4">
          {formError && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Customer *
              </label>
              <select
                required
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.state})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                GST Tax Breakdown *
              </label>
              <select
                value={taxType}
                onChange={(e) =>
                  setTaxType(e.target.value as "CGST_SGST" | "IGST")
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="CGST_SGST">Intra-State (CGST 9% + SGST 9%)</option>
                <option value="IGST">Inter-State (IGST 18%)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700">
                Order Line Items *
              </label>
              <button
                type="button"
                onClick={addLineItem}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                + Add Product
              </button>
            </div>

            {items.map((item, idx) => {
              const prod = productMap.get(item.productId);
              const overStock = prod ? item.quantity > prod.currentStock : false;
              return (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 p-3 space-y-2 bg-slate-50/50"
                >
                  <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                    <select
                      value={item.productId}
                      onChange={(e) =>
                        updateLineItem(idx, { productId: e.target.value })
                      }
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} — {p.name} (Stock: {p.currentStock}, ₹
                          {p.unitPrice})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) =>
                        updateLineItem(idx, {
                          quantity: Number(e.target.value),
                        })
                      }
                      className={`w-24 rounded-lg border px-3 py-2 text-sm ${
                        overStock
                          ? "border-rose-500 bg-rose-50 text-rose-700"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLineItem(idx)}
                        className="p-2 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {overStock && prod && (
                    <p className="flex items-center gap-1 text-xs font-medium text-rose-600">
                      <AlertCircle className="h-3.5 w-3.5" />
                      Exceeds available stock ({prod.currentStock} units available)
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Delivery instructions or PO reference"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="rounded-lg bg-slate-100 p-4 text-sm space-y-1">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>₹{draftSubtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>
                GST (18% {taxType === "CGST_SGST" ? "CGST+SGST" : "IGST"})
              </span>
              <span>₹{draftTax.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1.5">
              <span>Grand Total</span>
              <span>₹{draftTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={hasStockError || !customerId}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Create Draft Order
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
