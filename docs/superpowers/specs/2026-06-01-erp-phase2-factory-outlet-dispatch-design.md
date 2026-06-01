# Phase 2: Factory, Outlet, Transfer, Dispatch, Challan & Wastage

> Multi-Factory Bakery ERP — extending the Enterprise Inventory Management System

**Date:** 2026-06-01
**Status:** Design

---

## 1. Overview

Phase 2 adds bakery-specific operational models on top of the existing purchase-to-inventory pipeline from Phase 1. Factories (Thol, Vastrapur) receive raw materials and fulfill outlet orders via dispatch with challan tracking and wastage recording.

**Core flow:**
```
PO/GRN (vendor raw materials)
  → Transfer to Factory
    → Production (manual: raw → finished)
      → Outlet orders from Factory
        → Dispatch with Challan
          → Outlet Receipt
            → Wastage tracking
```

---

## 2. Architecture

### Approach
**Extend existing apps + 2 new apps** (Approach 1):
- `products` — add `product_type` field
- `inventory` — Factories link to warehouses for inventory tracking
- `transfer` — **new app** for factory inward movement
- `dispatch` — **new app** for outlet fulfillment, challan, wastage

### App Dependency Graph
```
products → inventory → transfer → dispatch
                                       ├─ outlets
                                       └─ wastage
```

---

## 3. Data Models

### 3.1 Factory

```python
class Factory(models.Model):
    code = models.CharField(max_length=20, unique=True)      # THOL, VASTRAPUR
    name = models.CharField(max_length=200)                   # Thol Factory
    address = models.TextField(blank=True)
    manager_name = models.CharField(max_length=200, blank=True)
    contact = models.CharField(max_length=50, blank=True)
    capacity = models.IntegerField(default=0)                 # units/day
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "factories"
```

A `Warehouse` is created for each Factory on setup so existing `Stock` / `StockBatch` models work unchanged. Warehouse name = `"{Factory.name} - Main"`.

### 3.2 Outlet

```python
class Outlet(models.Model):
    code = models.CharField(max_length=20, unique=True)       # CGR, SGM, etc.
    name = models.CharField(max_length=200)                   # CG Road Restaurant
    outlet_type = models.CharField(max_length=20, choices=[("restaurant", "Restaurant"), ("retail_shop", "Retail Shop")])
    address = models.TextField(blank=True)
    contact = models.CharField(max_length=50, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
```

### 3.3 Product — Enhanced

Add to existing `Product` model:

```python
    product_type = models.CharField(
        max_length=20,
        choices=[("raw_material", "Raw Material"), ("finished_good", "Finished Good"), ("packaging", "Packaging")],
        default="finished_good",
    )
```

### 3.4 Transfer

```python
class Transfer(models.Model):
    transfer_number = models.CharField(max_length=100, unique=True)  # TRF-YYYYMM-0001
    source_warehouse = models.ForeignKey(Warehouse, on_delete=models.CASCADE, related_name="transfers_out")
    destination_factory = models.ForeignKey(Factory, on_delete=models.CASCADE, related_name="transfers_in")
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

class TransferItem(models.Model):
    transfer = models.ForeignKey(Transfer, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.IntegerField()
    batch_number = models.CharField(max_length=100, blank=True)
```

**Behavior:** On creation, reduces source warehouse stock and increases factory-linked warehouse stock. Logs StockMovement records.

### 3.5 Challan (Dispatch)

```python
class Challan(models.Model):
    challan_number = models.CharField(max_length=100, unique=True)  # CHL-YYYYMM-0001
    factory = models.ForeignKey(Factory, on_delete=models.CASCADE, related_name="challans")
    outlet = models.ForeignKey(Outlet, on_delete=models.CASCADE, related_name="challans")
    order_date = models.DateField()
    order_time = models.TimeField(auto_now_add=True)
    status = models.CharField(
        max_length=20,
        choices=[
            ("pending", "Pending"), ("accepted", "Accepted"),
            ("dispatched", "Dispatched"), ("delivered", "Delivered"),
            ("disputed", "Disputed"),
        ],
        default="pending",
    )
    vehicle_number = models.CharField(max_length=50, blank=True)
    driver_name = models.CharField(max_length=200, blank=True)
    dispatch_date = models.DateField(null=True, blank=True)
    dispatch_time = models.TimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

class ChallanItem(models.Model):
    challan = models.ForeignKey(Challan, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    ordered_quantity = models.IntegerField()
    dispatched_quantity = models.IntegerField(default=0)
    received_quantity = models.IntegerField(null=True, blank=True)
    damaged_quantity = models.IntegerField(default=0)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
```

