"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Send, PackageCheck, XCircle, Trash2 } from "lucide-react";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";

interface Vendor {
  id: string;
  name: string;
}

interface Product {
  id: string;
  sku: string;
  name: string;
  costPrice: number;
  currentStock: number;
}

interface PurchaseOrder {
  id: string;
  poNumber: string;
  status: string;
  totalAmount: number;
  notes: string | null;
  createdAt: string;
  receivedAt: string | null;
  vendor: { id: string; name: string };
  createdBy: { name: string };
  items: {
    id: string;
    quantity: number;
    unitCost: number;
    lineTotal: number;
    product: { id: string; sku: string; name: string };
  }[];
}

export default function PurchasesPage() {
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [createOpen, setCreateOpen] = useState(false);
  const [vendorId, setVendorId] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<
    { productId: string; quantity: number; unitCost: number }[]
  >([]);
  const [formError, setFormError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [poRes, vRes, pRes] = await Promise.all([
      fetch("/api/purchase-orders"),
      fetch("/api/vendors"),
      fetch("/api/products"),
    ]);
    if (poRes.ok) {
      const data = await poRes.json();
      setPurchaseOrders(data.purchaseOrders || []);
    }
    if (vRes.ok) {
      const data = await vRes.json();
      setVendors(data.vendors || []);
    }
    if (pRes.ok) {
      const data = await pRes.json();
      setProducts(data.products || []);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function openCreateModal() {
    setVendorId(vendors[0]?.id || "");
    setNotes("");
    const first = products[0];
    setItems(
      first ? [{ productId: first.id, quantity: 10, unitCost: first.costPrice }] : []
    );
    setFormError("");
    setCreateOpen(true);
  }

  function addLineItem() {
    const next = products.find((p) => !items.some((i) => i.productId === p.id));
    if (!next) return;
    setItems([
      ...items,
      { productId: next.id, quantity: 10, unitCost: next.costPrice },
    ]);
  }

  function updateLineItem(
    idx: number,
    patch: Partial<{ productId: string; quantity: number; unitCost: number }>
  ) {
    setItems(
      items.map((item, i) => {
        if (i !== idx) return item;
        const updated = { ...item, ...patch };
        if (patch.productId) {
          const p = products.find((prod) => prod.id === patch.productId);
          if (p) updated.unitCost = p.costPrice;
        }
        return updated;
      })
    );
  }

  function removeLineItem(idx: number) {
    setItems(items.filter((_, i) => i !== idx));
  }

  const draftTotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unitCost,
    0
  );

  async function handleCreatePO(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    const res = await fetch("/api/purchase-orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vendorId, notes, items }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFormError(data.error || "Failed to create purchase order");
      return;
    }

    setCreateOpen(false);
    await loadAll();
  }

  async function runAction(id: string, action: "order" | "receive" | "cancel") {
    if (
      action === "cancel" &&
      !confirm("Cancel this purchase order?")
    ) {
      return;
    }
    setBusyId(id);
    try {
      const res = await fetch(`/api/purchase-orders/${id}/${action}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || `Failed to ${action} purchase order`);
        return;
      }
      await loadAll();
    } finally {
      setBusyId(null);
    }
  }

  const filtered = purchaseOrders.filter(
    (po) => statusFilter === "ALL" || po.status === statusFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Purchase Orders
          </h1>
          <p className="text-sm text-slate-500">
            Restock inventory from vendors. Receiving goods automatically increments stock & logs Stock-In movements.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          New Purchase Order
        </button>
      </div>

      <div className="flex gap-2 rounded-xl bg-white p-3 ring-1 ring-slate-200">
        {["ALL", "DRAFT", "ORDERED", "RECEIVED", "CANCELLED"].map((st) => (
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
            {st === "ALL" ? "All POs" : st}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl bg-white shadow-xs ring-1 ring-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">PO #</th>
              <th className="px-4 py-3">Vendor</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3 text-right">Total Cost</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((po) => (
              <tr key={po.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                  {po.poNumber}
                </td>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {po.vendor.name}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {po.items.map((it) => (
                    <div key={it.id}>
                      {it.product.name} &times;{" "}
                      <span className="font-semibold">{it.quantity}</span> (@ ₹
                      {it.unitCost})
                    </div>
                  ))}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900">
                  ₹{po.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </td>
                <td className="px-4 py-3 text-center">
                  <Badge variant={statusBadgeVariant(po.status)}>
                    {po.status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  {(po.status === "DRAFT" || po.status === "ORDERED") && (
                    <div className="inline-flex items-center gap-1.5">
                      {po.status === "DRAFT" && (
                        <button
                          type="button"
                          disabled={busyId === po.id}
                          onClick={() => runAction(po.id, "order")}
                          className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Mark Ordered
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === po.id}
                        onClick={() => runAction(po.id, "receive")}
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <PackageCheck className="h-3.5 w-3.5" />
                        Receive Goods
                      </button>
                      <button
                        type="button"
                        disabled={busyId === po.id}
                        onClick={() => runAction(po.id, "cancel")}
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
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No purchase orders found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Purchase Order"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreatePO} className="space-y-4">
          {formError && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Vendor *
            </label>
            <select
              required
              value={vendorId}
              onChange={(e) => setVendorId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700">
                Items to Restock *
              </label>
              <button
                type="button"
                onClick={addLineItem}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                + Add Product
              </button>
            </div>
            {items.map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center rounded-lg border border-slate-200 p-3 bg-slate-50/50"
              >
                <select
                  value={item.productId}
                  onChange={(e) =>
                    updateLineItem(idx, { productId: e.target.value })
                  }
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} — {p.name} (Stock: {p.currentStock})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={(e) =>
                    updateLineItem(idx, { quantity: Number(e.target.value) })
                  }
                  placeholder="Qty"
                  className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                />
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={item.unitCost}
                  onChange={(e) =>
                    updateLineItem(idx, { unitCost: Number(e.target.value) })
                  }
                  placeholder="Unit Cost"
                  className="w-28 rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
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
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Expected delivery date or vendor quote reference"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-between rounded-lg bg-slate-100 p-4 text-sm font-bold text-slate-900">
            <span>Total PO Cost</span>
            <span>₹{draftTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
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
              disabled={!vendorId}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Create Purchase Order
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
