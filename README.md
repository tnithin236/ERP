# NexaERP — Modular Mini-ERP

A production-ready Mini-ERP built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma ORM**, and **SQLite** (switchable to PostgreSQL).

## Core Modules

- **Authentication & RBAC**: HTTP-only JWT (`HS256`) sessions with `bcryptjs` password hashing and 3 roles (`ADMIN`, `INVENTORY_MANAGER`, `SALES_FINANCE`).
- **Operations Dashboard**: Real-time KPIs (Paid Revenue, Pending Invoices, Low-Stock Alerts, Total Orders) and cross-department activity feed.
- **Inventory & Warehouse**: Product CRUD, automatic low-stock alerts (`currentStock <= reorderLevel`), atomic stock adjustments, and Stock Movement logs + CSV export.
- **Vendors & Purchase Orders**: Supplier directory CRUD, PO lifecycle (`DRAFT` → `ORDERED` → `RECEIVED`), and automatic `STOCK_IN` inventory restocking on goods receipt.
- **Customers, Sales Orders & GST Invoicing**: Customer directory CRUD, live stock validation on order creation, atomic order confirmation (stock deduction + `STOCK_OUT` movement + numbered GST invoice generation with `CGST 9% + SGST 9%` or `IGST 18%`), printable invoice view, and GST CSV export.
- **Users & Roles (Admin)**: Create/edit users, assign roles, reset passwords, and activate/deactivate accounts.
- **Financial & Inventory Reports**: Live inventory valuation, GST tax summary, and top-selling SKUs.
- **Audit Trail**: Immutable compliance log of critical ERP actions + CSV export.
- **Healthcheck**: `GET /api/health` verifies database connectivity.

## Getting Started

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

### Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@erp.local` | `Admin@123` |
| Inventory Manager | `inventory@erp.local` | `Inventory@123` |
| Sales & Finance | `sales@erp.local` | `Sales@123` |

## Switching to PostgreSQL

1. In `prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"`.
2. Update `DATABASE_URL` in `.env` to your PostgreSQL connection string.
3. Run:
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

## Docker & Compose (PostgreSQL)

1. Ensure `provider = "postgresql"` is set in `prisma/schema.prisma`.
2. Build and start PostgreSQL + Next.js:
   ```bash
   docker compose up -d --build
   ```
3. Push schema & seed the database (first run):
   ```bash
   npx prisma db push
   npm run db:seed
   ```

