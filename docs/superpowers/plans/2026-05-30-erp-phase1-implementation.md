# ERP Phase 1 — Vendor, PO, GRN, Inventory Enhancement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the procurement-to-inventory vertical slice: enhanced vendors, PO with approval workflow, GRN receiving with batch tracking, inventory enhancements, and activity logging.

**Architecture:** Extend existing Django apps (`suppliers`, `purchases`, `inventory`, `products`) rather than creating new ones. Add two new apps (`grn`, `activity_log`). Each model change includes migration + API + test.

**Tech Stack:** Django 5, DRF, ReportLab (PO PDF), python-barcode, existing frontend stack

---

### Task 1: Extend Product model (min_stock_level, cost_price, hsn_code)

**Files:**
- Modify: `backend/products/models.py`
- Modify: `backend/products/serializers.py`
- Create: `backend/products/migrations/0002_product_min_stock_level_cost_price_hsn_code.py`

- [ ] **Step 1: Add fields to Product model**

Edit `backend/products/models.py` — add after `price` field:
```python
    min_stock_level = models.IntegerField(default=0)
    cost_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    hsn_code = models.CharField(max_length=20, blank=True)
```

- [ ] **Step 2: Add new fields to serializer**

Edit `backend/products/serializers.py` — add to `ProductSerializer.Meta.fields`:
```python
            "min_stock_level", "cost_price", "hsn_code",
```

- [ ] **Step 3: Create migration and update tests**

Run: `cd backend; .\venv\Scripts\python manage.py makemigrations products`
Run: `.\venv\Scripts\python manage.py migrate products`

Update `backend/products/tests.py` — update `test_product_creation` to include new default fields (no change needed — defaults will work).

- [ ] **Step 4: Commit**

```bash
git add backend/products/
git commit -m "feat: add min_stock_level, cost_price, hsn_code to Product"
```

---

### Task 2: Enhance Supplier model (Vendor upgrade)

**Files:**
- Modify: `backend/suppliers/models.py`
- Modify: `backend/suppliers/serializers.py`
- Modify: `backend/suppliers/admin.py`
- Modify: `backend/suppliers/tests.py`
- Create: `backend/suppliers/migrations/0002_supplier_fields.py`

- [ ] **Step 1: Add fields to Supplier model**

Edit `backend/suppliers/models.py` — add to `Supplier`:
```python
    gst_number = models.CharField(max_length=50, blank=True)
    rating = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)
```

- [ ] **Step 2: Update serializer**

Edit `backend/suppliers/serializers.py` — add to `SupplierSerializer.Meta.fields`:
```python
        "gst_number", "rating", "is_active", "updated_at",
```

- [ ] **Step 3: Update admin**

Edit `backend/suppliers/admin.py` — add to `SupplierAdmin.list_display`:
```python
    list_display = ["name", "contact_person", "email", "phone", "gst_number", "rating", "is_active"]
    list_filter = ["is_active", "rating"]
```

- [ ] **Step 4: Create migration**

Run: `cd backend; .\venv\Scripts\python manage.py makemigrations suppliers`
Run: `.\venv\Scripts\python manage.py migrate suppliers`

- [ ] **Step 5: Update tests**

Edit `backend/suppliers/tests.py` — update `test_create_supplier` data to include new fields:
```python
        data = {"name": "Acme Corp", "email": "acme@example.com", "gst_number": "27AAACO1234A1Z5"}
```

- [ ] **Step 6: Run tests**

Run: `cd backend; .\venv\Scripts\python manage.py test suppliers -v 2`
Expected: OK

- [ ] **Step 7: Commit**

```bash
git add backend/suppliers/
git commit -m "feat: enhance Supplier with GST, rating, active status"
```

---

### Task 3: Extend PurchaseOrder model (approval workflow)

**Files:**
- Modify: `backend/purchases/models.py`
- Modify: `backend/purchases/serializers.py`
- Modify: `backend/purchases/admin.py`
- Modify: `backend/purchases/views.py`
- Modify: `backend/purchases/urls.py`
- Create: `backend/purchases/migrations/0002_po_status_fields.py`

- [ ] **Step 1: Update PurchaseOrder model**

Edit `backend/purchases/models.py` — replace `STATUS_CHOICES`:
```python
    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("pending_approval", "Pending Approval"),
        ("approved", "Approved"),
        ("ordered", "Ordered"),
        ("partially_received", "Partially Received"),
        ("completed", "Completed"),
        ("cancelled", "Cancelled"),
    ]
```

Add new fields after `notes`:
```python
    expected_delivery_date = models.DateField(null=True, blank=True)
    tax_percent = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    tax_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    subtotal = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="approved_purchase_orders"
    )
    approved_at = models.DateTimeField(null=True, blank=True)
```

- [ ] **Step 2: Update serializer**

