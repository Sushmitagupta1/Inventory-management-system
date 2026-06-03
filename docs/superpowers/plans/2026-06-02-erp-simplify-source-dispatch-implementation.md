# ERP Simplification: Source-Based Dispatch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace complex Factory/Warehouse/Vendor/Purchase/GRN/Transfer system with simple Source → Dispatch → Outlet flow. Only Thol and Kitchen as production sources.

**Architecture:** Create new `sources` app with `Source` + `Outlet` models. Remove `factories`, `suppliers`, `purchases`, `sales`, `grn`, `transfer` apps. Remove `Warehouse` from `inventory`, link `Stock` directly to `Source`. Update all FKs in `dispatch` and `outlet_orders`.

**Tech Stack:** Django 5, DRF, SQLite (dev), React 18 + TypeScript + Vite

---

### Task 1: Create `sources` app with Source + Outlet models

**Files:**
- Create: `backend/sources/`
- Delete: `backend/factories/` (will remove references first)
- Modify: `backend/config/settings.py` (INSTALLED_APPS)
- Modify: `backend/config/urls.py` (API URLs)

- [ ] **Step 1: Create the `sources` app**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
.\venv\Scripts\python.exe manage.py startapp sources
```

- [ ] **Step 2: Write Source model** in `backend/sources/models.py`

```python
from django.db import models


class Source(models.Model):
    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=200)
    address = models.TextField(blank=True)
    manager_name = models.CharField(max_length=200, blank=True)
    contact = models.CharField(max_length=50, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Outlet(models.Model):
    OUTLET_TYPE_CHOICES = [
        ("restaurant", "Restaurant"),
        ("retail", "Retail Shop"),
        ("cafe", "Cafe"),
        ("other", "Other"),
    ]
    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=200)
    outlet_type = models.CharField(max_length=20, choices=OUTLET_TYPE_CHOICES, default="restaurant")
    address = models.TextField(blank=True)
    contact = models.CharField(max_length=50, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return f"{self.code} - {self.name}"
```

- [ ] **Step 3: Register in admin** at `backend/sources/admin.py`

```python
from django.contrib import admin
from .models import Source, Outlet


@admin.register(Source)
class SourceAdmin(admin.ModelAdmin):
    list_display = ["code", "name", "manager_name", "contact", "is_active"]
    list_filter = ["is_active"]
    search_fields = ["code", "name", "manager_name"]


@admin.register(Outlet)
class OutletAdmin(admin.ModelAdmin):
    list_display = ["code", "name", "outlet_type", "contact", "is_active"]
    list_filter = ["outlet_type", "is_active"]
    search_fields = ["code", "name"]
```

- [ ] **Step 4: Write serializers** at `backend/sources/serializers.py`

```python
from rest_framework import serializers
from .models import Source, Outlet


class SourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Source
        fields = "__all__"


class OutletSerializer(serializers.ModelSerializer):
    class Meta:
        model = Outlet
        fields = "__all__"
```

- [ ] **Step 5: Write views** at `backend/sources/views.py`

```python
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import Source, Outlet
from .serializers import SourceSerializer, OutletSerializer


class SourceViewSet(viewsets.ModelViewSet):
    queryset = Source.objects.all()
    serializer_class = SourceSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["code", "name", "manager_name"]
    filterset_fields = ["is_active"]


class OutletViewSet(viewsets.ModelViewSet):
    queryset = Outlet.objects.all()
    serializer_class = OutletSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["code", "name"]
    filterset_fields = ["outlet_type", "is_active"]
```

- [ ] **Step 6: Write URLs** at `backend/sources/urls.py`

```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"sources", views.SourceViewSet)
router.register(r"outlets", views.OutletViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
```

- [ ] **Step 7: Create migration**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
.\venv\Scripts\python.exe manage.py makemigrations sources
```

- [ ] **Step 8: Update config/settings.py** — add `"sources"` to INSTALLED_APPS, remove `"factories"`, `"suppliers"`, `"purchases"`, `"sales"`, `"grn"`, `"transfer"`

Edit `backend/config/settings.py` — change INSTALLED_APPS to:

```python
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "corsheaders",
    "django_filters",
    "products",
    "inventory",
    "barcodes",
    "activity_log",
    "reports",
    "sources",
    "dispatch",
    "outlet_orders",
    "outlet_profiles",
]
```

- [ ] **Step 9: Update config/urls.py** — replace `path("api/v1/", include("factories.urls"))` with `path("api/v1/", include("sources.urls"))`, remove old urls

Read `backend/config/urls.py` and rewrite:

```python
from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenRefreshView
from .views import CustomTokenObtainPairView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/token/", CustomTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/v1/", include("products.urls")),
    path("api/v1/", include("inventory.urls")),
    path("api/v1/", include("barcodes.urls")),
    path("api/v1/", include("activity_log.urls")),
    path("api/v1/", include("reports.urls")),
    path("api/v1/", include("sources.urls")),
    path("api/v1/", include("dispatch.urls")),
    path("api/v1/", include("outlet_orders.urls")),
    path("api/v1/", include("outlet_profiles.urls")),
]
```

- [ ] **Step 10: Delete old factories, suppliers, purchases, sales, grn, transfer apps**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
Remove-Item -Recurse -Force factories
Remove-Item -Recurse -Force suppliers
Remove-Item -Recurse -Force purchases
Remove-Item -Recurse -Force sales
Remove-Item -Recurse -Force grn
Remove-Item -Recurse -Force transfer
```

- [ ] **Step 11: Update Inventory models** — remove Warehouse, add Source FK

Edit `backend/inventory/models.py`:

```python
from django.conf import settings
from django.db import models


class Stock(models.Model):
    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="stock_items"
    )
    source = models.ForeignKey(
        "sources.Source", on_delete=models.CASCADE, related_name="stock_items"
    )
    quantity = models.IntegerField(default=0)
    reorder_level = models.IntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "stock"
        unique_together = ["product", "source"]
        ordering = ["product__name"]

    def __str__(self):
        return f"{self.product} @ {self.source.name}: {self.quantity}"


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
    source = models.ForeignKey(
        "sources.Source", on_delete=models.CASCADE, related_name="stock_batches"
    )
    batch_number = models.CharField(max_length=100, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    quantity = models.IntegerField(default=0)
    cost_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="available")
    received_date = models.DateField(auto_now_add=True)

    class Meta:
        ordering = ["-received_date"]
        unique_together = ["product", "source", "batch_number"]

    def __str__(self):
        return f"{self.product.name} batch {self.batch_number} @ {self.source.name}"


