"use client";

import React, { useEffect, useState, useCallback } from "react";
import { ShieldCheck, Download } from "lucide-react";
import { downloadCsv } from "@/lib/csv";
import { Badge, statusBadgeVariant } from "@/components/ui/Badge";

interface AuditLogEntry {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  details: string;
  createdAt: string;
  user: {
    name: string;
    email: string;
    role: { name: string };
  };
}

export default function AuditTrailPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [entityFilter, setEntityFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");

  const loadLogs = useCallback(async () => {
    const params = new URLSearchParams();
    if (entityFilter) params.set("entityType", entityFilter);
    if (actionFilter) params.set("action", actionFilter);

    const res = await fetch(`/api/audit-logs?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setLogs(data.logs || []);
    }
  }, [entityFilter, actionFilter]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Audit Trail
            </h1>
            <p className="text-sm text-slate-500">
              Immutable compliance log of all critical ERP mutations (Admin only).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadCsv(
              "audit-trail.csv",
              ["Timestamp", "Actor", "Role", "Entity", "Action", "Details"],
              logs.map((l) => [
                new Date(l.createdAt).toISOString(),
                l.user.name,
                l.user.role.name,
                l.entityType,
                l.action,
                l.details,
              ])
            )
          }
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <div className="flex flex-wrap gap-3 rounded-xl bg-white p-4 ring-1 ring-slate-200">
        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Entities</option>
          <option value="PRODUCT">PRODUCT</option>
          <option value="STOCK_MOVEMENT">STOCK_MOVEMENT</option>
          <option value="CUSTOMER">CUSTOMER</option>
          <option value="VENDOR">VENDOR</option>
          <option value="SALES_ORDER">SALES_ORDER</option>
          <option value="PURCHASE_ORDER">PURCHASE_ORDER</option>
          <option value="INVOICE">INVOICE</option>
          <option value="USER">USER</option>
        </select>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Actions</option>
          <option value="CREATE">CREATE</option>
          <option value="UPDATE">UPDATE</option>
          <option value="DELETE">DELETE</option>
          <option value="CONFIRM">CONFIRM</option>
          <option value="STATUS_CHANGE">STATUS_CHANGE</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white shadow-xs ring-1 ring-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString("en-IN")}
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{log.user.name}</p>
                  <p className="text-xs text-slate-500">{log.user.role.name}</p>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-700">
                  {log.entityType}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={statusBadgeVariant(log.action)}>
                    {log.action}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-slate-700">{log.details}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No audit records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