Edit `backend/purchases/serializers.py` — add to `PurchaseOrderSerializer.Meta.fields`:
```python
            "expected_delivery_date", "tax_percent", "tax_amount", "subtotal",
            "approved_by", "approved_at",
```
Add to `read_only_fields`:
```python
            "po_number", "total", "subtotal", "tax_amount", "created_by", "created_at",
```

- [ ] **Step 3: Update admin**

Edit `backend/purchases/admin.py` — update `PurchaseOrderAdmin.list_display`:
```python
    list_display = ["po_number", "supplier", "order_date", "status", "total", "expected_delivery_date"]
    list_filter = ["status"]
```

- [ ] **Step 4: Create migration**

Run: `cd backend; .\venv\Scripts\python manage.py makemigrations purchases`
Run: `.\venv\Scripts\python manage.py migrate purchases`

- [ ] **Step 5: Commit model changes**

```bash
git add backend/purchases/models.py backend/purchases/serializers.py backend/purchases/admin.py
git commit -m "feat: extend PurchaseOrder with approval workflow statuses and fields"
```

- [ ] **Step 6: Update PurchaseOrderViewSet with workflow actions**

Edit `backend/purchases/views.py` — replace the entire file:
```python
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.utils import timezone
from .models import PurchaseOrder, PurchaseOrderItem
from .serializers import PurchaseOrderSerializer, PurchaseOrderItemSerializer
from inventory.models import Stock

VALID_TRANSITIONS = {
    "draft": ["pending_approval", "cancelled"],
    "pending_approval": ["approved", "cancelled"],
    "approved": ["ordered", "cancelled"],
    "ordered": ["cancelled"],
    "partially_received": ["completed", "cancelled"],
    "completed": [],
    "cancelled": [],
}


class PurchaseOrderViewSet(viewsets.ModelViewSet):
    queryset = PurchaseOrder.objects.prefetch_related("items__product", "supplier").all()
    serializer_class = PurchaseOrderSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["po_number", "supplier__name"]
    filterset_fields = ["status"]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def _transition(self, request, pk, target_status):
        po = self.get_object()
        allowed = VALID_TRANSITIONS.get(po.status, [])
        if target_status not in allowed:
            return Response(
                {"error": f"Cannot transition from {po.status} to {target_status}"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if target_status == "approved":
            po.approved_by = request.user
            po.approved_at = timezone.now()
        po.status = target_status
        po.save()
        return Response(PurchaseOrderSerializer(po).data)

    @action(detail=True, methods=["post"])
    def submit(self, request, pk=None):
        return self._transition(request, pk, "pending_approval")

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        return self._transition(request, pk, "approved")

    @action(detail=True, methods=["post"])
    def order(self, request, pk=None):
        return self._transition(request, pk, "ordered")

    @action(detail=True, methods=["post"])
    def receive(self, request, pk=None):
        po = self.get_object()
        if po.status not in ("ordered", "partially_received"):
            return Response(
                {"error": "Only ordered POs can be received"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        warehouse_id = request.data.get("warehouse_id")
        if not warehouse_id:
            return Response(
                {"error": "warehouse_id is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        from grn.models import GRN, GRNItem
        with transaction.atomic():
            grn = GRN.objects.create(
                purchase_order=po,
                warehouse_id=warehouse_id,
                created_by=request.user,
                notes=request.data.get("notes", ""),
            )
            for item in po.items.all():
                GRNItem.objects.create(
                    grn=grn,
                    po_item=item,
                    product=item.product,
                    quantity_received=item.quantity,
                    quantity_accepted=item.quantity,
                    unit_cost=item.unit_price,
                )
            po.status = "completed"
            po.save()
        return Response(PurchaseOrderSerializer(po).data)

    @action(detail=True, methods=["get"])
    def pdf(self, request, pk=None):
        po = self.get_object()
        from django.http import HttpResponse
        from reportlab.lib.pagesizes import letter
        from reportlab.pdfgen import canvas
        from reportlab.lib.units import inch
        response = HttpResponse(content_type="application/pdf")
        response["Content-Disposition"] = f'attachment; filename="PO-{po.po_number}.pdf"'
        p = canvas.Canvas(response, pagesize=letter)
        p.setFont("Helvetica-Bold", 18)
        p.drawString(1 * inch, 10.5 * inch, f"Purchase Order: {po.po_number}")
        p.setFont("Helvetica", 11)
        y = 9.5 * inch
        p.drawString(1 * inch, y, f"Supplier: {po.supplier.name}")
        y -= 0.3 * inch
        p.drawString(1 * inch, y, f"Date: {po.order_date}")
        y -= 0.3 * inch
        p.drawString(1 * inch, y, f"Status: {po.get_status_display()}")
        y -= 0.5 * inch
        p.setFont("Helvetica-Bold", 11)
        p.drawString(1 * inch, y, "Items")
        y -= 0.3 * inch
        p.setFont("Helvetica", 10)
        for item in po.items.all():
            line = f"{item.product.name} x {item.quantity} @ ${item.unit_price}"
            p.drawString(1.2 * inch, y, line)
            y -= 0.25 * inch
        y -= 0.3 * inch
        p.setFont("Helvetica-Bold", 11)
        p.drawString(1 * inch, y, f"Total: ${float(po.total):.2f}")
        p.showPage()
        p.save()
        return response


class PurchaseOrderItemViewSet(viewsets.ModelViewSet):
    queryset = PurchaseOrderItem.objects.select_related("product").all()
    serializer_class = PurchaseOrderItemSerializer
    permission_classes = [IsAuthenticated]
```