**Behavior:**
- `pending`: Outlet order placed, awaiting factory acceptance
- `accepted`: Factory accepts, can dispatch
- `dispatched`: Vehicle loaded, dispatched_quantity set
- `delivered`: Outlet confirms receipt, sets received/damaged quantities
- `disputed`: Quantities don't match, triggers investigation

### 3.6 Wastage

```python
class Wastage(models.Model):
    wastage_number = models.CharField(max_length=100, unique=True)  # WST-YYYYMM-0001
    factory = models.ForeignKey(Factory, on_delete=models.CASCADE, related_name="wastage_records")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.IntegerField()
    reason = models.CharField(
        max_length=20,
        choices=[
            ("production_waste", "Production Waste"),
            ("damage", "Damage"),
            ("expired", "Expired"),
            ("lost", "Lost"),
            ("returned", "Returned"),
        ],
    )
    date = models.DateField(auto_now_add=True)
    notes = models.TextField(blank=True)
    approved_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
```

---

## 4. API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| CRUD | `/api/v1/factories/` | Factory management |
| CRUD | `/api/v1/outlets/` | Outlet management |
| CRUD | `/api/v1/transfers/` | Inventory transfer to factory |
| GET | `/api/v1/transfers/{id}/` | Transfer detail with items |
| CRUD | `/api/v1/challans/` | Challan (outlet order + dispatch) |
| POST | `/api/v1/challans/{id}/accept/` | Factory accepts challan |
| POST | `/api/v1/challans/{id}/dispatch/` | Mark as dispatched (vehicle info) |
| POST | `/api/v1/challans/{id}/receive/` | Outlet confirms receipt |
| CRUD | `/api/v1/wastage/` | Wastage records |
| GET | `/api/v1/reports/wastage/` | Wastage report |

---

## 5. Frontend Pages

| Route | Page | Description |
|-------|------|-------------|
| `/factories` | Factories.tsx | CRUD factory table |
| `/outlets` | Outlets.tsx | CRUD outlet table |
| `/transfers` | Transfers.tsx | Create/view transfers to factory |
| `/challans` | Challans.tsx | Outlet order + dispatch management |
| `/wastage` | Wastage.tsx | Wastage entry and approval |

Each page follows the existing card/table/modal pattern with search, pagination, status badges.

---

## 6. User Roles (Deferred to Phase 5)

Simple permission scheme for now:
- **Super Admin** (existing staff/superuser): Full access to everything
- **Factory Manager**: Can view/create transfers, manage challans for their factory, add wastage
- **Viewer**: Read-only access

Detailed RBAC with 8 roles will be implemented in Phase 5.

---

## 7. Super Admin — Cross-Factory View

Factories and outlets are just models with CRUD. A Super Admin sees all records across all factories. This works naturally — no factory filter restricts the admin's queryset. Factory-specific filtering is applied only for non-admin users.

---

## 8. Inventory Impact

- Each Factory maps to a `Warehouse` (created on factory creation)
- Transfers move stock between warehouses (source → factory warehouse)
- Dispatches reduce factory warehouse stock
- Challan confirmation creates StockMovement records
- Wastage creates StockMovement records and reduces factory stock

---

## 9. Numbering Convention

| Document | Format | Example |
|----------|--------|---------|
| Transfer | `TRF-YYYYMM-XXXX` | TRF-202606-0001 |
| Challan | `CHL-YYYYMM-XXXX` | CHL-202606-0001 |
| Wastage | `WST-YYYYMM-XXXX` | WST-202606-0001 |

---

## 10. Implementation Plan

See `docs/superpowers/plans/2026-06-01-erp-phase2-implementation.md` (to be created after design approval).

**Estimated tasks:**
1. Add `product_type` to Product model + migration
2. Create Factory model + admin + API
3. Create Outlet model + admin + API
4. Create Transfer app (models, API, StockMovement integration)
5. Create Dispatch/Challan app (models, API, workflow actions)
6. Create Wastage model + API
7. Update frontend types
8. Create frontend pages: Factories, Outlets
9. Create frontend pages: Transfers
10. Create frontend pages: Challans (with accept/dispatch/receive workflow)
11. Create frontend pages: Wastage
12. Full test suite + build verify + commit + push
