# Outlet Portal Design Spec

**Date:** 2026-06-02
**Status:** Draft
**Phase:** 4 (Outlet Portal)

## Overview

Outlet Portal gives each outlet user a login to place orders, track status, and download invoices. Outlets see a dedicated dashboard replacing the main admin dashboard — no sidebar clutter, just their info, orders, and invoices.

---

## 1. Architecture

### New Files

- `backend/outlet_profiles/__init__.py`
- `backend/outlet_profiles/models.py` — OutletProfile
- `backend/outlet_profiles/admin.py` — link users to outlets
- `backend/outlet_profiles/serializers.py` — profile serializer
- `backend/outlet_profiles/views.py` — portal ViewSet
- `backend/outlet_profiles/urls.py`
- `backend/outlet_profiles/tests.py`
- `backend/outlet_profiles/templates/portal/invoice.html` — invoice template
- `frontend/src/pages/OutletDashboard.tsx`

### New Backend Files

- `backend/config/views.py` — custom JWT token view with outlet claims

### Modified Files

- `backend/config/settings.py` — add `outlet_profiles` app
- `backend/config/urls.py` — add portal routes, update token endpoint to custom view
- `frontend/src/App.tsx` — role-based routing
- `frontend/src/components/layout/AppShell.tsx` — outlet/role-aware layout

---

## 2. Backend

### 2.1 OutletProfile Model

```python
class OutletProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name="outlet_profile"
    )
    outlet = models.ForeignKey(
        "factories.Outlet", on_delete=models.CASCADE,
        related_name="profiles"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} → {self.outlet.name}"
```

- Created via Django Admin when admin links an existing User to an Outlet
- No auto-create signal — admin explicitly links accounts

### 2.2 JWT Token Customization

Modify `backend/config/views.py` (or the token view) to add custom claims:

```python
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        profile = getattr(user, "outlet_profile", None)
        token["is_outlet"] = profile is not None
        token["outlet_id"] = profile.outlet_id if profile else None
        token["outlet_name"] = profile.outlet.name if profile else None
        return token
```

### 2.3 Portal API Endpoints