- [ ] **Step 7: Update URLs for new actions**

Edit `backend/purchases/urls.py` — no change needed (router auto-detects new actions).

- [ ] **Step 8: Update tests**

Edit `backend/purchases/tests.py`:
```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from suppliers.models import Supplier
from inventory.models import Warehouse, Stock
from .models import PurchaseOrder, PurchaseOrderItem


class PurchaseAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.supplier = Supplier.objects.create(name="Acme")
        self.product = Product.objects.create(name="Widget", sku="W-001", price=10.00)
        self.warehouse = Warehouse.objects.create(name="Main")

    def test_create_po(self):
        data = {"supplier": self.supplier.id, "status": "draft"}
        response = self.client.post("/api/v1/purchase-orders/", data)
        self.assertEqual(response.status_code, 201)
        self.assertIn("po_number", response.data)

    def test_po_workflow(self):
        po = PurchaseOrder.objects.create(supplier=self.supplier, status="draft")
        PurchaseOrderItem.objects.create(purchase_order=po, product=self.product, quantity=10, unit_price=5.00)
        # Submit
        r = self.client.post(f"/api/v1/purchase-orders/{po.id}/submit/")
        self.assertEqual(r.status_code, 200)
        po.refresh_from_db()
        self.assertEqual(po.status, "pending_approval")
        # Approve
        r = self.client.post(f"/api/v1/purchase-orders/{po.id}/approve/")
        self.assertEqual(r.status_code, 200)
        po.refresh_from_db()
        self.assertEqual(po.status, "approved")
        # Order
        r = self.client.post(f"/api/v1/purchase-orders/{po.id}/order/")
        self.assertEqual(r.status_code, 200)
        po.refresh_from_db()
        self.assertEqual(po.status, "ordered")

    def test_cannot_receive_unapproved_po(self):
        po = PurchaseOrder.objects.create(supplier=self.supplier, status="draft")
        r = self.client.post(f"/api/v1/purchase-orders/{po.id}/receive/", {"warehouse_id": self.warehouse.id})
        self.assertEqual(r.status_code, 400)

    def test_po_pdf(self):
        po = PurchaseOrder.objects.create(supplier=self.supplier, status="draft")
        PurchaseOrderItem.objects.create(purchase_order=po, product=self.product, quantity=5, unit_price=10)
        r = self.client.get(f"/api/v1/purchase-orders/{po.id}/pdf/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r["Content-Type"], "application/pdf")
```

- [ ] **Step 9: Run tests**

Run: `cd backend; .\venv\Scripts\python manage.py test purchases -v 2`
Expected: OK

- [ ] **Step 10: Commit**

```bash
git add backend/purchases/
git commit -m "feat: add PO approval workflow with submit/approve/order actions and PDF"
```

---

### Task 4: Create ActivityLog app

**Files:**
- Create: `backend/activity_log/__init__.py`
- Create: `backend/activity_log/models.py`
- Create: `backend/activity_log/admin.py`
- Create: `backend/activity_log/middleware.py`
- Modify: `backend/config/settings.py`

- [ ] **Step 1: Create app directory**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\activity_log" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\activity_log\__init__.py" -Force
```

- [ ] **Step 2: Write ActivityLog model**

Edit `backend/activity_log/models.py`:
```python
from django.db import models
from django.conf import settings


class ActivityLog(models.Model):
    ACTION_TYPES = [
        ("create", "Create"),
        ("update", "Update"),
        ("delete", "Delete"),
        ("submit", "Submit"),
        ("approve", "Approve"),
        ("receive", "Receive"),
        ("cancel", "Cancel"),
        ("order", "Order"),
    ]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    action_type = models.CharField(max_length=20)
    model_name = models.CharField(max_length=100)
    object_id = models.IntegerField(null=True, blank=True)
    object_repr = models.CharField(max_length=200, blank=True)
    details = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "activity logs"

    def __str__(self):
        return f"{self.action_type} {self.model_name}#{self.object_id} by {self.user}"
