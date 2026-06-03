# ERP Simplification: Source-Based Dispatch

## Goal
Replace the complex factory/warehouse/vendor/purchase/GRN/transfer system with a simple **Source → Dispatch → Outlet** flow. Thol and Kitchen are production sources that hold stock and dispatch directly to outlets.

## What Changes

### Apps to Remove
- `suppliers` — no external vendors
- `purchases` — no purchase orders
- `grn` — no goods receipt notes
- `sales` — no sales order tracking
- `transfer` — no inter-factory transfers

### Apps to Simplify
- `factories` → renamed to **`sources`**. Model: `Source` with `name` (Thol, Kitchen) and `location` (optional text). No factory type, no auto-created warehouses.
- `inventory` — remove `Warehouse` model. `Stock` model links to `Source` instead. Stock fields: `source` (FK), `product` (FK), `quantity` (Decimal).

### Apps Kept As-Is
- `products` (with categories)
- `barcodes`
- `factories.Outlet` — kept, outlets unchanged
- `outlet_orders` — OutletOrder + OutletOrderItem, accept/cancel flow
- `dispatch` — Challan (auto-created on accept), Wastage, stock deduction
- `outlet_profiles` — User → Outlet linking, portal JWT
- `activity_log`
- `reports`

## Database Changes

1. Rename `factories_factory` → `sources_source`
2. New fields: `Source(name, location)` — no factory_type, facilities, etc.
3. Remove `inventory_warehouse` table
4. `inventory_stock`: change `warehouse` FK → `source` FK
5. `dispatch_challan`: change `from_warehouse` FK → `source` FK
6. Cascade updates for all affected models
7. Product `product_type` field stays

## Stock Management

- Admin manually adds stock at each Source
- Stock deducts automatically when Challan is dispatched
- Stock page shows: Source | Product | Quantity
- Stock alerts/reorder levels kept

## Flow

1. Admin adds Products + Sources (Thol, Kitchen)
2. Admin adds Stock at each Source manually
3. Outlet user places OutletOrder
4. Admin accepts → Challan auto-created (linked to Source)
5. Admin dispatches Challan → stock deducted from Source
6. Outlet receives → order marked received, invoice available

## Sidebar (Admin)

Removed: Suppliers, Purchases, GRN, Sales, Transfers, Warehouses
Kept: Products, Sources (renamed from Factories), Stock, Outlets, Outlet Orders, Challans, Barcodes, Reports, Activity Log

## Outlet Portal

No change. Outlet users see the same dashboard with order placement, tracking, and invoices.

## Migration Path

1. Rename `factories` app to `sources` (or create new app, copy data)
2. Delete unused apps
3. Update Stock model to link to Source
4. Update Challan model to link to Source
5. Update frontend sidebar + pages
6. Create new empty database (sqlite) with migrations
7. Run all tests, fix as needed
