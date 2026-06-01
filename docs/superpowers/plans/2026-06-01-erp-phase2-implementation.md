# Phase 2: Factory, Outlet, Transfer, Dispatch, Challan & Wastage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add bakery-specific operational models — Factory, Outlet, Transfer, Challan, Wastage — on top of the existing inventory pipeline.

**Architecture:** Add `product_type` to existing Product model. Create 3 new Django apps (`factories`, `transfer`, `dispatch`) following the existing app-per-domain pattern. Factories auto-create a linked Warehouse for inventory tracking. Transfer moves stock between warehouses. Dispatch handles the outlet order→challan→dispatch→receipt workflow. Wastage records inventory loss.

**Tech Stack:** Django 5, DRF, existing React 18 + Vite + Tailwind frontend

---

### Task 1: Add product_type to Product model

**Files:**
- Modify: `backend/products/models.py`
- Modify: `backend/products/serializers.py`
- Modify: `backend/products/tests.py`

- [ ] **Step 1: Add product_type field**

Edit `C:\Users\Janak\Desktop\inventory\backend\products\models.py` — add after `hsn_code` field (line 28):
```python
    product_type = models.CharField(
        max_length=20,
        choices=[
            ("raw_material", "Raw Material"),
            ("finished_good", "Finished Good"),
            ("packaging", "Packaging"),
        ],
        default="finished_good",
    )
```

- [ ] **Step 2: Update serializer**

Edit `C:\Users\Janak\Desktop\inventory\backend\products\serializers.py` — add to `ProductSerializer.Meta.fields`:
```python
            "product_type",
```

- [ ] **Step 3: Create migration and migrate**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
.\venv\Scripts\python manage.py makemigrations products
.\venv\Scripts\python manage.py migrate products
```

- [ ] **Step 4: Run tests**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
.\venv\Scripts\python manage.py test products -v 2
```

Expected: 4/4 pass (existing tests unaffected — new field has default)

- [ ] **Step 5: Commit**

```bash
cd C:\Users\Janak\Desktop\inventory
git add backend/products/
git commit -m "feat: add product_type field (raw_material/finished_good/packaging)"
```

---

### Task 2: Create factories app (Factory + Outlet models)

**Files:**
- Create: `backend/factories/__init__.py`
- Create: `backend/factories/models.py`
- Create: `backend/factories/serializers.py`
- Create: `backend/factories/views.py`
- Create: `backend/factories/urls.py`
- Create: `backend/factories/admin.py`
- Create: `backend/factories/tests.py`

- [ ] **Step 1: Create app directory**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\factories" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\factories\__init__.py" -Force
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\factories\migrations" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\factories\migrations\__init__.py" -Force
```

- [ ] **Step 2: Write models.py**

Create `C:\Users\Janak\Desktop\inventory\backend\factories\models.py`:
```python
from django.db import models


class Factory(models.Model):
    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=200)
    address = models.TextField(blank=True)
    manager_name = models.CharField(max_length=200, blank=True)
    contact = models.CharField(max_length=50, blank=True)
    capacity = models.IntegerField(default=0, help_text="Units per day")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "factories"
        ordering = ["name"]

    def __str__(self):
        return self.name


class Outlet(models.Model):
    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=200)
    outlet_type = models.CharField(
        max_length=20,
        choices=[("restaurant", "Restaurant"), ("retail_shop", "Retail Shop")],
        default="restaurant",
    )
    address = models.TextField(blank=True)
    contact = models.CharField(max_length=50, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name
```

- [ ] **Step 3: Write serializers.py**

Create `C:\Users\Janak\Desktop\inventory\backend\factories\serializers.py`:
```python
from rest_framework import serializers
from .models import Factory, Outlet


class FactorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Factory
        fields = ["id", "code", "name", "address", "manager_name",
                   "contact", "capacity", "is_active", "created_at"]


class OutletSerializer(serializers.ModelSerializer):
    class Meta:
        model = Outlet
        fields = ["id", "code", "name", "outlet_type", "address",
                   "contact", "is_active", "created_at"]
```

- [ ] **Step 4: Write views.py**

Create `C:\Users\Janak\Desktop\inventory\backend\factories\views.py`:
```python
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import Factory, Outlet
from .serializers import FactorySerializer, OutletSerializer


class FactoryViewSet(viewsets.ModelViewSet):
    queryset = Factory.objects.all()
    serializer_class = FactorySerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["name", "code"]
    filterset_fields = ["is_active"]


class OutletViewSet(viewsets.ModelViewSet):
    queryset = Outlet.objects.all()
    serializer_class = OutletSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["name", "code"]
    filterset_fields = ["is_active", "outlet_type"]
```

- [ ] **Step 5: Write urls.py**

Create `C:\Users\Janak\Desktop\inventory\backend\factories\urls.py`:
```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"factories", views.FactoryViewSet)
router.register(r"outlets", views.OutletViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
```

- [ ] **Step 6: Write admin.py**

Create `C:\Users\Janak\Desktop\inventory\backend\factories\admin.py`:
```python
from django.contrib import admin
from .models import Factory, Outlet


@admin.register(Factory)
class FactoryAdmin(admin.ModelAdmin):
    list_display = ["code", "name", "manager_name", "contact", "is_active"]
    list_filter = ["is_active"]


@admin.register(Outlet)
class OutletAdmin(admin.ModelAdmin):
    list_display = ["code", "name", "outlet_type", "contact", "is_active"]
    list_filter = ["is_active", "outlet_type"]
```

- [ ] **Step 7: Write tests.py**

Create `C:\Users\Janak\Desktop\inventory\backend\factories\tests.py`:
```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from .models import Factory, Outlet


class FactoryTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)

    def test_create_factory(self):
        data = {"code": "THOL", "name": "Thol Factory", "capacity": 1000}
        response = self.client.post("/api/v1/factories/", data)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Factory.objects.count(), 1)

    def test_list_factories(self):
        Factory.objects.create(code="THOL", name="Thol Factory")
        response = self.client.get("/api/v1/factories/")
        self.assertEqual(response.status_code, 200)


class OutletTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)

    def test_create_outlet(self):
        data = {"code": "CGR", "name": "CG Road Restaurant"}
        response = self.client.post("/api/v1/outlets/", data)
        self.assertEqual(response.status_code, 201)

    def test_list_outlets(self):
        Outlet.objects.create(code="CGR", name="CG Road")
        response = self.client.get("/api/v1/outlets/")
        self.assertEqual(response.status_code, 200)
```

- [ ] **Step 8: Commit**

```bash
cd C:\Users\Janak\Desktop\inventory
git add backend/factories/
git commit -m "feat: add Factory and Outlet models with API"
```

---

### Task 3: Create transfer app

**Files:**
- Create: `backend/transfer/__init__.py`
- Create: `backend/transfer/models.py`
- Create: `backend/transfer/serializers.py`
- Create: `backend/transfer/views.py`
- Create: `backend/transfer/urls.py`
- Create: `backend/transfer/admin.py`
- Create: `backend/transfer/tests.py`

- [ ] **Step 1: Create app directory**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\transfer" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\transfer\__init__.py" -Force
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\transfer\migrations" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\transfer\migrations\__init__.py" -Force
```

- [ ] **Step 2: Write models.py**

Create `C:\Users\Janak\Desktop\inventory\backend\transfer\models.py`:
```python
from django.db import models
from django.conf import settings


class Transfer(models.Model):
    transfer_number = models.CharField(max_length=100, unique=True)
    source_warehouse = models.ForeignKey(
        "inventory.Warehouse", on_delete=models.CASCADE, related_name="transfers_out"
    )
    destination_factory = models.ForeignKey(
        "factories.Factory", on_delete=models.CASCADE, related_name="transfers_in"
    )
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"TRF-{self.transfer_number}"

    def save(self, *args, **kwargs):
        if not self.transfer_number:
            from datetime import date
            prefix = f"TRF-{date.today().strftime('%Y%m')}-"
            last = Transfer.objects.filter(transfer_number__startswith=prefix).count() + 1
            self.transfer_number = f"{prefix}{last:04d}"
        super().save(*args, **kwargs)


class TransferItem(models.Model):
    transfer = models.ForeignKey(Transfer, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey("products.Product", on_delete=models.CASCADE)
    quantity = models.IntegerField()
    batch_number = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return f"{self.product.name} x {self.quantity}"
```

- [ ] **Step 3: Write serializers.py**

Create `C:\Users\Janak\Desktop\inventory\backend\transfer\serializers.py`:
```python
from rest_framework import serializers
from .models import Transfer, TransferItem


class TransferItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = TransferItem
        fields = ["id", "transfer", "product", "product_name", "quantity", "batch_number"]
        extra_kwargs = {"transfer": {"required": False}}


class TransferSerializer(serializers.ModelSerializer):
    items = TransferItemSerializer(many=True, required=False)
    source_warehouse_name = serializers.CharField(source="source_warehouse.name", read_only=True)
    destination_factory_name = serializers.CharField(source="destination_factory.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.username", read_only=True)

    class Meta:
        model = Transfer
        fields = ["id", "transfer_number", "source_warehouse", "source_warehouse_name",
                   "destination_factory", "destination_factory_name", "notes",
                   "created_by", "created_by_name", "created_at", "items"]
        read_only_fields = ["transfer_number", "created_by", "created_at"]

    def create(self, validated_data):
        items_data = validated_data.pop("items", [])
        transfer = Transfer.objects.create(**validated_data)
        for item_data in items_data:
            TransferItem.objects.create(transfer=transfer, **item_data)
        return transfer
```

- [ ] **Step 4: Write views.py**

Create `C:\Users\Janak\Desktop\inventory\backend\transfer\views.py`:
```python
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.db.models import Sum
from .models import Transfer, TransferItem
from .serializers import TransferSerializer, TransferItemSerializer
from inventory.models import Warehouse, Stock, StockBatch, StockMovement


class TransferViewSet(viewsets.ModelViewSet):
    queryset = Transfer.objects.prefetch_related(
        "items__product", "source_warehouse", "destination_factory"
    ).all()
    serializer_class = TransferSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["transfer_number"]

    def perform_create(self, serializer):
        transfer = serializer.save(created_by=self.request.user)

        with transaction.atomic():
            dest_warehouse_name = f"{transfer.destination_factory.name} - Main"
            dest_warehouse, _ = Warehouse.objects.get_or_create(
                name=dest_warehouse_name,
                defaults={"location": transfer.destination_factory.address},
            )

            for item in transfer.items.all():
                src_stock = Stock.objects.get_or_create(
                    product=item.product,
                    warehouse=transfer.source_warehouse,
                    defaults={"quantity": 0},
                )[0]
                src_stock.quantity -= item.quantity
                src_stock.save()

                dst_stock = Stock.objects.get_or_create(
                    product=item.product,
                    warehouse=dest_warehouse,
                    defaults={"quantity": 0},
                )[0]
                dst_stock.quantity += item.quantity
                dst_stock.save()

                StockMovement.objects.create(
                    product=item.product,
                    warehouse=transfer.source_warehouse,
                    movement_type="transfer",
                    quantity_change=-item.quantity,
                    reference_type="transfer",
                    reference_id=transfer.id,
                    created_by=self.request.user,
                )
                StockMovement.objects.create(
                    product=item.product,
                    warehouse=dest_warehouse,
                    movement_type="transfer",
                    quantity_change=item.quantity,
                    reference_type="transfer",
                    reference_id=transfer.id,
                    created_by=self.request.user,
                )


- [ ] **Step 5: Write urls.py**

Create `C:\Users\Janak\Desktop\inventory\backend\transfer\urls.py`:
```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"transfers", views.TransferViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
```

- [ ] **Step 6: Write admin.py**

Create `C:\Users\Janak\Desktop\inventory\backend\transfer\admin.py`:
```python
from django.contrib import admin
from .models import Transfer, TransferItem


class TransferItemInline(admin.TabularInline):
    model = TransferItem
    extra = 1


@admin.register(Transfer)
class TransferAdmin(admin.ModelAdmin):
    list_display = ["transfer_number", "source_warehouse", "destination_factory", "created_at"]
    inlines = [TransferItemInline]
```

- [ ] **Step 7: Write tests.py**

Create `C:\Users\Janak\Desktop\inventory\backend\transfer\tests.py`:
```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from inventory.models import Warehouse
from factories.models import Factory
from .models import Transfer, TransferItem


class TransferAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.warehouse = Warehouse.objects.create(name="Central WH")
        self.factory = Factory.objects.create(code="THOL", name="Thol Factory")
        self.product = Product.objects.create(name="Flour", sku="FL-001", price=10.00)

    def test_create_transfer(self):
        data = {
            "source_warehouse": self.warehouse.id,
            "destination_factory": self.factory.id,
        }
        response = self.client.post("/api/v1/transfers/", data, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertIn("transfer_number", response.data)
```

- [ ] **Step 8: Commit**

```bash
cd C:\Users\Janak\Desktop\inventory
git add backend/transfer/
git commit -m "feat: add Transfer app for factory inventory movement"
```

---

### Task 4: Create dispatch app (Challan + Wastage)

**Files:**
- Create: `backend/dispatch/__init__.py`
- Create: `backend/dispatch/models.py`
- Create: `backend/dispatch/serializers.py`
- Create: `backend/dispatch/views.py`
- Create: `backend/dispatch/urls.py`
- Create: `backend/dispatch/admin.py`
- Create: `backend/dispatch/tests.py`

- [ ] **Step 1: Create app directory**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\dispatch" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\dispatch\__init__.py" -Force
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\dispatch\migrations" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\dispatch\migrations\__init__.py" -Force
```

- [ ] **Step 2: Write models.py**

Create `C:\Users\Janak\Desktop\inventory\backend\dispatch\models.py`:
```python
from django.db import models
from django.conf import settings


class Challan(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("accepted", "Accepted"),
        ("dispatched", "Dispatched"),
        ("delivered", "Delivered"),
        ("disputed", "Disputed"),
    ]
    challan_number = models.CharField(max_length=100, unique=True)
    factory = models.ForeignKey(
        "factories.Factory", on_delete=models.CASCADE, related_name="challans"
    )
    outlet = models.ForeignKey(
        "factories.Outlet", on_delete=models.CASCADE, related_name="challans"
    )
    order_date = models.DateField()
    order_time = models.TimeField(auto_now_add=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    vehicle_number = models.CharField(max_length=50, blank=True)
    driver_name = models.CharField(max_length=200, blank=True)
    dispatch_date = models.DateField(null=True, blank=True)
    dispatch_time = models.TimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"CHL-{self.challan_number} ({self.outlet.name})"

    def save(self, *args, **kwargs):
        if not self.challan_number:
            from datetime import date
            prefix = f"CHL-{date.today().strftime('%Y%m')}-"
            last = Challan.objects.filter(challan_number__startswith=prefix).count() + 1
            self.challan_number = f"{prefix}{last:04d}"
        super().save(*args, **kwargs)


class ChallanItem(models.Model):
    challan = models.ForeignKey(Challan, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey("products.Product", on_delete=models.CASCADE)
    ordered_quantity = models.IntegerField()
    dispatched_quantity = models.IntegerField(default=0)
    received_quantity = models.IntegerField(null=True, blank=True)
    damaged_quantity = models.IntegerField(default=0)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    def __str__(self):
        return f"{self.product.name} x {self.ordered_quantity}"


class Wastage(models.Model):
    REASON_CHOICES = [
        ("production_waste", "Production Waste"),
        ("damage", "Damage"),
        ("expired", "Expired"),
        ("lost", "Lost"),
        ("returned", "Returned"),
    ]
    wastage_number = models.CharField(max_length=100, unique=True)
    factory = models.ForeignKey(
        "factories.Factory", on_delete=models.CASCADE, related_name="wastage_records"
    )
    product = models.ForeignKey("products.Product", on_delete=models.CASCADE)
    quantity = models.IntegerField()
    reason = models.CharField(max_length=20, choices=REASON_CHOICES)
    date = models.DateField(auto_now_add=True)
    notes = models.TextField(blank=True)
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "wastage records"

    def __str__(self):
        return f"WST-{self.wastage_number} ({self.product.name})"

    def save(self, *args, **kwargs):
        if not self.wastage_number:
            from datetime import date
            prefix = f"WST-{date.today().strftime('%Y%m')}-"
            last = Wastage.objects.filter(wastage_number__startswith=prefix).count() + 1
            self.wastage_number = f"{prefix}{last:04d}"
        super().save(*args, **kwargs)
```

- [ ] **Step 3: Write serializers.py**

Create `C:\Users\Janak\Desktop\inventory\backend\dispatch\serializers.py`:
```python
from rest_framework import serializers
from .models import Challan, ChallanItem, Wastage


class ChallanItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = ChallanItem
        fields = ["id", "challan", "product", "product_name",
                   "ordered_quantity", "dispatched_quantity",
                   "received_quantity", "damaged_quantity", "unit_price"]
        extra_kwargs = {"challan": {"required": False}}


class ChallanSerializer(serializers.ModelSerializer):
    items = ChallanItemSerializer(many=True, required=False)
    factory_name = serializers.CharField(source="factory.name", read_only=True)
    outlet_name = serializers.CharField(source="outlet.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.username", read_only=True)

    class Meta:
        model = Challan
        fields = ["id", "challan_number", "factory", "factory_name",
                   "outlet", "outlet_name", "order_date", "order_time",
                   "status", "vehicle_number", "driver_name",
                   "dispatch_date", "dispatch_time", "notes",
                   "created_by", "created_by_name", "created_at", "items"]
        read_only_fields = ["challan_number", "order_time", "created_by", "created_at"]

    def create(self, validated_data):
        items_data = validated_data.pop("items", [])
        challan = Challan.objects.create(**validated_data)
        for item_data in items_data:
            ChallanItem.objects.create(challan=challan, **item_data)
        return challan


class WastageSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    factory_name = serializers.CharField(source="factory.name", read_only=True)

    class Meta:
        model = Wastage
        fields = ["id", "wastage_number", "factory", "factory_name",
                   "product", "product_name", "quantity", "reason",
                   "date", "notes", "approved_by", "created_at"]
        read_only_fields = ["wastage_number", "created_at"]
```

- [ ] **Step 4: Write views.py**

Create `C:\Users\Janak\Desktop\inventory\backend\dispatch\views.py`:
```python
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.utils import timezone
from .models import Challan, ChallanItem, Wastage
from .serializers import ChallanSerializer, ChallanItemSerializer, WastageSerializer
from inventory.models import Warehouse, Stock, StockBatch, StockMovement
from activity_log.utils import log_action

CHALLAN_TRANSITIONS = {
    "pending": ["accepted", "cancelled"],
    "accepted": ["dispatched", "cancelled"],
    "dispatched": ["delivered", "disputed"],
    "delivered": [],
    "disputed": [],
}


class ChallanViewSet(viewsets.ModelViewSet):
    queryset = Challan.objects.prefetch_related(
        "items__product", "factory", "outlet"
    ).all()
    serializer_class = ChallanSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["challan_number", "outlet__name", "factory__name"]
    filterset_fields = ["status", "factory"]

    def perform_create(self, serializer):
        challan = serializer.save(created_by=self.request.user)
        log_action(self.request.user, "create", challan)

    def _transition(self, request, pk, target_status):
        challan = self.get_object()
        allowed = CHALLAN_TRANSITIONS.get(challan.status, [])
        if target_status not in allowed:
            return Response(
                {"error": f"Cannot transition from {challan.status} to {target_status}"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        challan.status = target_status
        challan.save()
        log_action(request.user, target_status, challan)
        return Response(ChallanSerializer(challan).data)

    @action(detail=True, methods=["post"])
    def accept(self, request, pk=None):
        return self._transition(request, pk, "accepted")

    @action(detail=True, methods=["post"])
    def mark_dispatched(self, request, pk=None):
        challan = self.get_object()
        if challan.status != "accepted":
            return Response(
                {"error": "Only accepted challans can be dispatched"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        vehicle = request.data.get("vehicle_number", "")
        driver = request.data.get("driver_name", "")
        factory_wh_name = f"{challan.factory.name} - Main"

        with transaction.atomic():
            challan.vehicle_number = vehicle
            challan.driver_name = driver
            challan.dispatch_date = timezone.now().date()
            challan.dispatch_time = timezone.now().time()
            challan.status = "dispatched"

            for item in challan.items.all():
                item.dispatched_quantity = item.dispatched_quantity or item.ordered_quantity
                item.save()

                try:
                    fw = Warehouse.objects.get(name=factory_wh_name)
                    s = Stock.objects.get(product=item.product, warehouse=fw)
                    s.quantity -= item.dispatched_quantity
                    s.save()
                    StockMovement.objects.create(
                        product=item.product,
                        warehouse=fw,
                        movement_type="transfer",
                        quantity_change=-item.dispatched_quantity,
                        reference_type="challan",
                        reference_id=challan.id,
                        created_by=request.user,
                    )
                except (Warehouse.DoesNotExist, Stock.DoesNotExist):
                    pass

            challan.save()

        log_action(request.user, "dispatch", challan)
        return Response(ChallanSerializer(challan).data)

    @action(detail=True, methods=["post"])
    def receive(self, request, pk=None):
        challan = self.get_object()
        if challan.status != "dispatched":
            return Response(
                {"error": "Only dispatched challans can be received"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        with transaction.atomic():
            challan.status = "delivered"
            for item in challan.items.all():
                item.received_quantity = request.data.get(
                    f"received_{item.id}", item.dispatched_quantity
                )
                item.damaged_quantity = request.data.get(
                    f"damaged_{item.id}", 0
                )
                item.save()
            challan.save()
        log_action(request.user, "receive", challan)
        return Response(ChallanSerializer(challan).data)


class WastageViewSet(viewsets.ModelViewSet):
    queryset = Wastage.objects.select_related("product", "factory").all()
    serializer_class = WastageSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["factory", "reason", "product"]
    search_fields = ["wastage_number", "product__name"]

    def perform_create(self, serializer):
        wastage = serializer.save()
        factory_wh_name = f"{wastage.factory.name} - Main"
        try:
            fw = Warehouse.objects.get(name=factory_wh_name)
            s = Stock.objects.get(product=wastage.product, warehouse=fw)
            s.quantity -= wastage.quantity
            s.save()
            StockMovement.objects.create(
                product=wastage.product,
                warehouse=fw,
                movement_type="wastage",
                quantity_change=-wastage.quantity,
                reference_type="wastage",
                reference_id=wastage.id,
                notes=wastage.reason,
                created_by=self.request.user,
            )
        except (Warehouse.DoesNotExist, Stock.DoesNotExist):
            pass
        log_action(self.request.user, "create", wastage)
```

- [ ] **Step 5: Write urls.py**

Create `C:\Users\Janak\Desktop\inventory\backend\dispatch\urls.py`:
```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"challans", views.ChallanViewSet)
router.register(r"wastage", views.WastageViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
```

- [ ] **Step 6: Write admin.py**

Create `C:\Users\Janak\Desktop\inventory\backend\dispatch\admin.py`:
```python
from django.contrib import admin
from .models import Challan, ChallanItem, Wastage


class ChallanItemInline(admin.TabularInline):
    model = ChallanItem
    extra = 1


@admin.register(Challan)
class ChallanAdmin(admin.ModelAdmin):
    list_display = ["challan_number", "factory", "outlet", "status", "order_date"]
    list_filter = ["status", "factory"]
    inlines = [ChallanItemInline]


@admin.register(Wastage)
class WastageAdmin(admin.ModelAdmin):
    list_display = ["wastage_number", "product", "quantity", "reason", "factory", "date"]
    list_filter = ["reason", "factory"]
```

- [ ] **Step 7: Write tests.py**

Create `C:\Users\Janak\Desktop\inventory\backend\dispatch\tests.py`:
```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from factories.models import Factory, Outlet
from .models import Challan, Wastage


class ChallanAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.factory = Factory.objects.create(code="THOL", name="Thol Factory")
        self.outlet = Outlet.objects.create(code="CGR", name="CG Road")
        self.product = Product.objects.create(name="Cake", sku="CK-001", price=100.00)

    def test_create_challan(self):
        data = {
            "factory": self.factory.id,
            "outlet": self.outlet.id,
            "order_date": "2026-06-01",
        }
        response = self.client.post("/api/v1/challans/", data, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertIn("challan_number", response.data)

    def test_challan_workflow(self):
        c = Challan.objects.create(
            factory=self.factory, outlet=self.outlet, order_date="2026-06-01", status="pending"
        )
        r = self.client.post(f"/api/v1/challans/{c.id}/accept/")
        self.assertEqual(r.status_code, 200)
        c.refresh_from_db()
        self.assertEqual(c.status, "accepted")


class WastageAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.factory = Factory.objects.create(code="THOL", name="Thol Factory")
        self.product = Product.objects.create(name="Bread", sku="BR-001", price=20.00)

    def test_create_wastage(self):
        data = {
            "factory": self.factory.id,
            "product": self.product.id,
            "quantity": 5,
            "reason": "damage",
        }
        response = self.client.post("/api/v1/wastage/", data, format="json")
        self.assertEqual(response.status_code, 201)
```

- [ ] **Step 8: Commit**

```bash
cd C:\Users\Janak\Desktop\inventory
git add backend/dispatch/
git commit -m "feat: add Dispatch app with Challan workflow and Wastage tracking"
```

---

### Task 5: Register apps in settings and URLs + run migrations

**Files:**
- Modify: `backend/config/settings.py`
- Modify: `backend/config/urls.py`

- [ ] **Step 1: Register apps in settings.py**

Edit `C:\Users\Janak\Desktop\inventory\backend\config\settings.py` — add after `"activity_log",`:
```python
    "factories",
    "transfer",
    "dispatch",
```

- [ ] **Step 2: Register URLs**

Edit `C:\Users\Janak\Desktop\inventory\backend\config\urls.py` — add after grn include:
```python
    path("api/v1/", include("factories.urls")),
    path("api/v1/", include("transfer.urls")),
    path("api/v1/", include("dispatch.urls")),
```

- [ ] **Step 3: Create migrations and migrate**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
.\venv\Scripts\python manage.py makemigrations factories transfer dispatch
.\venv\Scripts\python manage.py migrate
```

- [ ] **Step 4: Run all tests**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
.\venv\Scripts\python manage.py test products factories transfer dispatch -v 2
```

Expected: Tests pass

- [ ] **Step 5: Commit**

```bash
cd C:\Users\Janak\Desktop\inventory
git add backend/config/settings.py backend/config/urls.py
git commit -m "feat: register factories, transfer, dispatch apps with routes"
```

---

### Task 6: Update frontend TypeScript types

**File:**
- Modify: `frontend/src/types/index.ts`

- [ ] **Step 1: Add new interfaces**

Read `C:\Users\Janak\Desktop\inventory\frontend\src\types\index.ts` first, then add before the `PaginatedResponse` interface:

```typescript
export interface Factory {
  id: number
  code: string
  name: string
  address: string
  manager_name: string
  contact: string
  capacity: number
  is_active: boolean
  created_at: string
}

export interface Outlet {
  id: number
  code: string
  name: string
  outlet_type: 'restaurant' | 'retail_shop'
  address: string
  contact: string
  is_active: boolean
  created_at: string
}

export interface Transfer {
  id: number
  transfer_number: string
  source_warehouse: number
  source_warehouse_name: string
  destination_factory: number
  destination_factory_name: string
  notes: string
  created_by: number
  created_by_name: string
  created_at: string
  items: TransferItem[]
}

export interface TransferItem {
  id: number
  transfer: number
  product: number
  product_name: string
  quantity: number
  batch_number: string
}

export interface Challan {
  id: number
  challan_number: string
  factory: number
  factory_name: string
  outlet: number
  outlet_name: string
  order_date: string
  order_time: string
  status: 'pending' | 'accepted' | 'dispatched' | 'delivered' | 'disputed'
  vehicle_number: string
  driver_name: string
  dispatch_date: string | null
  dispatch_time: string | null
  notes: string
  created_by: number
  created_by_name: string
  created_at: string
  items: ChallanItem[]
}

export interface ChallanItem {
  id: number
  challan: number
  product: number
  product_name: string
  ordered_quantity: number
  dispatched_quantity: number
  received_quantity: number | null
  damaged_quantity: number
  unit_price: string
}

export interface Wastage {
  id: number
  wastage_number: string
  factory: number
  factory_name: string
  product: number
  product_name: string
  quantity: number
  reason: 'production_waste' | 'damage' | 'expired' | 'lost' | 'returned'
  date: string
  notes: string
  approved_by: number | null
  created_at: string
}
```

- [ ] **Step 2: Verify TypeScript compiles (skip for now, verify in final task)**

- [ ] **Step 3: Commit**

```bash
cd C:\Users\Janak\Desktop\inventory
git add frontend/src/types/index.ts
git commit -m "feat: add TypeScript types for Factory, Outlet, Transfer, Challan, Wastage"
```

---

### Task 7: Create frontend Factories and Outlets pages

**Files:**
- Create: `frontend/src/pages/Factories.tsx`
- Create: `frontend/src/pages/Outlets.tsx`

- [ ] **Step 1: Create Factories.tsx**

Create `C:\Users\Janak\Desktop\inventory\frontend\src\pages\Factories.tsx`:
```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Search, Factory as FactoryIcon } from 'lucide-react'
import api from '../lib/api'
import type { Factory } from '../types'

export default function Factories() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Factory | null>(null)
  const [form, setForm] = useState({ code: '', name: '', address: '', manager_name: '', contact: '', capacity: 0, is_active: true })
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['factories', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/factories/', { params })
      return data as { count: number; results: Factory[]; next: string | null; previous: string | null }
    },
  })

  const mutation = useMutation({
    mutationFn: async () => {
      if (editing) await api.put(`/factories/${editing.id}/`, form)
      else await api.post('/factories/', form)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['factories'] })
      setShowForm(false); setEditing(null)
      setForm({ code: '', name: '', address: '', manager_name: '', contact: '', capacity: 0, is_active: true })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/factories/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['factories'] }),
  })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Factories</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage production factories</p>
        </div>
        <button onClick={() => { setEditing(null); setForm({ code: '', name: '', address: '', manager_name: '', contact: '', capacity: 0, is_active: true }); setShowForm(true) }} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Factory
        </button>
      </div>
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input type="text" placeholder="Search factories..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="input pl-10" />
      </div>
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-lg animate-slide-up">
            <div className="px-6 py-4 border-b border-slate-200"><h2 className="text-lg font-semibold">{editing ? 'Edit' : 'New'} Factory</h2></div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Code</label><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="input font-mono" /></div>
                <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Manager</label><input value={form.manager_name} onChange={(e) => setForm({ ...form, manager_name: e.target.value })} className="input" /></div>
                <div><label className="label">Contact</label><input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} className="input" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Capacity (units/day)</label><input type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} className="input" /></div>
                <div><label className="label">Active</label><select value={form.is_active ? 'true' : 'false'} onChange={(e) => setForm({ ...form, is_active: e.target.value === 'true' })} className="input"><option value="true">Active</option><option value="false">Inactive</option></select></div>
              </div>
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
              <tr><th className="table-header px-4 py-3">Code</th><th className="table-header px-4 py-3">Name</th><th className="table-header px-4 py-3">Manager</th><th className="table-header px-4 py-3">Contact</th><th className="table-header px-4 py-3">Capacity</th><th className="table-header px-4 py-3">Status</th><th className="table-header px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs font-medium">{f.code}</td>
                  <td className="px-4 py-3 font-medium">{f.name}</td>
                  <td className="px-4 py-3 text-slate-600">{f.manager_name || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3 text-slate-600">{f.contact || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3">{f.capacity}/day</td>
                  <td className="px-4 py-3">{f.is_active ? <span className="badge-green">Active</span> : <span className="badge-slate">Inactive</span>}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => { setEditing(f); setForm({ code: f.code, name: f.name, address: f.address, manager_name: f.manager_name, contact: f.contact, capacity: f.capacity, is_active: f.is_active }); setShowForm(true) }} className="btn-ghost p-1.5"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => deleteMutation.mutate(f.id)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
              {(!data?.results || data.results.length === 0) && (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-400"><FactoryIcon className="h-8 w-8 mx-auto mb-2 opacity-50" /><p>No factories yet</p></td></tr>
              )}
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

- [ ] **Step 2: Create Outlets.tsx**

Create `C:\Users\Janak\Desktop\inventory\frontend\src\pages\Outlets.tsx`:
```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Search, Store } from 'lucide-react'
import api from '../lib/api'
import type { Outlet } from '../types'