```

- [ ] **Step 3: Write ActivityLog admin**

Edit `backend/activity_log/admin.py`:
```python
from django.contrib import admin
from .models import ActivityLog


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ["action_type", "model_name", "object_repr", "user", "created_at"]
    list_filter = ["action_type", "model_name"]
    search_fields = ["object_repr"]
    readonly_fields = ["user", "action_type", "model_name", "object_id", "object_repr", "details", "created_at"]
```

- [ ] **Step 4: Write helper function for logging**

Create `backend/activity_log/utils.py`:
```python
from .models import ActivityLog


def log_action(user, action_type, model_instance, details=None):
    if not user or user.is_anonymous:
        return
    ActivityLog.objects.create(
        user=user,
        action_type=action_type,
        model_name=model_instance._meta.model_name,
        object_id=model_instance.pk,
        object_repr=str(model_instance),
        details=details or {},
    )
```

- [ ] **Step 5: Register app in settings**

Edit `backend/config/settings.py` — add to `INSTALLED_APPS`:
```python
    "activity_log",
```
(After `"barcodes"`, before `"reports"`)

- [ ] **Step 6: Create migration**

Run: `cd backend; .\venv\Scripts\python manage.py makemigrations activity_log`
Run: `.\venv\Scripts\python manage.py migrate activity_log`

- [ ] **Step 7: Commit**

```bash
git add backend/activity_log/ backend/config/settings.py
git commit -m "feat: add ActivityLog app for audit trail"
```

---

### Task 5: Create GRN app (Goods Receipt Note)

**Files:**
- Create: `backend/grn/__init__.py`
- Create: `backend/grn/models.py`
- Create: `backend/grn/serializers.py`
- Create: `backend/grn/views.py`
- Create: `backend/grn/urls.py`
- Create: `backend/grn/admin.py`
- Create: `backend/grn/tests.py`
- Create: `backend/grn/migrations/0001_initial.py`
- Modify: `backend/config/settings.py`
- Modify: `backend/config/urls.py`

- [ ] **Step 1: Create app directory**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\grn" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\grn\__init__.py" -Force
```

- [ ] **Step 2: Write GRN models**

Edit `backend/grn/models.py`:
```python
from django.db import models
from django.conf import settings


class GRN(models.Model):
    grn_number = models.CharField(max_length=100, unique=True)
    purchase_order = models.ForeignKey(
        "purchases.PurchaseOrder", on_delete=models.CASCADE, related_name="grns"
    )
    warehouse = models.ForeignKey(
        "inventory.Warehouse", on_delete=models.CASCADE
    )
    received_date = models.DateField(auto_now_add=True)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Goods Receipt Note"
        verbose_name_plural = "Goods Receipt Notes"

    def __str__(self):
        return f"GRN-{self.grn_number} (PO: {self.purchase_order.po_number})"

    def save(self, *args, **kwargs):
        if not self.grn_number:
            today = self.received_date or __import__("datetime").date.today()
            prefix = f"GRN-{today.strftime('%Y%m%d')}-"
            last = GRN.objects.filter(grn_number__startswith=prefix).count() + 1
            self.grn_number = f"{prefix}{last:04d}"
        super().save(*args, **kwargs)


class GRNItem(models.Model):
    grn = models.ForeignKey(GRN, on_delete=models.CASCADE, related_name="items")
    po_item = models.ForeignKey(
        "purchases.PurchaseOrderItem", on_delete=models.CASCADE
    )
    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE
    )
    quantity_received = models.IntegerField()
    quantity_accepted = models.IntegerField()
    quantity_rejected = models.IntegerField(default=0)
    batch_number = models.CharField(max_length=100, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2)

    def __str__(self):
        return f"{self.product.name} x {self.quantity_received}"
```

- [ ] **Step 3: Write GRN serializers**

Edit `backend/grn/serializers.py`:
```python
from rest_framework import serializers
from .models import GRN, GRNItem


class GRNItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = GRNItem
        fields = ["id", "grn", "po_item", "product", "product_name",
                   "quantity_received", "quantity_accepted", "quantity_rejected",
                   "batch_number", "expiry_date", "unit_cost"]


class GRNSerializer(serializers.ModelSerializer):
    items = GRNItemSerializer(many=True, read_only=True)
    po_number = serializers.CharField(source="purchase_order.po_number", read_only=True)
    warehouse_name = serializers.CharField(source="warehouse.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.username", read_only=True)

    class Meta:
        model = GRN
        fields = ["id", "grn_number", "purchase_order", "po_number",
                   "warehouse", "warehouse_name", "received_date", "notes",
                   "created_by", "created_by_name", "created_at", "items"]
        read_only_fields = ["grn_number", "created_by", "created_at"]
```

- [ ] **Step 4: Write GRN views**

