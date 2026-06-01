# Phase 3: Outlet Orders Design

## Overview

Outlets (restaurants/retail shops) place orders to factories for dispatch. This phase adds the OutletOrder model and workflow that integrates with the existing Challan dispatch system built in Phase 2.

## Architecture

New Django app: `outlet_orders` (backend) + new page `OutletOrders.tsx` (frontend).

The OutletOrder auto-creates a Challan when accepted, reusing the dispatch/delivery workflow already built.

## Models

### OutletOrder

| Field | Type | Notes |
|-------|------|-------|
| order_number | CharField, unique | Auto-generated: `OO-YYYYMM-NNNN` |
| factory | FK → Factory | Factory fulfilling the order |
| outlet | FK → Outlet | Outlet placing the order |
| status | CharField, choices | pending → accepted → delivered → cancelled |
| notes | TextField | blank |
| created_by | FK → User | nullable |
| created_at | DateTimeField | auto_now_add |
| updated_at | DateTimeField | auto_now |

### OutletOrderItem

| Field | Type | Notes |
|-------|------|-------|
| outlet_order | FK → OutletOrder | cascade, related_name="items" |
| product | FK → Product | |
| quantity | IntegerField | |
| unit_price | DecimalField | max_digits=12, decimal_places=2 |

### Challan Extension

Add to existing `Challan` model:
- `outlet_order = ForeignKey(OutletOrder, null=True, blank=True, related_name="challans")`
- Add `"cancelled"` to `STATUS_CHOICES` (`("cancelled", "Cancelled")`)

## Workflow

1. **Create** — Outlet staff creates order: selects outlet + factory, adds items (product, qty, price). Status: `pending`
2. **Accept** — Factory staff clicks "Accept". System: sets status → `accepted` and auto-creates a linked Challan with same items (Challan status: `pending`). Accept is idempotent — if a Challan already exists for this order, it is returned without creating a duplicate
3. **Cancel** — Record is kept (not deleted), but cancelled everywhere:
   - OutletOrder status → `cancelled`
   - If a linked Challan exists and is not yet dispatched, cancel it too (Challan.status → `cancelled`)
   - Prevents the factory from wasting product/time on a cancelled order
   - Cannot cancel if Challan is already dispatched (must complete delivery first)
4. **Dispatch/Receive** — Uses existing Challan `mark_dispatched` and `receive` actions
5. **Completion** — When the linked Challan is delivered (via `receive` action), the OutletOrder status auto-updates to `delivered`

Status transitions: `pending → accepted → delivered` and `pending → cancelled`

## API Endpoints

All under `/api/v1/outlet-orders/`:
- `GET /` — List with pagination, search, filter by status/factory
- `POST /` — Create with nested items
- `GET /:id/` — Detail
- `PUT /:id/` — Update
- `DELETE /:id/` — Delete (only pending orders)
- `POST /:id/accept/` — Accept order, auto-create Challan
- `POST /:id/cancel/` — Cancel order

## Frontend

New page: `/outlet-orders` (OutletOrders.tsx)
- Table columns: Order #, Outlet, Factory, Date, Status, Items, Actions
- Create modal: select outlet + factory, add items (product dropdown, qty, price inputs)
- Accept button → auto-creates Challan, shows link to view it
- Cancel button for pending orders
- Status badges in bakery theme colors
- Sidebar link: "Outlet Orders" (icon: ClipboardList)

## Data Flow

```
OutletOrder (pending)
    ├── Accept → OutletOrder (accepted) → Challan auto-created
    │       ↓ Challan.mark_dispatched
    │   Challan (dispatched) → stock deducted
    │       ↓ Challan.receive
    │   Challan (delivered) → OutletOrder auto-updates to (delivered)
    │
    └── Cancel → OutletOrder (cancelled)
            ↓ (if Challan exists and not dispatched)
        Challan (cancelled) — stops factory from preparing
```

## Key Constraints

- Only `pending` orders can be accepted or cancelled
- Accept action is idempotent — checks if a linked Challan already exists before creating one
- OutletOrder deletion only allowed in `pending` status
- Cancel cascades to Challan if not yet dispatched (cancels both OutletOrder and Challan)
- Cannot cancel if Challan is already dispatched/delivered
- All prices in the outlet order are record-only (no accounting impact in this phase)

## Files to Create/Modify

### New Files
- `backend/outlet_orders/__init__.py`
- `backend/outlet_orders/models.py` — OutletOrder, OutletOrderItem
- `backend/outlet_orders/serializers.py`
- `backend/outlet_orders/views.py` — OutletOrderViewSet with accept/cancel actions
- `backend/outlet_orders/urls.py`
- `backend/outlet_orders/admin.py`
- `backend/outlet_orders/tests.py`
- `frontend/src/pages/OutletOrders.tsx`

### Modified Files
- `backend/config/settings.py` — add `outlet_orders` to INSTALLED_APPS
- `backend/config/urls.py` — add route
- `backend/dispatch/models.py` — add `outlet_order` FK to Challan
- `backend/dispatch/serializers.py` — update ChallanSerializer
- `backend/dispatch/views.py` — update ChallanViewSet if needed
- `frontend/src/App.tsx` — add route
- `frontend/src/components/layout/Sidebar.tsx` — add link
- `frontend/src/types/index.ts` — add OutletOrder/OutletOrderItem types

## Testing

- Test OutletOrder CRUD API
- Test accept action creates Challan with matching items
- Test cancel does not cascade to Challan
- Test status transition restrictions
- Verify 31 + N existing tests continue to pass
