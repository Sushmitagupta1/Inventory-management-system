# Enterprise Inventory Management System — Design Spec

## Overview
A full-stack inventory management system with Django REST API backend and React frontend (shadcn/ui + Tailwind), leveraging Django Admin for internal staff and a custom React dashboard for managers.

## Architecture

```
inventory/
├── backend/
│   ├── config/            # Django settings, urls, wsgi
│   ├── products/          # Product & Category models
│   ├── inventory/         # Warehouse, Stock models
│   ├── suppliers/         # Supplier model
│   ├── purchases/         # PurchaseOrder + line items
│   ├── sales/             # SalesOrder + line items
│   ├── barcode/           # Barcode generation/scanning
│   └── reports/           # PDF/Excel export endpoints
├── frontend/              # Vite + React + shadcn/ui
└── docs/
```

**Backend**: Django 5 + DRF + PostgreSQL
**Frontend**: React 18, TypeScript, Vite, TanStack Table, TanStack Query, Recharts, shadcn/ui, Tailwind CSS
**Auth**: JWT (SimpleJWT) for API, Django session auth for Admin

## Data Model

### products app
- **Category**: id, name, parent (self-referential FK, nullable), created_at, updated_at
- **Product**: id, name, sku (unique), description, unit, price, category (FK), created_at, updated_at

### inventory app
- **Warehouse**: id, name, location, created_at
- **Stock**: id, product (FK), warehouse (FK), quantity (int, default 0), reorder_level (int, default 0), updated_at — unique_together(product, warehouse)

### suppliers app
- **Supplier**: id, name, contact_person, email, phone, address, created_at

### purchases app
- **PurchaseOrder**: id, po_number (unique), supplier (FK), order_date, status (draft/submitted/received/cancelled), total, notes, created_by, created_at
- **PurchaseOrderItem**: id, purchase_order (FK), product (FK), quantity, unit_price

### sales app
- **SalesOrder**: id, so_number (unique), customer_name, customer_email, order_date, status (draft/confirmed/shipped/delivered/cancelled), total, notes, created_by, created_at
- **SalesOrderItem**: id, sales_order (FK), product (FK), quantity, unit_price

### barcode app
- **Barcode**: id, product (FK), code (unique), format (code128/qr), image (base64 text), created_at

## API Endpoints (all under /api/v1/)

### Products
- `GET|POST /products/` — list/create (filterable by category, name, sku)
- `GET|PUT|PATCH|DELETE /products/{id}/`

### Categories
- `GET|POST /categories/`
- `GET|PUT|PATCH|DELETE /categories/{id}/`

### Warehouses
- `GET|POST /warehouses/`
- `GET|PUT|PATCH|DELETE /warehouses/{id}/`

### Stock
- `GET|POST /stock/` — list with filters (warehouse, product, low_stock)
- `PATCH /stock/{id}/adjust/` — adjust quantity with reason note

### Suppliers
- `GET|POST /suppliers/`
- `GET|PUT|PATCH|DELETE /suppliers/{id}/`

### Purchase Orders
- `GET|POST /purchase-orders/`
- `GET|PUT|PATCH /purchase-orders/{id}/`

### Sales Orders
- `GET|POST /sales-orders/`
- `GET|PUT|PATCH /sales-orders/{id}/`

### Barcodes
- `GET|POST /barcodes/`
- `GET /barcodes/{code}/lookup/` — returns product by scanned code

### Reports
- `GET /reports/inventory/?format={pdf|xlsx}&warehouse=&category=`
- `GET /reports/sales/?format={pdf|xlsx}&date_from=&date_to=`

### Stock Alerts
- `GET /stock/alerts/?reorder=true` — products where quantity <= reorder_level

## Auth & Permissions

- **Superuser/Staff**: access Django Admin (all CRUD)
- **JWT Auth**: `api/token/` and `api/token/refresh/`
- **Roles via DRF permissions**:
  - Admin: full access
  - Manager: create/edit POs, SOs, adjust stock
  - Viewer: read-only

## Frontend Pages

- **Dashboard**: KPI cards (total products, low stock count, recent orders), low-stock alert table, quick actions
- **Products**: Searchable data table, modal create/edit forms, inline stock badges
- **Categories**: Tree/list view, inline editing
- **Warehouses**: CRUD table
- **Stock**: Warehouse selector, product stock table, adjust dialog with reason
- **Suppliers**: Searchable data table, modal CRUD
- **Purchase Orders**: Table with status badges, expandable rows for line items, multi-step create form
- **Sales Orders**: Same pattern as purchases
- **Barcodes**: Generate barcode for a product, print view
- **Reports**: Date range picker, format select, download button

## Barcode Flow

1. Generate: POST barcodes/ generates image via python-barcode/qrcode
2. Print: Frontend shows label in print-friendly view
3. Scan: USB scanner types code → GET barcodes/{code}/lookup/ → product detail

## Reporting

- PDF via reportlab, XLSX via openpyxl
- Reports generated server-side, returned as file download
- Inventory report: product, warehouse, quantity, reorder level
- Sales report: date range, order count, revenue, top products

## Low-Stock Alerts

- Server query: `Stock.objects.filter(quantity__lte=models.F('reorder_level'))`
- Exposed at `GET /stock/alerts/?reorder=true`
- Dashboard shows alert card with count + actionable list