export default function Outlets() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Outlet | null>(null)
  const [form, setForm] = useState({ code: '', name: '', outlet_type: 'restaurant', address: '', contact: '', is_active: true })
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['outlets', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/outlets/', { params })
      return data as { count: number; results: Outlet[]; next: string | null; previous: string | null }
    },
  })

  const mutation = useMutation({
    mutationFn: async () => {
      if (editing) await api.put(`/outlets/${editing.id}/`, form)
      else await api.post('/outlets/', form)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outlets'] })
      setShowForm(false); setEditing(null)
      setForm({ code: '', name: '', outlet_type: 'restaurant', address: '', contact: '', is_active: true })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/outlets/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['outlets'] }),
  })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Outlets</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage retail outlets and restaurants</p>
        </div>
        <button onClick={() => { setEditing(null); setForm({ code: '', name: '', outlet_type: 'restaurant', address: '', contact: '', is_active: true }); setShowForm(true) }} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Outlet
        </button>
      </div>
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input type="text" placeholder="Search outlets..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="input pl-10" />
      </div>
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-lg animate-slide-up">
            <div className="px-6 py-4 border-b border-slate-200"><h2 className="text-lg font-semibold">{editing ? 'Edit' : 'New'} Outlet</h2></div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Code</label><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="input font-mono" /></div>
                <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Type</label><select value={form.outlet_type} onChange={(e) => setForm({ ...form, outlet_type: e.target.value })} className="input"><option value="restaurant">Restaurant</option><option value="retail_shop">Retail Shop</option></select></div>
                <div><label className="label">Contact</label><input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} className="input" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Active</label><select value={form.is_active ? 'true' : 'false'} onChange={(e) => setForm({ ...form, is_active: e.target.value === 'true' })} className="input"><option value="true">Active</option><option value="false">Inactive</option></select></div>
              </div>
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
              <tr><th className="table-header px-4 py-3">Code</th><th className="table-header px-4 py-3">Name</th><th className="table-header px-4 py-3">Type</th><th className="table-header px-4 py-3">Contact</th><th className="table-header px-4 py-3">Status</th><th className="table-header px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs font-medium">{o.code}</td>
                  <td className="px-4 py-3 font-medium">{o.name}</td>
                  <td className="px-4 py-3"><span className="text-xs capitalize">{o.outlet_type.replace('_', ' ')}</span></td>
                  <td className="px-4 py-3 text-slate-600">{o.contact || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3">{o.is_active ? <span className="badge-green">Active</span> : <span className="badge-slate">Inactive</span>}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => { setEditing(o); setForm({ code: o.code, name: o.name, outlet_type: o.outlet_type, address: o.address, contact: o.contact, is_active: o.is_active }); setShowForm(true) }} className="btn-ghost p-1.5"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => deleteMutation.mutate(o.id)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
              {(!data?.results || data.results.length === 0) && (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-400"><Store className="h-8 w-8 mx-auto mb-2 opacity-50" /><p>No outlets yet</p></td></tr>
              )}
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

- [ ] **Step 3: Commit**

```bash
cd C:\Users\Janak\Desktop\inventory
git add frontend/src/pages/Factories.tsx frontend/src/pages/Outlets.tsx
git commit -m "feat: add Factories and Outlets management pages"
```

---

### Task 8: Create frontend Transfers page

**File:**
- Create: `frontend/src/pages/Transfers.tsx`

- [ ] **Step 1: Create Transfers.tsx**

Create `C:\Users\Janak\Desktop\inventory\frontend\src\pages\Transfers.tsx`:
```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, ArrowRightLeft } from 'lucide-react'
import api from '../lib/api'
import type { Transfer, Warehouse, Factory } from '../types'

export default function Transfers() {
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ source_warehouse: '', destination_factory: '', notes: '' })
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['transfers', page],
    queryFn: async () => {
      const { data } = await api.get(`/transfers/?page=${page}`)
      return data as { count: number; results: Transfer[]; next: string | null; previous: string | null }
    },
  })

  const { data: warehouses } = useQuery({
    queryKey: ['warehouses-list'],
    queryFn: async () => {
      const { data } = await api.get('/warehouses/?page_size=100')
      return data as { results: Warehouse[] }
    },
  })

  const { data: factories } = useQuery({
    queryKey: ['factories-list'],
    queryFn: async () => {
      const { data } = await api.get('/factories/?page_size=100')
      return data as { results: Factory[] }
    },
  })

  const mutation = useMutation({
    mutationFn: async () => {
      await api.post('/transfers/', {
        source_warehouse: Number(form.source_warehouse),
        destination_factory: Number(form.destination_factory),
        notes: form.notes,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transfers'] })
      setShowForm(false); setForm({ source_warehouse: '', destination_factory: '', notes: '' })
    },
  })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Transfers</h1>
          <p className="text-sm text-slate-500 mt-0.5">Move inventory to factories</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="h-4 w-4" /> New Transfer</button>
      </div>
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-md animate-slide-up">
            <div className="px-6 py-4 border-b border-slate-200"><h2 className="text-lg font-semibold">New Transfer</h2></div>
            <div className="p-6 space-y-4">
              <div><label className="label">Source Warehouse</label><select value={form.source_warehouse} onChange={(e) => setForm({ ...form, source_warehouse: e.target.value })} className="input"><option value="">Select...</option>{warehouses?.results.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
              <div><label className="label">Destination Factory</label><select value={form.destination_factory} onChange={(e) => setForm({ ...form, destination_factory: e.target.value })} className="input"><option value="">Select...</option>{factories?.results.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></div>
              <div><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input" rows={2} /></div>
            </div>
            <div className="px-6 py-4 border-t flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => mutation.mutate()} className="btn-primary">Create</button>
            </div>
          </div>
        </div>
      )}
      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr><th className="table-header px-4 py-3">Transfer #</th><th className="table-header px-4 py-3">From</th><th className="table-header px-4 py-3">To</th><th className="table-header px-4 py-3">Date</th><th className="table-header px-4 py-3">Notes</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-sm font-medium">{t.transfer_number}</td>
                  <td className="px-4 py-3 text-slate-600">{t.source_warehouse_name}</td>
                  <td className="px-4 py-3 text-slate-600">{t.destination_factory_name}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{new Date(t.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs max-w-[200px] truncate">{t.notes || <span className="text-slate-300">—</span>}</td>
                </tr>
              ))}
              {(!data?.results || data.results.length === 0) && (
                <tr><td colSpan={5} className="px-4 py-12 text-center text-slate-400"><ArrowRightLeft className="h-8 w-8 mx-auto mb-2 opacity-50" /><p>No transfers yet</p></td></tr>
              )}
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

- [ ] **Step 2: Commit**

```bash
cd C:\Users\Janak\Desktop\inventory
git add frontend/src/pages/Transfers.tsx
git commit -m "feat: add Transfers page for factory inventory movement"
```

---

### Task 9: Create frontend Challans page with workflow

**File:**
- Create: `frontend/src/pages/Challans.tsx`

- [ ] **Step 1: Create Challans.tsx**

Create `C:\Users\Janak\Desktop\inventory\frontend\src\pages\Challans.tsx`:
```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Send, CheckCircle, Truck, Package, XCircle, FileDown } from 'lucide-react'
import api from '../lib/api'
import type { Challan, Factory, Outlet } from '../types'

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'badge-yellow' },
  accepted: { label: 'Accepted', className: 'badge-blue' },
  dispatched: { label: 'Dispatched', className: 'badge-indigo' },
  delivered: { label: 'Delivered', className: 'badge-green' },
  disputed: { label: 'Disputed', className: 'badge-red' },
}

