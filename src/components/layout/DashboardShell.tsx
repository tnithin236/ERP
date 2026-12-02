"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Users,
  ShoppingCart,
  FileText,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Building2,
  Truck,
  ClipboardList,
  UserCog,
  BarChart3,
  Settings,
} from "lucide-react";
import type { RoleName, SessionUser } from "@/lib/auth";
import { Badge } from "@/components/ui/Badge";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: RoleName[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: ["ADMIN", "INVENTORY_MANAGER", "SALES_FINANCE"],
  },
  {
    href: "/inventory",
    label: "Inventory & Stock",
    icon: Package,
    roles: ["ADMIN", "INVENTORY_MANAGER"],
  },
  {
    href: "/vendors",
    label: "Vendors",
    icon: Truck,
    roles: ["ADMIN", "INVENTORY_MANAGER"],
  },
  {
    href: "/purchases",
    label: "Purchase Orders",
    icon: ClipboardList,
    roles: ["ADMIN", "INVENTORY_MANAGER"],
  },
  {
    href: "/customers",
    label: "Customers",
    icon: Users,
    roles: ["ADMIN", "SALES_FINANCE"],
  },
  {
    href: "/orders",
    label: "Sales Orders",
    icon: ShoppingCart,
    roles: ["ADMIN", "SALES_FINANCE"],
  },
  {
    href: "/invoices",
    label: "GST Invoices",
    icon: FileText,
    roles: ["ADMIN", "SALES_FINANCE"],
  },
  {
    href: "/reports",
    label: "Reports",
    icon: BarChart3,
    roles: ["ADMIN", "INVENTORY_MANAGER", "SALES_FINANCE"],
  },
  {
    href: "/users",
    label: "Users & Roles",
    icon: UserCog,
    roles: ["ADMIN"],
  },
  {
    href: "/audit",
    label: "Audit Trail",
    icon: ShieldCheck,
    roles: ["ADMIN"],
  },
  {
    href: "/settings",
    label: "Company Settings",
    icon: Settings,
    roles: ["ADMIN"],
  },
];

const ROLE_LABELS: Record<RoleName, string> = {
  ADMIN: "Admin",
  INVENTORY_MANAGER: "Inventory Manager",
  SALES_FINANCE: "Sales & Finance",
};

export function DashboardShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden no-print"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-white">
                NexaERP
              </span>
              <p className="text-[11px] text-slate-400 leading-none">
                Operations Suite
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="mb-3 rounded-lg bg-slate-800/70 p-3">
            <p className="text-xs font-medium text-white truncate">
              {user.name}
            </p>
            <p className="text-[11px] text-slate-400 truncate mb-2">
              {user.email}
            </p>
            <Badge variant="purple">{ROLE_LABELS[user.role]}</Badge>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 no-print">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden lg:block text-sm text-slate-500">
            Enterprise Resource Planning &bull; Phase 1
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-slate-700 hidden sm:inline">
              {user.name}
            </span>
            <Badge variant="info">{ROLE_LABELS[user.role]}</Badge>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