Edit `backend/grn/views.py`:
```python
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.db.models import Sum
from .models import GRN, GRNItem
from .serializers import GRNSerializer, GRNItemSerializer
from inventory.models import StockBatch, Stock, StockMovement
from activity_log.utils import log_action


class GRNViewSet(viewsets.ModelViewSet):
    queryset = GRN.objects.prefetch_related(
        "items__product", "purchase_order__supplier", "warehouse"
    ).all()
    serializer_class = GRNSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["grn_number", "purchase_order__po_number"]
    filterset_fields = ["warehouse"]

    def perform_create(self, serializer):
        grn = serializer.save(created_by=self.request.user)
        po = grn.purchase_order

        with transaction.atomic():
            total_ordered = po.items.aggregate(total=Sum("quantity"))["total"] or 0
            total_received = GRNItem.objects.filter(
                grn__purchase_order=po
            ).exclude(grn=grn).aggregate(total=Sum("quantity_received"))["total"] or 0
            total_received += grn.items.aggregate(total=Sum("quantity_received"))["total"] or 0

            for item in grn.items.all():
                batch, _ = StockBatch.objects.get_or_create(
                    product=item.product,
                    warehouse=grn.warehouse,
                    batch_number=item.batch_number or f"BATCH-{item.product.sku}-{grn.grn_number}",
                    defaults={"cost_price": item.unit_cost, "expiry_date": item.expiry_date},
                )
                batch.quantity += item.quantity_accepted
                batch.save()

                stock, _ = Stock.objects.get_or_create(
                    product=item.product,
                    warehouse=grn.warehouse,
                    defaults={"quantity": 0},
                )
                stock.quantity += item.quantity_accepted
                stock.save()

            if total_received >= total_ordered:
                po.status = "completed"
            else:
                po.status = "partially_received"
            po.save()

        log_action(self.request.user, "receive", grn, {"po_number": po.po_number})

    def perform_destroy(self, instance):
        log_action(self.request.user, "delete", instance)
        instance.delete()
```

- [ ] **Step 5: Write GRN admin**

Edit `backend/grn/admin.py`:
```python
from django.contrib import admin
from .models import GRN, GRNItem


class GRNItemInline(admin.TabularInline):
    model = GRNItem
    readonly_fields = ["product", "quantity_received", "quantity_accepted", "batch_number", "unit_cost"]
    can_delete = False
    extra = 0


@admin.register(GRN)
class GRNAdmin(admin.ModelAdmin):
    list_display = ["grn_number", "purchase_order", "warehouse", "received_date", "created_by"]
    list_filter = ["warehouse"]
    search_fields = ["grn_number", "purchase_order__po_number"]
    inlines = [GRNItemInline]
    readonly_fields = ["grn_number", "created_by", "created_at"]
```

- [ ] **Step 6: Write GRN URLs**

Edit `backend/grn/urls.py`:
```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"grns", views.GRNViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
```

- [ ] **Step 7: Write GRN tests**

Edit `backend/grn/tests.py`:
```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from suppliers.models import Supplier
from inventory.models import Warehouse
from purchases.models import PurchaseOrder, PurchaseOrderItem
from .models import GRN


class GRNAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.supplier = Supplier.objects.create(name="Acme")
        self.product = Product.objects.create(name="Widget", sku="W-001", price=10.00)
        self.warehouse = Warehouse.objects.create(name="Main")
        self.po = PurchaseOrder.objects.create(supplier=self.supplier, status="ordered")
        PurchaseOrderItem.objects.create(purchase_order=self.po, product=self.product, quantity=10, unit_price=5.00)

    def test_create_grn(self):
        data = {
            "purchase_order": self.po.id,
            "warehouse": self.warehouse.id,
        }
        response = self.client.post("/api/v1/grns/", data)
        self.assertEqual(response.status_code, 201)
        self.assertIn("grn_number", response.data)

    def test_grn_updates_po_status(self):
        data = {
            "purchase_order": self.po.id,
            "warehouse": self.warehouse.id,
        }
        self.client.post("/api/v1/grns/", data)
        self.po.refresh_from_db()
        self.assertEqual(self.po.status, "completed")

    def test_grn_creates_stock(self):
        from inventory.models import Stock
        data = {
            "purchase_order": self.po.id,
            "warehouse": self.warehouse.id,
        }
        self.client.post("/api/v1/grns/", data)
        stock = Stock.objects.get(product=self.product, warehouse=self.warehouse)
        self.assertEqual(stock.quantity, 10)
```

- [ ] **Step 8: Register app + URLs**

Edit `backend/config/settings.py` — add to `INSTALLED_APPS`:
```python
    "grn",
```

Edit `backend/config/urls.py` — add after other includes:
```python
    path("api/v1/", include("grn.urls")),
```

- [ ] **Step 9: Create migration**

Run: `cd backend; .\venv\Scripts\python manage.py makemigrations grn`
Run: `.\venv\Scripts\python manage.py migrate grn`

- [ ] **Step 10: Run tests**

