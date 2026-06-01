# Phase 1: ERP Inventory Module — Vendor, PO, GRN, Inventory Enhancement

## Scope

Vertical slice of the ERP Inventory system covering the procurement-to-inventory flow:

```
Vendor → Purchase Order (Approval Workflow) → Goods Receipt Note → Inventory (Batch-Enabled)
```

## Modules

### 1. Vendor Management (`suppliers` app — enhanced)

Extend the existing `Supplier` model:

```python
class Supplier(models.Model):
    name = models.CharField(max_length=200)
    contact_person = models.CharField(max_length=200, blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=50, blank=True)
    address = models.TextField(blank=True)
    gst_number = models.CharField(max_length=50, blank=True)     # NEW
    rating = models.IntegerField(default=0)                      # NEW (1-5)
    is_active = models.BooleanField(default=True)                # NEW
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)             # NEW
```

**API:** `/api/v1/suppliers/` — standard CRUD + search by name/gst.
**Frontend:** Enhanced Vendor form with GST, rating, active toggle. Purchase history tab showing linked POs.

### 2. Purchase Order Enhancement (`purchases` app)

**Extended statuses:**

```python
STATUS_CHOICES = [
    ("draft", "Draft"),
    ("pending_approval", "Pending Approval"),   # NEW
    ("approved", "Approved"),                   # NEW
    ("ordered", "Ordered"),                     # NEW
    ("partially_received", "Partially Received"),# NEW
    ("completed", "Completed"),                 # was "received"
    ("cancelled", "Cancelled"),
]
```

**New model fields:**

```python
class PurchaseOrder(models.Model):
    # ... existing fields ...
    expected_delivery_date = models.DateField(null=True, blank=True)  # NEW
    tax_percent = models.DecimalField(max_digits=5, decimal_places=2, default=0)  # NEW
    tax_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)  # NEW
    subtotal = models.DecimalField(max_digits=14, decimal_places=2, default=0)    # NEW
    approved_by = models.ForeignKey(User, ...)  # NEW
    approved_at = models.DateTimeField(null=True, blank=True)  # NEW
```

**Workflow:**
1. Draft → Submit → Pending Approval
2. Pending Approval → Approve → Approved (only users with permission)
3. Approved → Order → Ordered
4. Ordered → (GRN created) → Partially Received / Completed
5. Any state → Cancel → Cancelled

**Rule:** Only `approved` POs can be received via GRN.
**Rule:** `draft` POs can be edited. Once `pending_approval`, locked for edit.

**API:** `/api/v1/purchase-orders/` — CRUD + custom actions:
- `POST /api/v1/purchase-orders/:id/submit/` → draft → pending_approval
- `POST /api/v1/purchase-orders/:id/approve/` → pending_approval → approved
- `POST /api/v1/purchase-orders/:id/order/` → approved → ordered
- `GET /api/v1/purchase-orders/:id/pdf/` → download PO PDF

### 3. Goods Receipt Note (`grn` app — new)

```python
class GRN(models.Model):
    grn_number = models.CharField(max_length=100, unique=True)
    purchase_order = models.ForeignKey(PurchaseOrder, on_delete=models.CASCADE, related_name="grns")
    warehouse = models.ForeignKey(Warehouse, on_delete=models.CASCADE)
    received_date = models.DateField(auto_now_add=True)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

class GRNItem(models.Model):
    grn = models.ForeignKey(GRN, on_delete=models.CASCADE, related_name="items")
    po_item = models.ForeignKey(PurchaseOrderItem, on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity_received = models.IntegerField()
    quantity_accepted = models.IntegerField()
    quantity_rejected = models.IntegerField(default=0)
    batch_number = models.CharField(max_length=100, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2)
```

**API:** `/api/v1/grns/` — CRUD (read-only for non-staff). Create only from approved POs.
**Rule:** Creating a GRN updates inventory (creates StockBatch, updates Stock quantity).
**Rule:** Creating a GRN updates PO status (partially_received or completed).

### 4. Inventory Enhancement (`inventory` app)

**New model — StockBatch:**

```python
class StockBatch(models.Model):
    STATUS_CHOICES = [
        ("available", "Available"),
        ("reserved", "Reserved"),
        ("damaged", "Damaged"),
        ("expired", "Expired"),
    ]
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="stock_batches")
    warehouse = models.ForeignKey(Warehouse, on_delete=models.CASCADE)
    batch_number = models.CharField(max_length=100, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    quantity = models.IntegerField(default=0)
    cost_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="available")
    received_date = models.DateField(auto_now_add=True)
```

**New model — StockMovement (audit trail):**

```python
class StockMovement(models.Model):
    MOVEMENT_TYPES = [
        ("grn_receive", "GRN Receive"),
        ("adjustment", "Adjustment"),
        ("transfer", "Transfer"),
        ("sale", "Sale"),
        ("wastage", "Wastage"),
        ("return", "Return"),
    ]
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    warehouse = models.ForeignKey(Warehouse, on_delete=models.CASCADE)
    batch = models.ForeignKey(StockBatch, on_delete=models.SET_NULL, null=True, blank=True)
    movement_type = models.CharField(max_length=20, choices=MOVEMENT_TYPES)
    quantity_change = models.IntegerField()  # positive = in, negative = out
    reference_type = models.CharField(max_length=50, blank=True)  # e.g. "GRN", "PO"
    reference_id = models.IntegerField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
```

**Product model enhancement:**
```python
# Add to existing Product model
    min_stock_level = models.IntegerField(default=0)  # NEW
    cost_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)  # NEW
    hsn_code = models.CharField(max_length=20, blank=True)  # NEW
```

**API:** `/api/v1/stock/movements/` — list stock movements. `/api/v1/stock/batches/` — list batches.

### 5. Activity Log (`activity_log` app — new)

```python
class ActivityLog(models.Model):
    ACTION_TYPES = [
        ("create", "Create"),
        ("update", "Update"),
        ("delete", "Delete"),
        ("submit", "Submit"),
        ("approve", "Approve"),
        ("receive", "Receive"),
        ("cancel", "Cancel"),
    ]
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    action_type = models.CharField(max_length=20)
    model_name = models.CharField(max_length=100)
    object_id = models.IntegerField(null=True)
    object_repr = models.CharField(max_length=200, blank=True)
    details = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
```

## Data Flow

```
Vendor → PO (draft) → Submit → PO (pending_approval)
    → Approve → PO (approved) → Order → PO (ordered)
    → Create GRN → StockBatch created + Stock updated
    → PO status: partially_received or completed
```

## Database Migrations

- `suppliers`: Add fields, update existing test assertions
- `purchases`: New statuses + fields. Requires migration to update existing POs.
- `inventory`: New models StockBatch, StockMovement. New fields on Product.
- New `grn` app: Initial migration.
- New `activity_log` app: Initial migration.

## Key Rules

1. Only `approved` POs can be received (GRN created)
2. `draft` POs are editable; `pending_approval`+ are locked
3. GRN quantity cannot exceed PO item remaining quantity
4. GRN creation atomically: creates StockBatch, updates Stock qty, updates PO status
5. All stock changes create a StockMovement record
6. All state transitions create an ActivityLog entry

## Testing Strategy

- Unit tests for PO workflow transitions (invalid → valid state changes)
- GRN creation validates PO is approved
- GRN creation correctly updates inventory quantities
- StockBatch and StockMovement created on GRN
- API endpoints return correct status codes
- Permission checks on approve action