export default function Challans() {
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ factory: '', outlet: '', order_date: '', notes: '' })
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['challans', page],
    queryFn: async () => {
      const { data } = await api.get(`/challans/?page=${page}`)
      return data as { count: number; results: Challan[]; next: string | null; previous: string | null }
    },
  })

  const { data: factories } = useQuery({
    queryKey: ['factories-list'],
    queryFn: async () => {
      const { data } = await api.get('/factories/?page_size=100')
      return data as { results: Factory[] }
    },
  })

  const { data: outlets } = useQuery({
    queryKey: ['outlets-list'],
    queryFn: async () => {
      const { data } = await api.get('/outlets/?page_size=100')
      return data as { results: Outlet[] }
    },
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/challans/', {
        factory: Number(form.factory), outlet: Number(form.outlet),
        order_date: form.order_date, notes: form.notes,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challans'] })
      setShowForm(false); setForm({ factory: '', outlet: '', order_date: '', notes: '' })
    },
  })

  const workflowMutation = useMutation({
    mutationFn: async ({ id, action }: { id: number; action: string }) => {
      await api.post(`/challans/${id}/${action}/`)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['challans'] }),
  })

  const StatusBadge = ({ status }: { status: string }) => {
    const s = STATUS_MAP[status] || { label: status, className: 'badge-slate' }
    return <span className={s.className}>{s.label}</span>
  }

  const WorkflowButtons = ({ c }: { c: Challan }) => {
    const btns: { label: string; icon: React.ReactNode; action?: string; onClick?: () => void }[] = []
    if (c.status === 'pending') btns.push({ label: 'Accept', icon: <CheckCircle className="h-3.5 w-3.5" />, action: 'accept' })
    if (c.status === 'accepted') btns.push({ label: 'Dispatch', icon: <Truck className="h-3.5 w-3.5" />, action: 'dispatch' })
    if (c.status === 'dispatched') btns.push({ label: 'Receive', icon: <Package className="h-3.5 w-3.5" />, action: 'receive' })
    return (
      <div className="flex gap-1 justify-end">
        {btns.map((b) => (
          <button key={b.label} onClick={() => b.onClick?.() || workflowMutation.mutate({ id: c.id, action: b.action! })} className="btn-ghost p-1.5 text-xs flex items-center gap-1" title={b.label}>
            {b.icon} {b.label}
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Challans</h1>
          <p className="text-sm text-slate-500 mt-0.5">Outlet orders, dispatch, and delivery tracking</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary"><Plus className="h-4 w-4" /> New Challan</button>
      </div>
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content max-w-md animate-slide-up">
            <div className="px-6 py-4 border-b"><h2 className="text-lg font-semibold">New Challan</h2></div>
            <div className="p-6 space-y-4">
              <div><label className="label">Factory</label><select value={form.factory} onChange={(e) => setForm({ ...form, factory: e.target.value })} className="input"><option value="">Select...</option>{factories?.results.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></div>
              <div><label className="label">Outlet</label><select value={form.outlet} onChange={(e) => setForm({ ...form, outlet: e.target.value })} className="input"><option value="">Select...</option>{outlets?.results.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></div>
              <div><label className="label">Order Date</label><input type="date" value={form.order_date} onChange={(e) => setForm({ ...form, order_date: e.target.value })} className="input" /></div>
              <div><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input" rows={2} /></div>
            </div>
            <div className="px-6 py-4 border-t flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => createMutation.mutate()} className="btn-primary">Create</button>
            </div>
          </div>
        </div>
      )}
      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr><th className="table-header px-4 py-3">Challan #</th><th className="table-header px-4 py-3">Factory</th><th className="table-header px-4 py-3">Outlet</th><th className="table-header px-4 py-3">Date</th><th className="table-header px-4 py-3">Status</th><th className="table-header px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-sm font-medium">{c.challan_number}</td>
                  <td className="px-4 py-3 text-slate-700">{c.factory_name}</td>
                  <td className="px-4 py-3 text-slate-700">{c.outlet_name}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{c.order_date}</td>
                  <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                  <td className="px-4 py-3"><WorkflowButtons c={c} /></td>
                </tr>
              ))}
              {(!data?.results || data.results.length === 0) && (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-400"><Package className="h-8 w-8 mx-auto mb-2 opacity-50" /><p>No challans yet</p></td></tr>
              )}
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

- [ ] **Step 2: Commit**

```bash
cd C:\Users\Janak\Desktop\inventory
git add frontend/src/pages/Challans.tsx
git commit -m "feat: add Challans page with accept/dispatch workflow"
```

---

### Task 10: Create frontend Wastage page + update sidebar + routes

**Files:**
- Create: `frontend/src/pages/Wastage.tsx`
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Create Wastage.tsx**

Create `C:\Users\Janak\Desktop\inventory\frontend\src\pages\Wastage.tsx`:
```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Trash2 } from 'lucide-react'
import api from '../lib/api'
import type { Wastage } from '../types'

export default function Wastage() {
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['wastage', page],
    queryFn: async () => {
      const { data } = await api.get(`/wastage/?page=${page}`)
      return data as { count: number; results: Wastage[]; next: string | null; previous: string | null }
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/wastage/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wastage'] }),
  })

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Wastage</h1>
          <p className="text-sm text-slate-500 mt-0.5">Track production waste, damage, and losses</p>
        </div>
      </div>
      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr><th className="table-header px-4 py-3">Wastage #</th><th className="table-header px-4 py-3">Product</th><th className="table-header px-4 py-3">Factory</th><th className="table-header px-4 py-3">Qty</th><th className="table-header px-4 py-3">Reason</th><th className="table-header px-4 py-3">Date</th><th className="table-header px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs font-medium">{w.wastage_number}</td>
                  <td className="px-4 py-3 font-medium">{w.product_name}</td>
                  <td className="px-4 py-3 text-slate-600">{w.factory_name}</td>
                  <td className="px-4 py-3 font-medium text-red-600">{w.quantity}</td>
                  <td className="px-4 py-3"><span className="text-xs capitalize">{w.reason.replace('_', ' ')}</span></td>
                  <td className="px-4 py-3 text-xs text-slate-500">{w.date}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => deleteMutation.mutate(w.id)} className="btn-ghost p-1.5 text-red-500"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
              {(!data?.results || data.results.length === 0) && (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-400"><AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-50" /><p>No wastage records</p></td></tr>
              )}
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

- [ ] **Step 2: Update App.tsx**

Read `C:\Users\Janak\Desktop\inventory\frontend\src\App.tsx` first.

Add imports after existing ones:
```typescript
import Factories from './pages/Factories'
import Outlets from './pages/Outlets'
import Transfers from './pages/Transfers'
import Challans from './pages/Challans'
import WastagePage from './pages/Wastage'
```

Add routes after `/stock-movements`:
```typescript
          <Route path="/factories" element={<Factories />} />
          <Route path="/outlets" element={<Outlets />} />
          <Route path="/transfers" element={<Transfers />} />
          <Route path="/challans" element={<Challans />} />
          <Route path="/wastage" element={<WastagePage />} />
```

- [ ] **Step 3: Update Sidebar.tsx**

Read `C:\Users\Janak\Desktop\inventory\frontend\src\components\layout\Sidebar.tsx` first.

Import additional icons:
```typescript
import {
  LayoutDashboard, Package, Warehouse, Truck, ShoppingCart,
  ShoppingBag, Barcode, FileText, ArrowUpDown, Factory, Store,
  ArrowRightLeft, ClipboardList, AlertTriangle,
} from 'lucide-react'
```

Add links after `/stock-movements`:
```typescript
  { to: '/factories', label: 'Factories', icon: Factory },
  { to: '/outlets', label: 'Outlets', icon: Store },
  { to: '/transfers', label: 'Transfers', icon: ArrowRightLeft },
  { to: '/challans', label: 'Challans', icon: ClipboardList },
  { to: '/wastage', label: 'Wastage', icon: AlertTriangle },
```

- [ ] **Step 4: Commit**

```bash
cd C:\Users\Janak\Desktop\inventory
git add frontend/src/pages/Wastage.tsx frontend/src/App.tsx frontend/src/components/layout/Sidebar.tsx
git commit -m "feat: add Wastage page, update sidebar and routes for Phase 2"
```

---

### Task 11: Full test suite + build + push

- [ ] **Step 1: Run all backend tests**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
.\venv\Scripts\python manage.py test products factories transfer dispatch inventory suppliers purchases sales barcodes reports grn activity_log -v 2
```

Expected: All tests pass

- [ ] **Step 2: Fix any test failures**

- [ ] **Step 3: Build frontend**

```bash
cd C:\Users\Janak\Desktop\inventory\frontend
npm run build 2>&1
```

Expected: Build succeeds (TypeScript + Vite)

- [ ] **Step 4: Fix any TypeScript errors**

- [ ] **Step 5: Final commit and push**

```bash
cd C:\Users\Janak\Desktop\inventory
git add -A
git commit -m "feat: complete Phase 2 factory-outlet-transfer-dispatch-wastage"
git push
```