Run: `cd backend; .\venv\Scripts\python manage.py test grn -v 2`
Expected: OK

- [ ] **Step 11: Commit**

```bash
git add backend/grn/ backend/config/settings.py backend/config/urls.py
git commit -m "feat: add GRN app with batch tracking and stock updates"
```

---

### Task 6: Add StockBatch and StockMovement models

**Files:**
- Modify: `backend/inventory/models.py`
- Modify: `backend/inventory/serializers.py`
- Modify: `backend/inventory/views.py`
- Modify: `backend/inventory/urls.py`
- Modify: `backend/inventory/tests.py`

- [ ] **Step 1: Add StockBatch model**

Edit `backend/inventory/models.py` — add after Stock model:
```python
class StockBatch(models.Model):
    STATUS_CHOICES = [
        ("available", "Available"),
        ("reserved", "Reserved"),
        ("damaged", "Damaged"),
        ("expired", "Expired"),
    ]
    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="stock_batches"
    )
    warehouse = models.ForeignKey(
        Warehouse, on_delete=models.CASCADE, related_name="stock_batches"
    )
    batch_number = models.CharField(max_length=100, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    quantity = models.IntegerField(default=0)
    cost_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="available")
    received_date = models.DateField(auto_now_add=True)

    class Meta:
        ordering = ["-received_date"]
        unique_together = ["product", "warehouse", "batch_number"]

    def __str__(self):
        return f"{self.product.name} batch {self.batch_number} @ {self.warehouse.name}"
```

- [ ] **Step 2: Add StockMovement model**

Add to same file after StockBatch:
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
    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="stock_movements"
    )
    warehouse = models.ForeignKey(
        Warehouse, on_delete=models.CASCADE, related_name="stock_movements"
    )
    batch = models.ForeignKey(
        StockBatch, on_delete=models.SET_NULL, null=True, blank=True, related_name="movements"
    )
    movement_type = models.CharField(max_length=20, choices=MOVEMENT_TYPES)
    quantity_change = models.IntegerField()
    reference_type = models.CharField(max_length=50, blank=True)
    reference_id = models.IntegerField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.movement_type}: {self.product.name} x {self.quantity_change}"
```

- [ ] **Step 3: Add serializers**

Edit `backend/inventory/serializers.py` — add after existing serializers:
```python
class StockBatchSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    warehouse_name = serializers.CharField(source="warehouse.name", read_only=True)

    class Meta:
        model = StockBatch
        fields = ["id", "product", "product_name", "product_sku",
                   "warehouse", "warehouse_name", "batch_number",
                   "expiry_date", "quantity", "cost_price", "status", "received_date"]


class StockMovementSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    warehouse_name = serializers.CharField(source="warehouse.name", read_only=True)

    class Meta:
        model = StockMovement
        fields = ["id", "product", "product_name", "warehouse", "warehouse_name",
                   "batch", "movement_type", "quantity_change",
                   "reference_type", "reference_id", "notes", "created_by", "created_at"]
        read_only_fields = ["created_by", "created_at"]
```

- [ ] **Step 4: Add viewsets**

Edit `backend/inventory/views.py` — add imports and viewsets:
```python
from .serializers import WarehouseSerializer, StockSerializer, StockAdjustSerializer, StockBatchSerializer, StockMovementSerializer
from .models import Warehouse, Stock, StockBatch, StockMovement


class StockBatchViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = StockBatch.objects.select_related("product", "warehouse").all()
    serializer_class = StockBatchSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["product", "warehouse", "status"]
    search_fields = ["batch_number", "product__name"]


class StockMovementViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = StockMovement.objects.select_related("product", "warehouse", "batch").all()
    serializer_class = StockMovementSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["product", "warehouse", "movement_type"]
```

- [ ] **Step 5: Add URLs**

Edit `backend/inventory/urls.py` — add to router:
```python
router.register(r"stock-batches", views.StockBatchViewSet)
router.register(r"stock-movements", views.StockMovementViewSet)
```

- [ ] **Step 6: Create migration**

Run: `cd backend; .\venv\Scripts\python manage.py makemigrations inventory`
Run: `.\venv\Scripts\python manage.py migrate inventory`

- [ ] **Step 7: Update tests**

Edit `backend/inventory/tests.py` — add at end:
```python
class StockBatchTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.product = Product.objects.create(name="Widget", sku="W-001", price=5.00)
        self.warehouse = Warehouse.objects.create(name="Main")

    def test_create_batch(self):
        data = {
            "product": self.product.id,
            "warehouse": self.warehouse.id,
            "batch_number": "BATCH-001",
            "quantity": 100,
            "cost_price": "4.50",
        }
        response = self.client.post("/api/v1/stock-batches/", data)
        self.assertEqual(response.status_code, 201)
