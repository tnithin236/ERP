"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";

interface InvoiceDetail {
  id: string;
  invoiceNumber: string;
  status: string;
  taxType: string;
  subtotal: number;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalAmount: number;
  issuedAt: string;
  dueDate: string | null;
  paidAt: string | null;
  salesOrder: {
    orderNumber: string;
    notes: string | null;
    customer: {
      name: string;
      email: string;
      phone: string | null;
      gstin: string | null;
      address: string | null;
      state: string;
    };
    items: {
      id: string;
      quantity: number;
      unitPrice: number;
      lineTotal: number;
      product: { sku: string; name: string };
    }[];
  };
}

interface CompanySettings {
  companyName: string;
  gstin: string;
  address: string;
  state: string;
  email: string;
  phone: string;
}

export default function PrintableInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [company, setCompany] = useState<CompanySettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`/api/invoices/${id}`).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/settings").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([invData, setData]) => {
        setInvoice(invData?.invoice || null);
        setCompany(setData?.settings || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="p-8 text-sm text-slate-500">Loading invoice...</div>;
  }

  if (!invoice) {
    return (
      <div className="p-8 text-sm text-rose-600">
        Invoice not found.{" "}
        <Link href="/invoices" className="underline">
          Back to Invoices
        </Link>
      </div>
    );
  }

  const { customer, items, orderNumber } = invoice.salesOrder;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between no-print">
        <Link
          href="/invoices"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Invoices
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Printer className="h-4 w-4" />
          Print GST Invoice
        </button>
      </div>

      {/* Printable Invoice Sheet */}
      <div className="mx-auto max-w-3xl rounded-2xl bg-white p-8 shadow-xs ring-1 ring-slate-200 print:shadow-none print:ring-0">
        <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">TAX INVOICE</h1>
            <p className="text-sm font-semibold text-indigo-600 mt-1">
              {company?.companyName || "NexaERP Operations Pvt Ltd"}
            </p>
            <p className="text-xs text-slate-500">
              GSTIN: {company?.gstin || "29AAACN1234A1Z5"} &bull;{" "}
              {company?.address || "Bengaluru"},{" "}
              {company?.state || "Karnataka"}
            </p>
            {company && (
              <p className="text-xs text-slate-400">
                {company.email} &bull; {company.phone}
              </p>
            )}
          </div>
          <div className="sm:text-right space-y-1">
            <p className="font-mono text-lg font-bold text-slate-900">
              {invoice.invoiceNumber}
            </p>
            <p className="text-xs text-slate-500">Order Ref: {orderNumber}</p>
            <p className="text-xs text-slate-500">
              Issued: {new Date(invoice.issuedAt).toLocaleDateString("en-IN")}
            </p>
            <div>
              <Badge variant={statusBadgeVariant(invoice.status)}>
                {invoice.status}
              </Badge>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-slate-200 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Billed To
            </p>
            <p className="font-semibold text-slate-900">{customer.name}</p>
            {customer.address && (
              <p className="text-slate-600">{customer.address}</p>
            )}
            <p className="text-slate-600">State: {customer.state}</p>
            <p className="text-slate-600 font-mono text-xs mt-1">
              GSTIN: {customer.gstin || "Unregistered"}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Payment Terms
            </p>
            <p className="text-slate-700">
              Due Date:{" "}
              {invoice.dueDate
                ? new Date(invoice.dueDate).toLocaleDateString("en-IN")
                : "On Receipt"}
            </p>
            {invoice.paidAt && (
              <p className="text-emerald-600 font-medium">
                Paid On: {new Date(invoice.paidAt).toLocaleDateString("en-IN")}
              </p>
            )}
          </div>
        </div>

        <table className="w-full text-sm my-6">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-2">SKU</th>
              <th className="py-2">Description</th>
              <th className="py-2 text-right">Qty</th>
              <th className="py-2 text-right">Rate</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="py-3 font-mono text-xs text-slate-500">
                  {item.product.sku}
                </td>
                <td className="py-3 font-medium text-slate-900">
                  {item.product.name}
                </td>
                <td className="py-3 text-right text-slate-700">
                  {item.quantity}
                </td>
                <td className="py-3 text-right text-slate-700">
                  ₹{item.unitPrice.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </td>
                <td className="py-3 text-right font-medium text-slate-900">
                  ₹{item.lineTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end border-t border-slate-200 pt-6">
          <div className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Taxable Subtotal</span>
              <span>
                ₹{invoice.subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>
            {invoice.taxType === "CGST_SGST" ? (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>CGST ({invoice.cgstRate}%)</span>
                  <span>
                    ₹{invoice.cgstAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>SGST ({invoice.sgstRate}%)</span>
                  <span>
                    ₹{invoice.sgstAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-slate-600">
                <span>IGST ({invoice.igstRate}%)</span>
                <span>
                  ₹{invoice.igstAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
              <span>Grand Total</span>
              <span>
                ₹{invoice.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