class StockMovement(models.Model):
    MOVEMENT_TYPES = [
        ("adjustment", "Adjustment"),
        ("dispatch", "Dispatch"),
        ("wastage", "Wastage"),
        ("return", "Return"),
    ]
    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="stock_movements"
    )
    source = models.ForeignKey(
        "sources.Source", on_delete=models.CASCADE, related_name="stock_movements"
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

- [ ] **Step 12: Update Inventory admin**

Edit `backend/inventory/admin.py`:

```python
from django.contrib import admin
from .models import Stock


@admin.register(Stock)
class StockAdmin(admin.ModelAdmin):
    list_display = ["product", "source", "quantity", "reorder_level"]
    list_filter = ["source"]
    search_fields = ["product__name", "product__sku"]
    autocomplete_fields = ["product", "source"]
```

- [ ] **Step 13: Update Inventory serializers**

Edit `backend/inventory/serializers.py`:

```python
from rest_framework import serializers
from .models import Stock, StockBatch, StockMovement


class StockSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    source_name = serializers.CharField(source="source.name", read_only=True)

    class Meta:
        model = Stock
        fields = [
            "id", "product", "product_name", "product_sku",
            "source", "source_name", "quantity",
            "reorder_level", "updated_at",
        ]


class StockAdjustSerializer(serializers.Serializer):
    quantity = serializers.IntegerField()
    reason = serializers.CharField(max_length=500, required=False)


class StockBatchSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    source_name = serializers.CharField(source="source.name", read_only=True)

    class Meta:
        model = StockBatch
        fields = ["id", "product", "product_name", "product_sku",
                   "source", "source_name", "batch_number",
                   "expiry_date", "quantity", "cost_price", "status", "received_date"]


class StockMovementSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    source_name = serializers.CharField(source="source.name", read_only=True)

    class Meta:
        model = StockMovement
        fields = ["id", "product", "product_name", "source", "source_name",
                   "batch", "movement_type", "quantity_change",
                   "reference_type", "reference_id", "notes", "created_by", "created_at"]
        read_only_fields = ["created_by", "created_at"]
```

- [ ] **Step 14: Update Inventory views**

Edit `backend/inventory/views.py`:

```python
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import F
from .models import Stock, StockBatch, StockMovement
from .serializers import StockSerializer, StockAdjustSerializer, StockBatchSerializer, StockMovementSerializer


class StockViewSet(viewsets.ModelViewSet):
    queryset = Stock.objects.select_related("product", "source").all()
    serializer_class = StockSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["source", "product"]

    @action(detail=False, methods=["get"])
    def alerts(self, request):
        threshold = request.query_params.get("reorder", "false").lower() == "true"
        if threshold:
            qs = self.get_queryset().filter(quantity__lte=F("reorder_level"))
        else:
            min_qty = int(request.query_params.get("min", "0"))
            qs = self.get_queryset().filter(quantity__lte=min_qty)
        page = self.paginate_queryset(qs)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)

    @action(detail=True, methods=["patch"])
    def adjust(self, request, pk=None):
        stock = self.get_object()
        serializer = StockAdjustSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        stock.quantity += serializer.validated_data["quantity"]
        stock.save()
        return Response(StockSerializer(stock).data, status=status.HTTP_200_OK)


class StockBatchViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = StockBatch.objects.select_related("product", "source").all()
    serializer_class = StockBatchSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["product", "source", "status"]
    search_fields = ["batch_number", "product__name"]


class StockMovementViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = StockMovement.objects.select_related("product", "source", "batch").all()
    serializer_class = StockMovementSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["product", "source", "movement_type"]
```

- [ ] **Step 15: Update Inventory URLs**

Edit `backend/inventory/urls.py`:

```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"stock", views.StockViewSet)
router.register(r"stock-batches", views.StockBatchViewSet)
router.register(r"stock-movements", views.StockMovementViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
```

- [ ] **Step 16: Update Dispatch models** — change factory FK to source FK

Edit `backend/dispatch/models.py`:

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
        ("cancelled", "Cancelled"),
    ]
    challan_number = models.CharField(max_length=100, unique=True)
    source = models.ForeignKey(
        "sources.Source", on_delete=models.CASCADE, related_name="challans"
    )
    outlet = models.ForeignKey(
        "sources.Outlet", on_delete=models.CASCADE, related_name="challans"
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
    outlet_order = models.ForeignKey(
        "outlet_orders.OutletOrder", on_delete=models.SET_NULL, null=True, blank=True, related_name="challans"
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
    source = models.ForeignKey(
        "sources.Source", on_delete=models.CASCADE, related_name="wastage_records"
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

- [ ] **Step 17: Update Dispatch serializers**

Edit `backend/dispatch/serializers.py` — replace `factory`/`factory_name` with `source`/`source_name`:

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
    source_name = serializers.CharField(source="source.name", read_only=True)
    outlet_name = serializers.CharField(source="outlet.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.username", read_only=True)

    class Meta:
        model = Challan
        fields = ["id", "challan_number", "source", "source_name",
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
    source_name = serializers.CharField(source="source.name", read_only=True)

    class Meta:
        model = Wastage
        fields = ["id", "wastage_number", "source", "source_name",
                   "product", "product_name", "quantity", "reason",
                   "date", "notes", "approved_by", "created_at"]
        read_only_fields = ["wastage_number", "created_at"]
```

- [ ] **Step 18: Update Dispatch admin**

Edit `backend/dispatch/admin.py`:

```python
from django.contrib import admin
from .models import Challan, ChallanItem, Wastage


class ChallanItemInline(admin.TabularInline):
    model = ChallanItem
    extra = 1


@admin.register(Challan)
class ChallanAdmin(admin.ModelAdmin):
    list_display = ["challan_number", "source", "outlet", "status", "order_date"]
    list_filter = ["status", "source"]
    inlines = [ChallanItemInline]


@admin.register(Wastage)
class WastageAdmin(admin.ModelAdmin):
    list_display = ["wastage_number", "product", "quantity", "reason", "source", "date"]
    list_filter = ["reason", "source"]
```

- [ ] **Step 19: Update Dispatch views** — replace Warehouse stock lookup with Source lookup

Edit `backend/dispatch/views.py`:

```python
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.utils import timezone
from .models import Challan, ChallanItem, Wastage
from .serializers import ChallanSerializer, ChallanItemSerializer, WastageSerializer
from inventory.models import Stock, StockMovement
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
        "items__product", "source", "outlet"
    ).all()
    serializer_class = ChallanSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["challan_number", "outlet__name", "source__name"]
    filterset_fields = ["status", "source"]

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
                    s = Stock.objects.get(product=item.product, source=challan.source)
                    s.quantity -= item.dispatched_quantity
                    s.save()
                    StockMovement.objects.create(
                        product=item.product,
                        source=challan.source,
                        movement_type="dispatch",
                        quantity_change=-item.dispatched_quantity,
                        reference_type="challan",
                        reference_id=challan.id,
                        created_by=request.user,
                    )
                except (Stock.DoesNotExist):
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
            if challan.outlet_order:
                challan.outlet_order.status = "delivered"
                challan.outlet_order.save()
        log_action(request.user, "receive", challan)
        return Response(ChallanSerializer(challan).data)


class WastageViewSet(viewsets.ModelViewSet):
    queryset = Wastage.objects.select_related("product", "source").all()
    serializer_class = WastageSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["source", "reason", "product"]
    search_fields = ["wastage_number", "product__name"]

    def perform_create(self, serializer):
        wastage = serializer.save()
        try:
            s = Stock.objects.get(product=wastage.product, source=wastage.source)
            s.quantity -= wastage.quantity
            s.save()
            StockMovement.objects.create(
                product=wastage.product,
                source=wastage.source,
                movement_type="wastage",
                quantity_change=-wastage.quantity,
                reference_type="wastage",
                reference_id=wastage.id,
                notes=wastage.reason,
                created_by=self.request.user,
            )
        except (Stock.DoesNotExist):
            pass
        log_action(self.request.user, "create", wastage)
```

- [ ] **Step 20: Update OutletOrder model** — change factory FK to source FK

Edit `backend/outlet_orders/models.py`:

```python
from django.db import models
from django.conf import settings


class OutletOrder(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("accepted", "Accepted"),
        ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
    ]
    order_number = models.CharField(max_length=100, unique=True)
    source = models.ForeignKey(
        "sources.Source", on_delete=models.CASCADE, related_name="outlet_orders"
    )
    outlet = models.ForeignKey(
        "sources.Outlet", on_delete=models.CASCADE, related_name="outlet_orders"
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.order_number} ({self.outlet.name})"

    def save(self, *args, **kwargs):
        if not self.order_number:
            from datetime import date
            prefix = f"OO-{date.today().strftime('%Y%m')}-"
            last = OutletOrder.objects.filter(order_number__startswith=prefix).count() + 1
            self.order_number = f"{prefix}{last:04d}"
        super().save(*args, **kwargs)


class OutletOrderItem(models.Model):
    outlet_order = models.ForeignKey(
        OutletOrder, on_delete=models.CASCADE, related_name="items"
    )
    product = models.ForeignKey("products.Product", on_delete=models.CASCADE)
    quantity = models.IntegerField()
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)

    def __str__(self):
        return f"{self.product.name} x {self.quantity}"
```

- [ ] **Step 21: Update OutletOrder serializers** — replace factory with source

Edit `backend/outlet_orders/serializers.py`:

```python
from rest_framework import serializers
from .models import OutletOrder, OutletOrderItem


class OutletOrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = OutletOrderItem
        fields = ["id", "product", "product_name", "quantity", "unit_price"]


class OutletOrderSerializer(serializers.ModelSerializer):
    items = OutletOrderItemSerializer(many=True, required=False)
    source_name = serializers.CharField(source="source.name", read_only=True)
    outlet_name = serializers.CharField(source="outlet.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.username", read_only=True)

    class Meta:
        model = OutletOrder
        fields = ["id", "order_number", "source", "source_name",
                   "outlet", "outlet_name", "status", "notes",
                   "created_by", "created_by_name", "created_at", "updated_at", "items"]
        read_only_fields = ["order_number", "status", "created_by", "created_at", "updated_at"]

    def create(self, validated_data):
        items_data = validated_data.pop("items", [])
        order = OutletOrder.objects.create(**validated_data)
        for item_data in items_data:
            OutletOrderItem.objects.create(outlet_order=order, **item_data)
        return order
```

- [ ] **Step 22: Update OutletOrder admin** — replace factory with source

Edit `backend/outlet_orders/admin.py`:

```python
from django.contrib import admin
from .models import OutletOrder, OutletOrderItem


class OutletOrderItemInline(admin.TabularInline):
    model = OutletOrderItem
    extra = 1


@admin.register(OutletOrder)
class OutletOrderAdmin(admin.ModelAdmin):
    list_display = ["order_number", "outlet", "source", "status", "created_at"]
    list_filter = ["status", "source"]
    inlines = [OutletOrderItemInline]
```

- [ ] **Step 23: Update OutletOrder views** — replace factory with source

Edit `backend/outlet_orders/views.py` — replace all `factory` references with `source`:

```python
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
from django.db import transaction
from .models import OutletOrder, OutletOrderItem
from .serializers import OutletOrderSerializer
from dispatch.models import Challan, ChallanItem
from activity_log.utils import log_action


class OutletOrderViewSet(viewsets.ModelViewSet):
    queryset = OutletOrder.objects.prefetch_related(
        "items__product", "source", "outlet"
    ).all()
    serializer_class = OutletOrderSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["order_number", "outlet__name", "source__name"]
    filterset_fields = ["status", "source"]

    def perform_create(self, serializer):
        order = serializer.save(created_by=self.request.user, status="pending")
        log_action(self.request.user, "create", order)

    def perform_destroy(self, instance):
        if instance.status != "pending":
            raise ValidationError("Only pending orders can be deleted")
        instance.delete()

    @action(detail=True, methods=["post"])
    def accept(self, request, pk=None):
        order = self.get_object()

        existing_challan = Challan.objects.filter(outlet_order=order).first()
        if existing_challan:
            return Response(
                {"message": "Challan already exists", "challan_id": existing_challan.id},
                status=status.HTTP_200_OK,
            )

        if order.status != "pending":
            return Response(
                {"error": "Only pending orders can be accepted"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            order.status = "accepted"
            order.save()

            challan = Challan.objects.create(
                source=order.source,
                outlet=order.outlet,
                order_date=order.created_at.date(),
                status="accepted",
                notes=order.notes,
                created_by=request.user,
                outlet_order=order,
            )
            for item in order.items.all():
                ChallanItem.objects.create(
                    challan=challan,
                    product=item.product,
                    ordered_quantity=item.quantity,
                    unit_price=item.unit_price,
                )

        log_action(request.user, "accept", order)
        return Response(OutletOrderSerializer(order).data)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.status not in ("pending", "accepted"):
            return Response(
                {"error": "Only pending or accepted orders can be cancelled"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            order.status = "cancelled"
            order.save()

            challan = Challan.objects.filter(outlet_order=order).first()
            if challan and challan.status in ("pending", "accepted"):
                challan.status = "cancelled"
                challan.save()

        log_action(request.user, "cancel", order)
        return Response(OutletOrderSerializer(order).data)
```

- [ ] **Step 24: Update OutletProfile to reference sources.Outlet**

Edit `backend/outlet_profiles/models.py`:

```python
from django.db import models
from django.conf import settings


class OutletProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="outlet_profile",
    )
    outlet = models.ForeignKey(
        "sources.Outlet", on_delete=models.CASCADE, related_name="outlet_profiles"
    )

    def __str__(self):
        return f"{self.user.username} -> {self.outlet.name}"
```

- [ ] **Step 25: Update portal views** (`backend/outlet_profiles/views.py`) — replace factory references

Read the portal views and update any `factory` references to `source`. The portal likely filters OutletOrders by the user's outlet.

```bash
cd C:\Users\Janak\Desktop\inventory\backend
.\venv\Scripts\python.exe -c "
import re
files = ['outlet_profiles/views.py', 'outlet_profiles/serializers.py']
for f in files:
    content = open(f).read()
    if 'factory' in content.lower() and 'manuf' not in content.lower():
        print(f'{f} contains factory references - needs review')
        for i, line in enumerate(content.split(chr(10)), 1):
            if 'factory' in line.lower():
                print(f'  Line {i}: {line}')
"
```

- [ ] **Step 26: Update portal invoice template** (`backend/outlet_profiles/templates/`)

Check if the invoice template references `factory`. If so, update to `source`.

- [ ] **Step 27: Delete old migrations** — since models changed completely

```bash
cd C:\Users\Janak\Desktop\inventory\backend
Remove-Item -Recurse -Force inventory\migrations\ -Include *.py -Exclude __init__.py
Remove-Item -Recurse -Force dispatch\migrations\ -Include *.py -Exclude __init__.py
Remove-Item -Recurse -Force outlet_orders\migrations\ -Include *.py -Exclude __init__.py
Remove-Item -Recurse -Force outlet_profiles\migrations\ -Include *.py -Exclude __init__.py
Remove-Item -Recurse -Force sources\migrations\ -Include *.py -Exclude __init__.py
```

- [ ] **Step 28: Delete and recreate database**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
Remove-Item -Force db.sqlite3 -ErrorAction SilentlyContinue
.\venv\Scripts\python.exe manage.py makemigrations
.\venv\Scripts\python.exe manage.py migrate
```

- [ ] **Step 29: Create admin user and seed data**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
.\venv\Scripts\python.exe manage.py shell -c "
from django.contrib.auth.models import User
User.objects.create_superuser('admin', '', 'admin123')
from sources.models import Source, Outlet
Source.objects.create(code='THOL', name='Thol')
Source.objects.create(code='KITCHEN', name='Kitchen')
Outlet.objects.create(code='SBR', name='SBR Restaurant')
print('Seeded: admin/admin123, Thol, Kitchen, SBR Restaurant')
"
```

- [ ] **Step 30: Verify backend works**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
.\venv\Scripts\python.exe manage.py check
echo "Backend check passed"
```

- [ ] **Step 31: Update tests** — fix all test references from factory to source

Update `backend/inventory/tests.py`:

```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from sources.models import Source
from .models import Stock


class StockModelTest(TestCase):
    def setUp(self):
        self.product = Product.objects.create(name="Widget", sku="W-001", price=5.00)
        self.source = Source.objects.create(code="THOL", name="Thol")

    def test_stock_creation(self):
        stock = Stock.objects.create(
            product=self.product, source=self.source, quantity=100, reorder_level=10
        )
        self.assertEqual(str(stock), "Widget (W-001) @ Thol: 100")

    def test_low_stock_alert(self):
        Stock.objects.create(
            product=self.product, source=self.source, quantity=5, reorder_level=10
        )
        low = Stock.objects.filter(quantity__lte=10)
        self.assertEqual(low.count(), 1)


class StockAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.product = Product.objects.create(name="Widget", sku="W-001", price=5.00)
        self.source = Source.objects.create(code="THOL", name="Thol")

    def test_stock_adjust(self):
        stock = Stock.objects.create(product=self.product, source=self.source, quantity=10)
        response = self.client.patch(
            f"/api/v1/stock/{stock.id}/adjust/",
            {"quantity": 5, "reason": "Received shipment"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        stock.refresh_from_db()
        self.assertEqual(stock.quantity, 15)


class StockBatchTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.product = Product.objects.create(name="Widget", sku="W-001", price=5.00)
        self.source = Source.objects.create(code="THOL", name="Thol")

    def test_list_batches(self):
        response = self.client.get("/api/v1/stock-batches/")
        self.assertEqual(response.status_code, 200)
```

Update `backend/dispatch/tests.py`:

```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from sources.models import Source, Outlet
from .models import Challan, Wastage


class ChallanAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.source = Source.objects.create(code="THOL", name="Thol")
        self.outlet = Outlet.objects.create(code="CGR", name="CG Road")
        self.product = Product.objects.create(name="Cake", sku="CK-001", price=100.00)

    def test_create_challan(self):
        data = {
            "source": self.source.id,
            "outlet": self.outlet.id,
            "order_date": "2026-06-01",
        }
        response = self.client.post("/api/v1/challans/", data, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertIn("challan_number", response.data)

    def test_challan_workflow(self):
        c = Challan.objects.create(
            source=self.source, outlet=self.outlet, order_date="2026-06-01", status="pending"
        )
        r = self.client.post(f"/api/v1/challans/{c.id}/accept/")
        self.assertEqual(r.status_code, 200)
        c.refresh_from_db()
        self.assertEqual(c.status, "accepted")


class WastageAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.source = Source.objects.create(code="THOL", name="Thol")
        self.product = Product.objects.create(name="Bread", sku="BR-001", price=20.00)

    def test_create_wastage(self):
        data = {
            "source": self.source.id,
            "product": self.product.id,
            "quantity": 5,
            "reason": "damage",
        }
        response = self.client.post("/api/v1/wastage/", data, format="json")
        self.assertEqual(response.status_code, 201)
```

Update `backend/outlet_orders/tests.py`:

```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from sources.models import Source, Outlet
from dispatch.models import Challan
from .models import OutletOrder


class OutletOrderAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.source = Source.objects.create(code="THOL", name="Thol")
        self.outlet = Outlet.objects.create(code="CGR", name="CG Road")
        self.product = Product.objects.create(name="Cake", sku="CK-001", price=100.00)

    def test_create_order(self):
        data = {
            "source": self.source.id,
            "outlet": self.outlet.id,
            "items": [{"product": self.product.id, "quantity": 10, "unit_price": "50.00"}],
        }
        response = self.client.post("/api/v1/outlet-orders/", data, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertIn("order_number", response.data)
        self.assertEqual(response.data["status"], "pending")

    def test_accept_creates_challan(self):
        order = OutletOrder.objects.create(
            source=self.source, outlet=self.outlet, status="pending"
        )
        response = self.client.post(f"/api/v1/outlet-orders/{order.id}/accept/")
        self.assertEqual(response.status_code, 200)
        order.refresh_from_db()
        self.assertEqual(order.status, "accepted")
        self.assertTrue(Challan.objects.filter(outlet_order=order).exists())

    def test_accept_is_idempotent(self):
        order = OutletOrder.objects.create(
            source=self.source, outlet=self.outlet, status="pending"
        )
        self.client.post(f"/api/v1/outlet-orders/{order.id}/accept/")
        r2 = self.client.post(f"/api/v1/outlet-orders/{order.id}/accept/")
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(Challan.objects.filter(outlet_order=order).count(), 1)

    def test_cancel_cascades_to_challan(self):
        order = OutletOrder.objects.create(
            source=self.source, outlet=self.outlet, status="accepted"
        )
        challan = Challan.objects.create(
            source=self.source, outlet=self.outlet, order_date="2026-06-01",
            status="accepted", outlet_order=order,
        )
        response = self.client.post(f"/api/v1/outlet-orders/{order.id}/cancel/")
        self.assertEqual(response.status_code, 200)
        order.refresh_from_db()
        self.assertEqual(order.status, "cancelled")
        challan.refresh_from_db()
        self.assertEqual(challan.status, "cancelled")

    def test_cannot_accept_non_pending(self):
        order = OutletOrder.objects.create(
            source=self.source, outlet=self.outlet, status="delivered"
        )
        response = self.client.post(f"/api/v1/outlet-orders/{order.id}/accept/")
        self.assertEqual(response.status_code, 400)
```

- [ ] **Step 32: Run all tests**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
.\venv\Scripts\python.exe manage.py test products inventory sources dispatch outlet_orders outlet_profiles -v 2
```

Expected: All tests pass.

- [ ] **Step 33: Check for remaining old references**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
Get-ChildItem -Recurse -Include "*.py" | Select-String -Pattern "(?<!source)factories|warehouses|PurchaseOrder|GRN|Supplier|SalesOrder|Transfer" | Select-Object -Unique Path
```

Check that no old app references remain in code.

### Task 2: Update Frontend

**Files:**
- Modify: `frontend/src/components/layout/AppShell.tsx`
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/pages/Dashboard.tsx`
- Modify: `frontend/src/pages/Stock.tsx`
- Delete: frontend pages for removed apps (Vendors, Purchases, GRN, Sales, Transfers, Warehouses)

- [ ] **Step 1: Update AppShell sidebar** — remove Suppliers, Purchases, GRN, Sales, Transfers, Warehouses; rename Factories → Sources

Read and edit `frontend/src/components/layout/AppShell.tsx`. Remove these nav items:
- Vendors/Suppliers
- Purchases
- GRN
- Sales
- Transfers
- Warehouses (if present)

Rename "Factories" to "Sources".

The sidebar should show:
- Dashboard
- Products
- Categories
- Sources (was Factories)
- Outlets
- Stock (shows Source instead of Warehouse)
- Outlet Orders
- Challans
- Barcodes
- Reports
- Activity Log

- [ ] **Step 2: Update App.tsx routes** — remove deleted page routes

Edit `frontend/src/App.tsx` — remove imports and routes for:
- `Vendors` (suppliers)
- `Purchases`
- `GRNList`
- `Sales`
- `Transfers`
- `Warehouses` (if it was a separate route)
- `StockBatches` (optional, keep if still needed)
- `StockMovements` (optional, keep if still needed)

- [ ] **Step 3: Update Stock page** — replace warehouse references with source

Read and edit `frontend/src/pages/Stock.tsx` — change any `warehouse` field to `source`, `warehouse_name` to `source_name`.

- [ ] **Step 4: Delete removed frontend pages**

```bash
cd C:\Users\Janak\Desktop\inventory\frontend
Remove-Item -Force src/pages/Vendors.tsx -ErrorAction SilentlyContinue
Remove-Item -Force src/pages/Purchases.tsx -ErrorAction SilentlyContinue
Remove-Item -Force src/pages/GRNList.tsx -ErrorAction SilentlyContinue
Remove-Item -Force src/pages/Sales.tsx -ErrorAction SilentlyContinue
Remove-Item -Force src/pages/Transfers.tsx -ErrorAction SilentlyContinue
Remove-Item -Force src/pages/Warehouses.tsx -ErrorAction SilentlyContinue
```

- [ ] **Step 5: Update API field references** — check for `warehouse` in frontend API calls

```bash
cd C:\Users\Janak\Desktop\inventory\frontend
Get-ChildItem -Recurse -Include "*.tsx","*.ts" | Select-String -Pattern "\bwarehouse\b" | Select-Object -Unique Path
```

If the Stock page components reference `warehouse` in API response fields, update to `source`. The serializer now returns `source` and `source_name` instead of `warehouse` and `warehouse_name`.

- [ ] **Step 6: Build frontend to verify**

```bash
cd C:\Users\Janak\Desktop\inventory\frontend
npm run build
```

Expected: Build succeeds with no errors.

- [ ] **Step 7: Create outlet user for testing**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
.\venv\Scripts\python.exe manage.py shell -c "
from django.contrib.auth.models import User
from sources.models import Outlet
from outlet_profiles.models import OutletProfile
u = User.objects.create_user(username='outlet1', password='outlet123', is_active=True)
o = Outlet.objects.first()
if o:
    OutletProfile.objects.create(user=u, outlet=o)
    print(f'Created outlet1/outlet123 linked to {o.name}')
"
```

- [ ] **Step 8: Commit all changes**

```bash
cd C:\Users\Janak\Desktop\inventory
git add -A
git status
git commit -m "refactor: simplify to source-based dispatch (remove factories/warehouses/purchases/vendors/grn/sales/transfer)"
```

### Task 3: Final Verification

- [ ] **Step 1: Start backend and verify admin**

```bash
cd C:\Users\Janak\Desktop\inventory\backend
.\venv\Scripts\python.exe manage.py runserver
```

Visit `http://127.0.0.1:8000/admin/` and log in as `admin`/`admin123`. Verify:
- Sources section (not Factories)
- Products still work
- Outlets still work
- Stock page shows source column

- [ ] **Step 2: Start frontend and verify**

```bash
cd C:\Users\Janak\Desktop\inventory\frontend
npm run dev
```

Visit `http://localhost:5173` and log in as `admin`/`admin123`. Verify:
- Sidebar shows Sources (not Factories)
- No Vendors/Purchases/GRN/Sales/Transfers in sidebar
- Stock page works with source column
- Can create outlet order
- Log in as `outlet1`/`outlet123` and verify outlet dashboard still works