```

- [ ] **Step 8: Run tests**

Run: `cd backend; .\venv\Scripts\python manage.py test inventory -v 2`
Expected: OK

- [ ] **Step 9: Commit**

```bash
git add backend/inventory/
git commit -m "feat: add StockBatch and StockMovement models with API"
```

---

### Task 7: Update frontend types

**Files:**
- Modify: `frontend/src/types/index.ts`

- [ ] **Step 1: Add new TypeScript interfaces**

Edit `frontend/src/types/index.ts` — add at end (before last closing brace if any):
```typescript
export interface Vendor extends Supplier {
  gst_number: string
  rating: number
  is_active: boolean
  updated_at: string
}

export interface GRN {
  id: number
  grn_number: string
  purchase_order: number
  po_number: string
  warehouse: number
  warehouse_name: string
  received_date: string
  notes: string
  created_by: number
  created_by_name: string
  created_at: string
  items: GRNItem[]
}

export interface GRNItem {
  id: number
  grn: number
  po_item: number
  product: number
  product_name: string
  quantity_received: number
  quantity_accepted: number
  quantity_rejected: number
  batch_number: string
  expiry_date: string | null
  unit_cost: string
}

export interface StockBatch {
  id: number
  product: number
  product_name: string
  product_sku: string
  warehouse: number
  warehouse_name: string
  batch_number: string
  expiry_date: string | null
  quantity: number
  cost_price: string
  status: 'available' | 'reserved' | 'damaged' | 'expired'
  received_date: string
}

export interface StockMovement {
  id: number
  product: number
  product_name: string
  warehouse: number
  warehouse_name: string
  batch: number | null
  movement_type: string
  quantity_change: number
  reference_type: string
  reference_id: number | null
  notes: string
  created_by: number
  created_at: string
}

export interface ActivityLog {
  id: number
  user: number
  action_type: string
  model_name: string
  object_id: number
  object_repr: string
  details: Record<string, unknown>
  created_at: string
}
```

- [ ] **Step 2: Verify build**

Run: `cd frontend; npm run build 2>&1`
Expected: Build succeeds

- [ ] **Step 3: Commit**

```bash
git add frontend/src/types/index.ts
git commit -m "feat: add TypeScript types for GRN, StockBatch, StockMovement, Vendor"
```

---

### Task 8: Update frontend Vendor page (enhanced Supplier)

**Files:**
- Modify: `frontend/src/pages/Suppliers.tsx`
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Rename Suppliers.tsx to Vendors.tsx**

Create `frontend/src/pages/Vendors.tsx` with enhanced vendor form:
```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Search, Star } from 'lucide-react'
import api from '../lib/api'
import type { Vendor } from '../types'

