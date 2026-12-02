"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Plus,
  Search,
  ArrowUpDown,
  Pencil,
  Trash2,
  Package,
  History,
  Download,
} from "lucide-react";
import { downloadCsv } from "@/lib/csv";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";

interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  description: string | null;
  unitPrice: number;
  costPrice: number;
  currentStock: number;
  reorderLevel: number;
}

interface StockMovement {
  id: string;
  type: string;
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string;
  createdAt: string;
  product: { sku: string; name: string };
  user: { name: string };
}

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [tab, setTab] = useState<"products" | "movements">("products");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Create / Edit Product Modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState({
    sku: "",
    name: "",
    category: "Electronics",
    description: "",
    unitPrice: "",
    costPrice: "",
    currentStock: "0",
    reorderLevel: "5",
  });
  const [formError, setFormError] = useState("");

  // Stock Adjustment Modal
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);
  const [adjustForm, setAdjustForm] = useState({
    type: "STOCK_IN" as "STOCK_IN" | "STOCK_OUT" | "ADJUSTMENT",
    quantity: "10",
    reason: "",
  });
  const [adjustError, setAdjustError] = useState("");

  const loadData = useCallback(async () => {
    const [prodRes, movRes] = await Promise.all([
      fetch("/api/products"),
      fetch("/api/stock-movements"),
    ]);
    if (prodRes.ok) {
      const pData = await prodRes.json();
      setProducts(pData.products || []);
    }
    if (movRes.ok) {
      const mData = await movRes.json();
      setMovements(mData.movements || []);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const categories = ["ALL", ...Array.from(new Set(products.map((p) => p.category)))];

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      categoryFilter === "ALL" || p.category === categoryFilter;
    const matchesLowStock =
      !lowStockOnly || p.currentStock <= p.reorderLevel;
    return matchesSearch && matchesCategory && matchesLowStock;
  });

  function openCreateModal() {
    setEditingProduct(null);
    setForm({
      sku: "",
      name: "",
      category: "Electronics",
      description: "",
      unitPrice: "",
      costPrice: "",
      currentStock: "0",
      reorderLevel: "5",
    });
    setFormError("");
    setProductModalOpen(true);
  }

  function openEditModal(p: Product) {
    setEditingProduct(p);
    setForm({
      sku: p.sku,
      name: p.name,
      category: p.category,
      description: p.description || "",
      unitPrice: String(p.unitPrice),
      costPrice: String(p.costPrice),
      currentStock: String(p.currentStock),
      reorderLevel: String(p.reorderLevel),
    });
    setFormError("");
    setProductModalOpen(true);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    const url = editingProduct
      ? `/api/products/${editingProduct.id}`
      : "/api/products";
    const method = editingProduct ? "PATCH" : "POST";

    const payload = editingProduct
      ? {
          name: form.name,
          category: form.category,
          description: form.description || null,
          unitPrice: Number(form.unitPrice),
          costPrice: Number(form.costPrice),
          reorderLevel: Number(form.reorderLevel),
        }
      : {
          sku: form.sku,
          name: form.name,
          category: form.category,
          description: form.description,
          unitPrice: Number(form.unitPrice),
          costPrice: Number(form.costPrice),
          currentStock: Number(form.currentStock),
          reorderLevel: Number(form.reorderLevel),
        };

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setFormError(data.error || "Failed to save product");
      return;
    }

    setProductModalOpen(false);
    await loadData();
  }

  async function handleDeleteProduct(p: Product) {
    if (!confirm(`Delete product ${p.sku} (${p.name})?`)) return;
    const res = await fetch(`/api/products/${p.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error || "Failed to delete product");
      return;
    }
    await loadData();
  }

  async function handleAdjustStock(e: React.FormEvent) {
    e.preventDefault();
    if (!adjustProduct) return;
    setAdjustError("");

    const res = await fetch(`/api/products/${adjustProduct.id}/adjust`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: adjustForm.type,
        quantity: Number(adjustForm.quantity),
        reason: adjustForm.reason,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAdjustError(data.error || "Failed to adjust stock");
      return;
    }

    setAdjustProduct(null);
    await loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Inventory & Warehouse
          </h1>
          <p className="text-sm text-slate-500">
            Manage SKUs, monitor low-stock thresholds, and track warehouse stock movements.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                "inventory-products.csv",
                [
                  "SKU",
                  "Name",
                  "Category",
                  "UnitPrice",
                  "CostPrice",
                  "CurrentStock",
                  "ReorderLevel",
                ],
                filteredProducts.map((p) => [
                  p.sku,
                  p.name,
                  p.category,
                  p.unitPrice,
                  p.costPrice,
                  p.currentStock,
                  p.reorderLevel,
                ])
              )
            }
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab("products")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
            tab === "products"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <Package className="h-4 w-4" />
          Products ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("movements")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
            tab === "movements"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <History className="h-4 w-4" />
          Stock Adjustment Log ({movements.length})
        </button>
      </div>

      {tab === "products" ? (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between rounded-xl bg-white p-4 ring-1 ring-slate-200">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by SKU or product name..."
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === "ALL" ? "All Categories" : c}
                  </option>
                ))}
              </select>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lowStockOnly}
                  onChange={(e) => setLowStockOnly(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                Low-stock only
              </label>
            </div>
          </div>

          {/* Products Table */}
          <div className="overflow-x-auto rounded-xl bg-white shadow-xs ring-1 ring-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Unit Price</th>
                  <th className="px-4 py-3 text-right">Cost Price</th>
                  <th className="px-4 py-3 text-center">Stock</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => {
                  const isLow = p.currentStock <= p.reorderLevel;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-slate-700">
                        {p.sku}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{p.name}</p>
                        {p.description && (
                          <p className="text-xs text-slate-500 truncate max-w-xs">
                            {p.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.category}</td>
                      <td className="px-4 py-3 text-right font-medium text-slate-900">
                        ₹{p.unitPrice.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-500">
                        ₹{p.costPrice.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-slate-900">
                        {p.currentStock}{" "}
                        <span className="text-xs font-normal text-slate-400">
                          / min {p.reorderLevel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {isLow ? (
                          <Badge variant="danger">Low Stock</Badge>
                        ) : (
                          <Badge variant="success">In Stock</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustProduct(p);
                              setAdjustForm({
                                type: "STOCK_IN",
                                quantity: "10",
                                reason: "",
                              });
                              setAdjustError("");
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            title="Adjust Stock"
                          >
                            <ArrowUpDown className="h-3.5 w-3.5" />
                            Adjust
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            title="Edit Product"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete Product"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredProducts.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-8 text-center text-slate-500"
                    >
                      No products match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white shadow-xs ring-1 ring-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Delta</th>
                <th className="px-4 py-3 text-center">Stock Change</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Recorded By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movements.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(m.createdAt).toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs text-slate-500 mr-1.5">
                      {m.product.sku}
                    </span>
                    <span className="font-medium text-slate-900">
                      {m.product.name}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusBadgeVariant(m.type)}>{m.type}</Badge>
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-semibold ${
                      m.quantity > 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                  </td>
                  <td className="px-4 py-3 text-center text-xs text-slate-600 font-mono">
                    {m.previousStock} &rarr; {m.newStock}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{m.reason}</td>
                  <td className="px-4 py-3 text-slate-600">{m.user.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Product Modal */}
      <Modal
        open={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        title={editingProduct ? `Edit ${editingProduct.sku}` : "Add New Product"}
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          {formError && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                SKU *
              </label>
              <input
                type="text"
                required
                disabled={!!editingProduct}
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="SKU-ELC-010"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Category *
              </label>
              <input
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Description
            </label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Unit Price (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Cost Price (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.costPrice}
                onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {!editingProduct && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Initial Stock *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.currentStock}
                  onChange={(e) =>
                    setForm({ ...form, currentStock: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Reorder Level *
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.reorderLevel}
                onChange={(e) =>
                  setForm({ ...form, reorderLevel: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProductModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {editingProduct ? "Save Changes" : "Create Product"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Stock Adjustment Modal */}
      <Modal
        open={!!adjustProduct}
        onClose={() => setAdjustProduct(null)}
        title={`Adjust Stock: ${adjustProduct?.name || ""}`}
      >
        <form onSubmit={handleAdjustStock} className="space-y-4">
          {adjustError && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {adjustError}
            </div>
          )}
          <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            Current Stock:{" "}
            <span className="font-bold">{adjustProduct?.currentStock}</span>{" "}
            units
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Movement Type
            </label>
            <select
              value={adjustForm.type}
              onChange={(e) =>
                setAdjustForm({
                  ...adjustForm,
                  type: e.target.value as "STOCK_IN" | "STOCK_OUT" | "ADJUSTMENT",
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="STOCK_IN">Stock In (Restock / Purchase)</option>
              <option value="STOCK_OUT">Stock Out (Damaged / Shrinkage)</option>
              <option value="ADJUSTMENT">Manual Adjustment (+/-)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Quantity
            </label>
            <input
              type="number"
              required
              value={adjustForm.quantity}
              onChange={(e) =>
                setAdjustForm({ ...adjustForm, quantity: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Reason *
            </label>
            <input
              type="text"
              required
              value={adjustForm.reason}
              onChange={(e) =>
                setAdjustForm({ ...adjustForm, reason: e.target.value })
              }
              placeholder="e.g. Vendor restock PO #412 or physical audit"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAdjustProduct(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Apply Adjustment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