All under `/api/v1/portal/`. Every endpoint checks `request.user.outlet_profile` exists (outlet users only).

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/portal/profile/` | Get outlet info (name, address, phone from linked Outlet) |
| GET | `/api/v1/portal/factories/` | List factories for order form selector |
| GET | `/api/v1/portal/products/` | List products for order form selector |
| POST | `/api/v1/portal/orders/` | Create new order |
| GET | `/api/v1/portal/orders/` | List own orders (filtered by outlet) |
| GET | `/api/v1/portal/orders/{id}/` | Single order detail |
| POST | `/api/v1/portal/orders/{id}/cancel/` | Cancel own pending order |
| GET | `/api/v1/portal/orders/{id}/invoice/` | Return HTML invoice page |

**PortalViewSet** (or separate views):

- `POST /orders/` creates an OutletOrder with `outlet` set from profile, `created_by` set from user, auto-generates order_number as usual
- `GET /orders/` filters by `outlet=profile.outlet`, shows only the outlet's own orders
- `cancel` action: only if status is `pending`
- `invoice` action: returns rendered HTML template, available for `delivered` orders

### 2.4 Invoice Template

`backend/outlet_profiles/templates/portal/invoice.html`:

A clean HTML template with:
- Invoice header: `INV-{order_number}`, issue date
- Outlet info: name, address, phone
- Item table: #, Product, Qty, Unit Price, Total
- Grand total row
- Status badge ("Delivered" or "Paid")
- Print-friendly CSS (`@media print` rules)
- A JavaScript `window.print()` call auto-triggered on load, with a "Save PDF" button

The unit_price and quantities are already stored on OutletOrderItem. Subtotal per item = `quantity × unit_price`. Grand total = sum of all item subtotals.

Total is calculated in the view and passed to the template (no need to store on model).

### 2.5 Permissions

- `PortalViewSet` uses a custom permission class that checks `request.user.outlet_profile` exists
- Non-outlet users get 403 on all portal endpoints
- Outlet users can only see/modify their own outlet's orders
- Admin users continue to use the existing `/api/v1/outlet-orders/` endpoints for full CRUD

### 2.6 Admin Integration

`backend/outlet_profiles/admin.py`:

- Simple admin for linking Users to Outlets
- Dropdowns for user (filter to non-superusers) and outlet

---

## 3. Frontend

### 3.1 Role-Based Routing

In `App.tsx`, the root route `/` checks:
- If `is_outlet` from JWT token → render `<OutletDashboard />`
- Otherwise → render the existing `<Dashboard />`

The outlet user is never shown the admin sidebar or admin pages. All other routes (`/products`, `/purchases`, etc.) remain accessible only to admin users. If an outlet user navigates to an admin route, they get redirected to `/`.

**Token storage**: On login, store the decoded JWT claims in localStorage (or decode on each use). The `is_outlet` flag is checked before any route decision.

### 3.2 AppShell Adaptation

Current AppShell has a sidebar. For outlet users, the sidebar is hidden (or replaced with a minimal top bar showing outlet name + logout). The outlet dashboard takes the full width.

Implementation: `AppShell` checks `isOutlet` state — if true, renders a `<div>` wrapper without `<Sidebar />`.

### 3.3 OutletDashboard Page

A single scrollable page with three sections:

**Section 1 — Outlet Info Card:**
- Outlet name (large heading)
- Address and contact number below
- Styled as a subtle info banner, not a form

**Section 2 — New Order Form:**
- Factory selector (dropdown of factories)
- Product selector + quantity row (add/remove items)
- Notes textarea
- Submit button — calls `POST /api/v1/portal/orders/`
- On success, resets form and refreshes order list

**Section 3 — My Orders Table:**
- Columns: Order #, Date, Items, Status, Actions
- Status badges (yellow=pending, blue=accepted, green=delivered, red=cancelled)
- Actions: Cancel button (pending only), View Invoice button (delivered only)
- Pagination

### 3.4 Invoice Modal

When clicking "View Invoice":
- Opens a full-screen overlay/modal
- Loads the HTML from `GET /api/v1/portal/orders/{id}/invoice/` into an iframe or via fetch as HTML
- Shows a "Download PDF" button that calls `window.print()` within the invoice content
- Close button to dismiss

---

## 4. Data Flow

### Placing an Order

1. Outlet fills form (factory, items) → clicks Submit
2. Frontend → `POST /api/v1/portal/orders/` with items array
3. Backend → creates OutletOrder with `outlet=profile.outlet`, `created_by=user`, status `pending`, auto-generated `order_number`
4. Returns created order → frontend refreshes order list

### Tracking an Order

1. Outlet opens dashboard → `GET /api/v1/portal/orders/` fetches all orders for the outlet
2. Each order shows status (pending/accepted/delivered/cancelled)
3. Admin accepts order via admin panel → Challan auto-created → outlet sees status change on refresh
4. Factory dispatches → outlet sees "delivered" when Challan is received

### Getting an Invoice

1. Outlet clicks "View Invoice" on a delivered order
2. Frontend fetches `GET /api/v1/portal/orders/{id}/invoice/`
3. Backend renders HTML invoice with line items + totals
4. Frontend displays in modal — "Download PDF" triggers print dialog

---

## 5. Security

- Portal endpoints require `is_authenticated` + `outlet_profile` exists
- Order queries always filtered by `outlet=request.user.outlet_profile.outlet`
- Invoice access same filter — outlets see only their invoices
- Cancel only allowed on `pending` orders
- Admin endpoints (`/api/v1/outlet-orders/`) remain unchanged and inaccessible to outlet users
- JWT token carries role info — frontend uses it for routing decisions, backend uses profile lookup for data access

---

## 6. Testing

- `outlet_profiles/tests.py`:
  - Test portal profile endpoint returns outlet info
  - Test portal order creation
  - Test portal order list filtered by outlet
  - Test outlet cannot see another outlet's orders
  - Test cancel own pending order
  - Test cannot cancel accepted order from portal
  - Test invoice endpoint returns 200 for delivered order
  - Test non-outlet user gets 403 on portal endpoints
  - Test admin endpoints unaffected by outlet_profiles