const StarRating = ({ rating, onChange }: { rating: number; onChange?: (v: number) => void }) => (
  <div className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map((i) => (
      <button key={i} type="button" onClick={() => onChange?.(i)} className={`p-0.5 ${onChange ? 'cursor-pointer' : ''}`}>
        <Star className={`h-4 w-4 ${i <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
      </button>
    ))}
  </div>
)

export default function Vendors() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Vendor | null>(null)
  const [form, setForm] = useState({ name: '', contact_person: '', email: '', phone: '', address: '', gst_number: '', rating: 0, is_active: true })
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['vendors', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/suppliers/', { params })
      return data as { count: number; results: Vendor[]; next: string | null; previous: string | null }
    },
  })

  const mutation = useMutation({
    mutationFn: async () => {
      if (editing) await api.put(`/suppliers/${editing.id}/`, form)
      else await api.post('/suppliers/', form)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] })
      setShowForm(false); setEditing(null); setForm({ name: '', contact_person: '', email: '', phone: '', address: '', gst_number: '', rating: 0, is_active: true })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/suppliers/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vendors'] }),
  })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Vendors</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage your vendor master</p>
        </div>
        <button onClick={() => { setEditing(null); setForm({ name: '', contact_person: '', email: '', phone: '', address: '', gst_number: '', rating: 0, is_active: true }); setShowForm(true) }} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Vendor
        </button>
      </div>
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input type="text" placeholder="Search vendors..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="input pl-10" />
      </div>
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-lg animate-slide-up">
            <div className="px-6 py-4 border-b border-slate-200"><h2 className="text-lg font-semibold">{editing ? 'Edit' : 'New'} Vendor</h2></div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></div>
                <div><label className="label">GST Number</label><input value={form.gst_number} onChange={(e) => setForm({ ...form, gst_number: e.target.value })} className="input font-mono" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Contact Person</label><input value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="input" /></div>
                <div><label className="label">Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" /></div>
                <div><label className="label">Active</label><select value={form.is_active ? 'true' : 'false'} onChange={(e) => setForm({ ...form, is_active: e.target.value === 'true' })} className="input"><option value="true">Active</option><option value="false">Inactive</option></select></div>
              </div>
              <div><label className="label">Rating</label><StarRating rating={form.rating} onChange={(v) => setForm({ ...form, rating: v })} /></div>
              <div><label className="label">Address</label><textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input" rows={2} /></div>
            </div>
            <div className="px-6 py-4 border-t flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => mutation.mutate()} className="btn-primary">{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr><th className="table-header px-4 py-3">Name</th><th className="table-header px-4 py-3">GST</th><th className="table-header px-4 py-3">Contact</th><th className="table-header px-4 py-3">Rating</th><th className="table-header px-4 py-3">Status</th><th className="table-header px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium">{v.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{v.gst_number || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3 text-slate-600">{v.contact_person || v.email || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3"><StarRating rating={v.rating} /></td>
                  <td className="px-4 py-3">{v.is_active ? <span className="badge-green">Active</span> : <span className="badge-slate">Inactive</span>}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => { setEditing(v); setForm({ name: v.name, contact_person: v.contact_person, email: v.email, phone: v.phone, address: v.address, gst_number: v.gst_number, rating: v.rating, is_active: v.is_active }); setShowForm(true) }} className="btn-ghost p-1.5"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => deleteMutation.mutate(v.id)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t">
          <button disabled={!data?.previous} onClick={() => setPage(page - 1)} className="btn-secondary text-xs">Previous</button>
          <span className="text-sm text-slate-500">Page {page}</span>
          <button disabled={!data?.next} onClick={() => setPage(page + 1)} className="btn-secondary text-xs">Next</button>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Update Sidebar**

Edit `frontend/src/components/layout/Sidebar.tsx` — change "Suppliers" link to "/vendors" with label "Vendors".

- [ ] **Step 3: Update App.tsx**

Edit `frontend/src/App.tsx`:
- Change `import Suppliers from './pages/Suppliers'` → `import Vendors from './pages/Vendors'`
- Change `<Route path="/suppliers" element={<Suppliers />} />` → `<Route path="/vendors" element={<Vendors />} />`
- Add routes: `/purchases`, `/grn`, `/stock-batches`, `/stock-movements`

- [ ] **Step 4: Verify build**

Run: `cd frontend; npm run build 2>&1`
Expected: Build succeeds

- [ ] **Step 5: Commit**

```bash
git add frontend/src/pages/Vendors.tsx frontend/src/components/layout/Sidebar.tsx frontend/src/App.tsx
git commit -m "feat: add enhanced Vendors page with GST, rating, active status"
```

---

### Task 9: Update frontend Purchase Orders page with workflow

**Files:**
- Modify: `frontend/src/pages/Purchases.tsx`
- Create: `frontend/src/pages/PurchaseOrderDetail.tsx`

- [ ] **Step 1: Update Purchases.tsx**

Rewrite `frontend/src/pages/Purchases.tsx` with workflow buttons (Submit, Approve, Order) and status badges matching all new states.

- [ ] **Step 2: Verify build**

Run: `cd frontend; npm run build 2>&1`

- [ ] **Step 3: Commit**

```bash
git add frontend/src/pages/Purchases.tsx
git commit -m "feat: update Purchases page with approval workflow and PDF download"
```

---

### Task 10: Add GRN and StockBatch frontend pages

**Files:**
- Create: `frontend/src/pages/GRNList.tsx`
- Create: `frontend/src/pages/StockBatches.tsx`
- Create: `frontend/src/pages/StockMovements.tsx`
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Create GRNList.tsx**

Page with table listing all GRNs with create button (modal or navigation to create form).

- [ ] **Step 2: Create StockBatches.tsx**

Read-only table of stock batches with filter by product/warehouse/status.

- [ ] **Step 3: Create StockMovements.tsx**

Read-only table of stock movements with filter by type.

- [ ] **Step 4: Update routes and sidebar**

Add `/grn`, `/stock-batches`, `/stock-movements` to App.tsx and Sidebar.tsx.

- [ ] **Step 5: Verify build**

Run: `cd frontend; npm run build 2>&1`

- [ ] **Step 6: Commit**

```bash
git add frontend/src/pages/GRNList.tsx frontend/src/pages/StockBatches.tsx frontend/src/pages/StockMovements.tsx frontend/src/App.tsx frontend/src/components/layout/Sidebar.tsx
git commit -m "feat: add GRN, StockBatch, StockMovement pages"
```

---

### Task 11: Run full test suite and fix

- [ ] **Step 1: Run all backend tests**

Run: `cd backend; .\venv\Scripts\python manage.py test products inventory suppliers purchases sales barcodes reports grn activity_log -v 2`
Expected: All tests pass

- [ ] **Step 2: Run frontend build**

Run: `cd frontend; npm run build 2>&1`
Expected: Build succeeds

- [ ] **Step 3: Commit final**

```bash
git add -A
git commit -m "feat: complete Phase 1 ERP vendor-PO-GRN-inventory workflow"
git push
```
