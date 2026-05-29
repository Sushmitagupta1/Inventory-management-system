# Enterprise Inventory Management System — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full-stack enterprise inventory management system with Django REST API backend and shadcn/ui React frontend.

**Architecture:** Modular Django apps (products, inventory, suppliers, purchases, sales, barcode, reports) with DRF REST API consumed by a standalone Vite+React SPA. Django Admin used for internal staff. JWT auth for API.

**Tech Stack:** Django 5, DRF, PostgreSQL, React 18, TypeScript, Vite, TanStack Query, TanStack Table, shadcn/ui, Tailwind, python-barcode, qrcode, reportlab, openpyxl

---

### Task 1: Django project scaffolding

**Files:**
- Create: `backend/requirements.txt`
- Create: `backend/manage.py`
- Create: `backend/config/__init__.py`
- Create: `backend/config/settings.py`
- Create: `backend/config/urls.py`
- Create: `backend/config/wsgi.py`
- Create: `backend/config/asgi.py`

- [ ] **Step 1: Create directory structure**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\config" -Force
```

- [ ] **Step 2: Write requirements.txt**

```txt
Django>=5.0,<6.0
djangorestframework>=3.15,<4.0
djangorestframework-simplejwt>=5.3,<6.0
django-cors-headers>=4.3,<5.0
django-filter>=24.1,<25.0
psycopg2-binary>=2.9,<3.0
python-barcode>=0.15,<1.0
qrcode>=7.4,<8.0
Pillow>=10.0,<11.0
reportlab>=4.1,<5.0
openpyxl>=3.1,<4.0
gunicorn>=22.0,<23.0
python-dotenv>=1.0,<2.0
```

Path: `C:\Users\Janak\Desktop\inventory\backend\requirements.txt`

- [ ] **Step 3: Write manage.py**

```python
#!/usr/bin/env python
import os
import sys


def main():
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    from django.core.management import execute_from_command_line
    execute_from_command_line(sys.argv)


if __name__ == "__main__":
    main()
```

Path: `C:\Users\Janak\Desktop\inventory\backend\manage.py`

- [ ] **Step 4: Write config/__init__.py**

Empty file at `C:\Users\Janak\Desktop\inventory\backend\config\__init__.py`

- [ ] **Step 5: Write config/settings.py**

```python
import os
from pathlib import Path
from datetime import timedelta

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "dev-secret-key-change-in-production")
DEBUG = os.environ.get("DJANGO_DEBUG", "True").lower() == "true"
ALLOWED_HOSTS = os.environ.get("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Third-party
    "rest_framework",
    "corsheaders",
    "django_filters",
    # Local apps
    "products",
    "inventory",
    "suppliers",
    "purchases",
    "sales",
    "barcode",
    "reports",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": os.environ.get("DB_NAME", "inventory"),
        "USER": os.environ.get("DB_USER", "postgres"),
        "PASSWORD": os.environ.get("DB_PASSWORD", "postgres"),
        "HOST": os.environ.get("DB_HOST", "localhost"),
        "PORT": os.environ.get("DB_PORT", "5432"),
    }
}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# CORS
CORS_ALLOWED_ORIGINS = os.environ.get(
    "CORS_ALLOWED_ORIGINS", "http://localhost:5173"
).split(",")

# DRF
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
        "rest_framework.authentication.SessionAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),
    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 25,
}

# JWT
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(hours=4),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=1),
}
```

Path: `C:\Users\Janak\Desktop\inventory\backend\config\settings.py`

- [ ] **Step 6: Write config/urls.py**

```python
from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/v1/", include("products.urls")),
    path("api/v1/", include("inventory.urls")),
    path("api/v1/", include("suppliers.urls")),
    path("api/v1/", include("purchases.urls")),
    path("api/v1/", include("sales.urls")),
    path("api/v1/", include("barcode.urls")),
    path("api/v1/", include("reports.urls")),
]
```

Path: `C:\Users\Janak\Desktop\inventory\backend\config\urls.py`

- [ ] **Step 7: Write config/wsgi.py**

```python
import os
from django.core.wsgi import get_wsgi_application
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
application = get_wsgi_application()
```

Path: `C:\Users\Janak\Desktop\inventory\backend\config\wsgi.py`

- [ ] **Step 8: Write config/asgi.py**

```python
import os
from django.core.asgi import get_asgi_application
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
application = get_asgi_application()
```

Path: `C:\Users\Janak\Desktop\inventory\backend\config\asgi.py`

---

### Task 2: Products app (models, admin, serializers, views)

**Files:**
- Create: `backend/products/__init__.py`
- Create: `backend/products/models.py`
- Create: `backend/products/admin.py`
- Create: `backend/products/serializers.py`
- Create: `backend/products/views.py`
- Create: `backend/products/urls.py`
- Create: `backend/products/tests.py`

- [ ] **Step 1: Create products app directory**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\products" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\products\__init__.py" -Force
```

- [ ] **Step 2: Write products/models.py**

```python
from django.db import models


class Category(models.Model):
    name = models.CharField(max_length=200)
    parent = models.ForeignKey(
        "self", on_delete=models.SET_NULL, null=True, blank=True, related_name="children"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "categories"
        ordering = ["name"]

    def __str__(self):
        return self.name


class Product(models.Model):
    name = models.CharField(max_length=200)
    sku = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    unit = models.CharField(max_length=50, default="pcs")
    price = models.DecimalField(max_digits=12, decimal_places=2)
    category = models.ForeignKey(
        Category, on_delete=models.SET_NULL, null=True, blank=True, related_name="products"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} ({self.sku})"
```

- [ ] **Step 3: Write products/admin.py**

```python
from django.contrib import admin
from .models import Category, Product


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "parent", "created_at"]
    list_filter = ["parent"]
    search_fields = ["name"]


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["name", "sku", "category", "unit", "price"]
    list_filter = ["category", "unit"]
    search_fields = ["name", "sku"]
    autocomplete_fields = ["category"]
```

- [ ] **Step 4: Write products/serializers.py**

```python
from rest_framework import serializers
from .models import Category, Product


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "parent", "created_at", "updated_at"]


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = Product
        fields = [
            "id", "name", "sku", "description", "unit", "price",
            "category", "category_name", "created_at", "updated_at",
        ]
```

- [ ] **Step 5: Write products/views.py**

```python
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import Category, Product
from .serializers import CategorySerializer, ProductSerializer


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["name"]


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.select_related("category").all()
    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["name", "sku"]
    filterset_fields = ["category"]
    ordering_fields = ["name", "price", "created_at"]
```

- [ ] **Step 6: Write products/urls.py**

```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"categories", views.CategoryViewSet)
router.register(r"products", views.ProductViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
```

- [ ] **Step 7: Write products/tests.py**

```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from .models import Category, Product


class ProductModelTest(TestCase):
    def test_product_creation(self):
        product = Product.objects.create(
            name="Test Widget", sku="WID-001", price=10.99
        )
        self.assertEqual(str(product), "Test Widget (WID-001)")

    def test_category_creation(self):
        parent = Category.objects.create(name="Electronics")
        child = Category.objects.create(name="Laptops", parent=parent)
        self.assertEqual(child.parent.name, "Electronics")


class ProductAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)

    def test_list_products(self):
        Product.objects.create(name="Widget", sku="W-001", price=5.00)
        response = self.client.get("/api/v1/products/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["results"]), 1)

    def test_create_product(self):
        data = {"name": "New Item", "sku": "NI-001", "price": "15.00"}
        response = self.client.post("/api/v1/products/", data)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Product.objects.count(), 1)
```

---

### Task 3: Inventory app (models, admin, serializers, views)

**Files:**
- Create: `backend/inventory/__init__.py`
- Create: `backend/inventory/models.py`
- Create: `backend/inventory/admin.py`
- Create: `backend/inventory/serializers.py`
- Create: `backend/inventory/views.py`
- Create: `backend/inventory/urls.py`
- Create: `backend/inventory/tests.py`

- [ ] **Step 1: Create inventory app directory**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\inventory" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\inventory\__init__.py" -Force
```

- [ ] **Step 2: Write inventory/models.py**

```python
from django.db import models


class Warehouse(models.Model):
    name = models.CharField(max_length=200)
    location = models.CharField(max_length=300, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Stock(models.Model):
    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="stock_items"
    )
    warehouse = models.ForeignKey(
        Warehouse, on_delete=models.CASCADE, related_name="stock_items"
    )
    quantity = models.IntegerField(default=0)
    reorder_level = models.IntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "stock"
        unique_together = ["product", "warehouse"]
        ordering = ["product__name"]

    def __str__(self):
        return f"{self.product.name} @ {self.warehouse.name}: {self.quantity}"
```

- [ ] **Step 3: Write inventory/admin.py**

```python
from django.contrib import admin
from .models import Warehouse, Stock


@admin.register(Warehouse)
class WarehouseAdmin(admin.ModelAdmin):
    list_display = ["name", "location", "created_at"]
    search_fields = ["name"]


@admin.register(Stock)
class StockAdmin(admin.ModelAdmin):
    list_display = ["product", "warehouse", "quantity", "reorder_level"]
    list_filter = ["warehouse"]
    search_fields = ["product__name", "product__sku"]
    autocomplete_fields = ["product", "warehouse"]
```

- [ ] **Step 4: Write inventory/serializers.py**

```python
from rest_framework import serializers
from .models import Warehouse, Stock


class WarehouseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Warehouse
        fields = ["id", "name", "location", "created_at"]


class StockSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    warehouse_name = serializers.CharField(source="warehouse.name", read_only=True)

    class Meta:
        model = Stock
        fields = [
            "id", "product", "product_name", "product_sku",
            "warehouse", "warehouse_name", "quantity",
            "reorder_level", "updated_at",
        ]


class StockAdjustSerializer(serializers.Serializer):
    quantity = serializers.IntegerField()
    reason = serializers.CharField(max_length=500, required=False)
```

- [ ] **Step 5: Write inventory/views.py**

```python
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import F, Q
from .models import Warehouse, Stock
from .serializers import WarehouseSerializer, StockSerializer, StockAdjustSerializer


class WarehouseViewSet(viewsets.ModelViewSet):
    queryset = Warehouse.objects.all()
    serializer_class = WarehouseSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["name"]


class StockViewSet(viewsets.ModelViewSet):
    queryset = Stock.objects.select_related("product", "warehouse").all()
    serializer_class = StockSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["warehouse", "product"]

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
```

- [ ] **Step 6: Write inventory/urls.py**

```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"warehouses", views.WarehouseViewSet)
router.register(r"stock", views.StockViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
```

- [ ] **Step 7: Write inventory/tests.py**

```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from .models import Warehouse, Stock


class StockModelTest(TestCase):
    def setUp(self):
        self.product = Product.objects.create(name="Widget", sku="W-001", price=5.00)
        self.warehouse = Warehouse.objects.create(name="Main", location="Floor 1")

    def test_stock_creation(self):
        stock = Stock.objects.create(
            product=self.product, warehouse=self.warehouse, quantity=100, reorder_level=10
        )
        self.assertEqual(str(stock), "Widget (W-001) @ Main: 100")

    def test_low_stock_alert(self):
        Stock.objects.create(
            product=self.product, warehouse=self.warehouse, quantity=5, reorder_level=10
        )
        low = Stock.objects.filter(quantity__lte=10)
        self.assertEqual(low.count(), 1)


class StockAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.product = Product.objects.create(name="Widget", sku="W-001", price=5.00)
        self.warehouse = Warehouse.objects.create(name="Main")

    def test_stock_adjust(self):
        stock = Stock.objects.create(product=self.product, warehouse=self.warehouse, quantity=10)
        response = self.client.patch(
            f"/api/v1/stock/{stock.id}/adjust/",
            {"quantity": 5, "reason": "Received shipment"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        stock.refresh_from_db()
        self.assertEqual(stock.quantity, 15)
```

---

### Task 4: Suppliers app

**Files:**
- Create: `backend/suppliers/__init__.py`
- Create: `backend/suppliers/models.py`
- Create: `backend/suppliers/admin.py`
- Create: `backend/suppliers/serializers.py`
- Create: `backend/suppliers/views.py`
- Create: `backend/suppliers/urls.py`
- Create: `backend/suppliers/tests.py`

- [ ] **Step 1: Create directory**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\suppliers" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\suppliers\__init__.py" -Force
```

- [ ] **Step 2: Write suppliers/models.py**

```python
from django.db import models


class Supplier(models.Model):
    name = models.CharField(max_length=200)
    contact_person = models.CharField(max_length=200, blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=50, blank=True)
    address = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name
```

- [ ] **Step 3: Write suppliers/admin.py**

```python
from django.contrib import admin
from .models import Supplier


@admin.register(Supplier)
class SupplierAdmin(admin.ModelAdmin):
    list_display = ["name", "contact_person", "email", "phone"]
    search_fields = ["name", "contact_person"]
```

- [ ] **Step 4: Write suppliers/serializers.py**

```python
from rest_framework import serializers
from .models import Supplier


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = ["id", "name", "contact_person", "email", "phone", "address", "created_at"]
```

- [ ] **Step 5: Write suppliers/views.py**

```python
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import Supplier
from .serializers import SupplierSerializer


class SupplierViewSet(viewsets.ModelViewSet):
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["name", "contact_person", "email"]
```

- [ ] **Step 6: Write suppliers/urls.py**

```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"suppliers", views.SupplierViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
```

- [ ] **Step 7: Write suppliers/tests.py**

```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from .models import Supplier


class SupplierAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)

    def test_create_supplier(self):
        data = {"name": "Acme Corp", "email": "acme@example.com"}
        response = self.client.post("/api/v1/suppliers/", data)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Supplier.objects.count(), 1)

    def test_list_suppliers(self):
        Supplier.objects.create(name="Beta Inc")
        response = self.client.get("/api/v1/suppliers/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["results"]), 1)
```

---

### Task 5: Purchases app

**Files:**
- Create: `backend/purchases/__init__.py`
- Create: `backend/purchases/models.py`
- Create: `backend/purchases/admin.py`
- Create: `backend/purchases/serializers.py`
- Create: `backend/purchases/views.py`
- Create: `backend/purchases/urls.py`
- Create: `backend/purchases/tests.py`

- [ ] **Step 1: Create directory**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\purchases" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\purchases\__init__.py" -Force
```

- [ ] **Step 2: Write purchases/models.py**

```python
from django.db import models
from django.conf import settings


class PurchaseOrder(models.Model):
    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("submitted", "Submitted"),
        ("received", "Received"),
        ("cancelled", "Cancelled"),
    ]
    po_number = models.CharField(max_length=100, unique=True)
    supplier = models.ForeignKey(
        "suppliers.Supplier", on_delete=models.CASCADE, related_name="purchase_orders"
    )
    order_date = models.DateField(auto_now_add=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="draft")
    total = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"PO-{self.po_number} ({self.supplier.name})"


class PurchaseOrderItem(models.Model):
    purchase_order = models.ForeignKey(
        PurchaseOrder, on_delete=models.CASCADE, related_name="items"
    )
    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="purchase_items"
    )
    quantity = models.IntegerField()
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)

    def __str__(self):
        return f"{self.product.name} x {self.quantity}"
```

- [ ] **Step 3: Write purchases/admin.py**

```python
from django.contrib import admin
from .models import PurchaseOrder, PurchaseOrderItem


class PurchaseOrderItemInline(admin.TabularInline):
    model = PurchaseOrderItem
    extra = 1


@admin.register(PurchaseOrder)
class PurchaseOrderAdmin(admin.ModelAdmin):
    list_display = ["po_number", "supplier", "order_date", "status", "total"]
    list_filter = ["status"]
    search_fields = ["po_number", "supplier__name"]
    inlines = [PurchaseOrderItemInline]
```

- [ ] **Step 4: Write purchases/serializers.py**

```python
from rest_framework import serializers
from .models import PurchaseOrder, PurchaseOrderItem


class PurchaseOrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = PurchaseOrderItem
        fields = ["id", "product", "product_name", "quantity", "unit_price"]


class PurchaseOrderSerializer(serializers.ModelSerializer):
    items = PurchaseOrderItemSerializer(many=True, read_only=True)
    supplier_name = serializers.CharField(source="supplier.name", read_only=True)

    class Meta:
        model = PurchaseOrder
        fields = [
            "id", "po_number", "supplier", "supplier_name",
            "order_date", "status", "total", "notes", "created_by", "created_at", "items",
        ]
        read_only_fields = ["po_number", "total", "created_by", "created_at"]
```

- [ ] **Step 5: Write purchases/views.py**

```python
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from .models import PurchaseOrder, PurchaseOrderItem
from .serializers import PurchaseOrderSerializer, PurchaseOrderItemSerializer
from inventory.models import Stock


class PurchaseOrderViewSet(viewsets.ModelViewSet):
    queryset = PurchaseOrder.objects.prefetch_related("items__product", "supplier").all()
    serializer_class = PurchaseOrderSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["po_number", "supplier__name"]
    filterset_fields = ["status"]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=["post"])
    def receive(self, request, pk=None):
        po = self.get_object()
        if po.status != "submitted":
            return Response(
                {"error": "Only submitted orders can be received"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        warehouse_id = request.data.get("warehouse_id")
        if not warehouse_id:
            return Response(
                {"error": "warehouse_id is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        with transaction.atomic():
            for item in po.items.all():
                stock, _ = Stock.objects.get_or_create(
                    product=item.product,
                    warehouse_id=warehouse_id,
                    defaults={"quantity": 0},
                )
                stock.quantity += item.quantity
                stock.save()
            po.status = "received"
            po.save()
        return Response(PurchaseOrderSerializer(po).data)


class PurchaseOrderItemViewSet(viewsets.ModelViewSet):
    queryset = PurchaseOrderItem.objects.select_related("product").all()
    serializer_class = PurchaseOrderItemSerializer
    permission_classes = [IsAuthenticated]
```

- [ ] **Step 6: Write purchases/urls.py**

```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"purchase-orders", views.PurchaseOrderViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
```

- [ ] **Step 7: Write purchases/tests.py**

```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from suppliers.models import Supplier
from inventory.models import Warehouse
from .models import PurchaseOrder, PurchaseOrderItem


class PurchaseAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.supplier = Supplier.objects.create(name="Acme")
        self.product = Product.objects.create(name="Widget", sku="W-001", price=10.00)
        self.warehouse = Warehouse.objects.create(name="Main")

    def test_create_po(self):
        data = {
            "supplier": self.supplier.id,
            "status": "draft",
        }
        response = self.client.post("/api/v1/purchase-orders/", data)
        self.assertEqual(response.status_code, 201)
        self.assertIn("po_number", response.data)
```

---

### Task 6: Sales app

**Files:**
- Create: `backend/sales/__init__.py`
- Create: `backend/sales/models.py`
- Create: `backend/sales/admin.py`
- Create: `backend/sales/serializers.py`
- Create: `backend/sales/views.py`
- Create: `backend/sales/urls.py`
- Create: `backend/sales/tests.py`

- [ ] **Step 1: Create directory**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\sales" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\sales\__init__.py" -Force
```

- [ ] **Step 2: Write sales/models.py**

```python
from django.db import models
from django.conf import settings


class SalesOrder(models.Model):
    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("confirmed", "Confirmed"),
        ("shipped", "Shipped"),
        ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
    ]
    so_number = models.CharField(max_length=100, unique=True)
    customer_name = models.CharField(max_length=200)
    customer_email = models.EmailField(blank=True)
    order_date = models.DateField(auto_now_add=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="draft")
    total = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"SO-{self.so_number} ({self.customer_name})"


class SalesOrderItem(models.Model):
    sales_order = models.ForeignKey(
        SalesOrder, on_delete=models.CASCADE, related_name="items"
    )
    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="sales_items"
    )
    quantity = models.IntegerField()
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)

    def __str__(self):
        return f"{self.product.name} x {self.quantity}"
```

- [ ] **Step 3: Write sales/admin.py**

```python
from django.contrib import admin
from .models import SalesOrder, SalesOrderItem


class SalesOrderItemInline(admin.TabularInline):
    model = SalesOrderItem
    extra = 1


@admin.register(SalesOrder)
class SalesOrderAdmin(admin.ModelAdmin):
    list_display = ["so_number", "customer_name", "order_date", "status", "total"]
    list_filter = ["status"]
    search_fields = ["so_number", "customer_name"]
    inlines = [SalesOrderItemInline]
```

- [ ] **Step 4: Write sales/serializers.py**

```python
from rest_framework import serializers
from .models import SalesOrder, SalesOrderItem


class SalesOrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = SalesOrderItem
        fields = ["id", "product", "product_name", "quantity", "unit_price"]


class SalesOrderSerializer(serializers.ModelSerializer):
    items = SalesOrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = SalesOrder
        fields = [
            "id", "so_number", "customer_name", "customer_email",
            "order_date", "status", "total", "notes",
            "created_by", "created_at", "items",
        ]
        read_only_fields = ["so_number", "total", "created_by", "created_at"]
```

- [ ] **Step 5: Write sales/views.py**

```python
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.db.models import F
from .models import SalesOrder, SalesOrderItem
from .serializers import SalesOrderSerializer
from inventory.models import Stock


class SalesOrderViewSet(viewsets.ModelViewSet):
    queryset = SalesOrder.objects.prefetch_related("items__product").all()
    serializer_class = SalesOrderSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["so_number", "customer_name"]
    filterset_fields = ["status"]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=["post"])
    def ship(self, request, pk=None):
        so = self.get_object()
        if so.status != "confirmed":
            return Response(
                {"error": "Only confirmed orders can be shipped"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        warehouse_id = request.data.get("warehouse_id")
        if not warehouse_id:
            return Response(
                {"error": "warehouse_id is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        with transaction.atomic():
            for item in so.items.all():
                stock = Stock.objects.filter(
                    product=item.product, warehouse_id=warehouse_id
                ).first()
                if not stock or stock.quantity < item.quantity:
                    return Response(
                        {"error": f"Insufficient stock for {item.product.name}"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                stock.quantity -= item.quantity
                stock.save()
            so.status = "shipped"
            so.save()
        return Response(SalesOrderSerializer(so).data)
```

- [ ] **Step 6: Write sales/urls.py**

```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"sales-orders", views.SalesOrderViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
```

- [ ] **Step 7: Write sales/tests.py**

```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from inventory.models import Warehouse, Stock
from .models import SalesOrder


class SalesAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.product = Product.objects.create(name="Widget", sku="W-001", price=10.00)
        self.warehouse = Warehouse.objects.create(name="Main")

    def test_create_so(self):
        data = {
            "customer_name": "Jane Doe",
            "customer_email": "jane@example.com",
            "status": "draft",
        }
        response = self.client.post("/api/v1/sales-orders/", data)
        self.assertEqual(response.status_code, 201)
        self.assertIn("so_number", response.data)
```

---

### Task 7: Barcode app

**Files:**
- Create: `backend/barcode/__init__.py`
- Create: `backend/barcode/models.py`
- Create: `backend/barcode/admin.py`
- Create: `backend/barcode/serializers.py`
- Create: `backend/barcode/views.py`
- Create: `backend/barcode/urls.py`
- Create: `backend/barcode/tests.py`

- [ ] **Step 1: Create directory**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\barcode" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\barcode\__init__.py" -Force
```

- [ ] **Step 2: Write barcode/models.py**

```python
import base64
from io import BytesIO
from django.db import models
import barcode
from barcode.writer import ImageWriter
import qrcode


class Barcode(models.Model):
    FORMAT_CHOICES = [("code128", "Code 128"), ("qr", "QR Code")]

    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="barcodes"
    )
    code = models.CharField(max_length=200, unique=True)
    format = models.CharField(max_length=20, choices=FORMAT_CHOICES, default="code128")
    image = models.TextField(blank=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.code} ({self.get_format_display()})"

    def generate_image(self):
        if self.format == "qr":
            qr = qrcode.QRCode(border=1, box_size=10)
            qr.add_data(self.code)
            img = qr.make_image(fill_color="black", back_color="white")
            buf = BytesIO()
            img.save(buf, format="PNG")
            self.image = base64.b64encode(buf.getvalue()).decode()
        else:
            code128 = barcode.get("code128", self.code, writer=ImageWriter())
            buf = BytesIO()
            code128.write(buf)
            self.image = base64.b64encode(buf.getvalue()).decode()

    def save(self, *args, **kwargs):
        if not self.image:
            self.generate_image()
        super().save(*args, **kwargs)
```

- [ ] **Step 3: Write barcode/admin.py**

```python
from django.contrib import admin
from .models import Barcode


@admin.register(Barcode)
class BarcodeAdmin(admin.ModelAdmin):
    list_display = ["code", "product", "format", "created_at"]
    search_fields = ["code", "product__name"]
    autocomplete_fields = ["product"]
```

- [ ] **Step 4: Write barcode/serializers.py**

```python
from rest_framework import serializers
from .models import Barcode


class BarcodeSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = Barcode
        fields = ["id", "product", "product_name", "code", "format", "image", "created_at"]
        read_only_fields = ["image"]
```

- [ ] **Step 5: Write barcode/views.py**

```python
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Barcode
from .serializers import BarcodeSerializer
from products.serializers import ProductSerializer


class BarcodeViewSet(viewsets.ModelViewSet):
    queryset = Barcode.objects.select_related("product").all()
    serializer_class = BarcodeSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["code"]

    @action(detail=False, methods=["get"], url_path="(?P<code>[^/.]+)/lookup")
    def lookup(self, request, code=None):
        try:
            barcode = Barcode.objects.select_related("product").get(code=code)
            return Response(ProductSerializer(barcode.product).data)
        except Barcode.DoesNotExist:
            return Response(
                {"error": "Barcode not found"},
                status=status.HTTP_404_NOT_FOUND,
            )
```

- [ ] **Step 6: Write barcode/urls.py**

```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"barcodes", views.BarcodeViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
```

- [ ] **Step 7: Write barcode/tests.py**

```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from .models import Barcode


class BarcodeAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.product = Product.objects.create(name="Widget", sku="W-001", price=5.00)

    def test_generate_barcode(self):
        data = {"product": self.product.id, "code": "123456789", "format": "code128"}
        response = self.client.post("/api/v1/barcodes/", data)
        self.assertEqual(response.status_code, 201)
        self.assertIn("image", response.data)

    def test_lookup_by_code(self):
        Barcode.objects.create(product=self.product, code="BARCODE-001")
        response = self.client.get("/api/v1/barcodes/BARCODE-001/lookup/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["name"], "Widget")
```

---

### Task 8: Reports app

**Files:**
- Create: `backend/reports/__init__.py`
- Create: `backend/reports/views.py`
- Create: `backend/reports/urls.py`
- Create: `backend/reports/tests.py`

- [ ] **Step 1: Create directory**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\reports" -Force
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\reports\__init__.py" -Force
```

- [ ] **Step 2: Write reports/views.py**

```python
import io
from datetime import date
from django.http import HttpResponse
from django.db.models import Sum, Count, F
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment
from inventory.models import Stock
from sales.models import SalesOrder
from purchases.models import PurchaseOrder


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def inventory_report(request):
    fmt = request.query_params.get("format", "pdf")
    warehouse_id = request.query_params.get("warehouse")
    category_id = request.query_params.get("category")

    qs = Stock.objects.select_related("product", "product__category", "warehouse").all()
    if warehouse_id:
        qs = qs.filter(warehouse_id=warehouse_id)
    if category_id:
        qs = qs.filter(product__category_id=category_id)

    if fmt == "xlsx":
        wb = Workbook()
        ws = wb.active
        ws.title = "Inventory Report"
        headers = ["Product", "SKU", "Category", "Warehouse", "Quantity", "Reorder Level"]
        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col, value=header)
            cell.font = Font(bold=True)
            cell.alignment = Alignment(horizontal="center")
        for row, stock in enumerate(qs, 2):
            ws.cell(row=row, column=1, value=stock.product.name)
            ws.cell(row=row, column=2, value=stock.product.sku)
            ws.cell(row=row, column=3, value=str(stock.product.category))
            ws.cell(row=row, column=4, value=stock.warehouse.name)
            ws.cell(row=row, column=5, value=stock.quantity)
            ws.cell(row=row, column=6, value=stock.reorder_level)
        response = HttpResponse(
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )
        response["Content-Disposition"] = f'attachment; filename="inventory-report-{date.today()}.xlsx"'
        wb.save(response)
        return response

    response = HttpResponse(content_type="application/pdf")
    response["Content-Disposition"] = f'attachment; filename="inventory-report-{date.today()}.pdf"'
    p = canvas.Canvas(response, pagesize=letter)
    p.setFont("Helvetica", 16)
    p.drawString(1 * inch, 10.5 * inch, "Inventory Report")
    p.setFont("Helvetica", 10)
    y = 10 * inch
    p.drawString(0.5 * inch, y, "Product")
    p.drawString(2.5 * inch, y, "SKU")
    p.drawString(4 * inch, y, "Warehouse")
    p.drawString(6 * inch, y, "Qty")
    p.drawString(7 * inch, y, "Reorder")
    y -= 0.3 * inch
    p.line(0.5 * inch, y, 7.5 * inch, y)
    y -= 0.2 * inch
    for stock in qs:
        p.drawString(0.5 * inch, y, stock.product.name[:30])
        p.drawString(2.5 * inch, y, stock.product.sku)
        p.drawString(4 * inch, y, stock.warehouse.name[:20])
        p.drawString(6 * inch, y, str(stock.quantity))
        p.drawString(7 * inch, y, str(stock.reorder_level))
        y -= 0.3 * inch
        if y < 1 * inch:
            p.showPage()
            p.setFont("Helvetica", 10)
            y = 10 * inch
    p.showPage()
    p.save()
    return response


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def sales_report(request):
    fmt = request.query_params.get("format", "pdf")
    date_from = request.query_params.get("date_from")
    date_to = request.query_params.get("date_to")

    qs = SalesOrder.objects.all()
    if date_from:
        qs = qs.filter(order_date__gte=date_from)
    if date_to:
        qs = qs.filter(order_date__lte=date_to)

    if fmt == "xlsx":
        wb = Workbook()
        ws = wb.active
        ws.title = "Sales Report"
        headers = ["SO#", "Customer", "Date", "Status", "Total"]
        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col, value=header)
            cell.font = Font(bold=True)
        for row, so in enumerate(qs, 2):
            ws.cell(row=row, column=1, value=so.so_number)
            ws.cell(row=row, column=2, value=so.customer_name)
            ws.cell(row=row, column=3, value=str(so.order_date))
            ws.cell(row=row, column=4, value=so.status)
            ws.cell(row=row, column=5, value=float(so.total))
        response = HttpResponse(
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )
        response["Content-Disposition"] = f'attachment; filename="sales-report-{date.today()}.xlsx"'
        wb.save(response)
        return response

    response = HttpResponse(content_type="application/pdf")
    response["Content-Disposition"] = f'attachment; filename="sales-report-{date.today()}.pdf"'
    p = canvas.Canvas(response, pagesize=letter)
    p.setFont("Helvetica", 16)
    p.drawString(1 * inch, 10.5 * inch, "Sales Report")
    p.setFont("Helvetica", 10)
    y = 10 * inch
    p.drawString(0.5 * inch, y, "SO#")
    p.drawString(2 * inch, y, "Customer")
    p.drawString(4 * inch, y, "Date")
    p.drawString(5.5 * inch, y, "Status")
    p.drawString(7 * inch, y, "Total")
    y -= 0.3 * inch
    p.line(0.5 * inch, y, 7.5 * inch, y)
    y -= 0.2 * inch
    for so in qs:
        p.drawString(0.5 * inch, y, so.so_number)
        p.drawString(2 * inch, y, so.customer_name[:25])
        p.drawString(4 * inch, y, str(so.order_date))
        p.drawString(5.5 * inch, y, so.status)
        p.drawString(7 * inch, y, f"${float(so.total):.2f}")
        y -= 0.3 * inch
    p.showPage()
    p.save()
    return response
```

- [ ] **Step 3: Write reports/urls.py**

```python
from django.urls import path
from . import views

urlpatterns = [
    path("reports/inventory/", views.inventory_report, name="inventory-report"),
    path("reports/sales/", views.sales_report, name="sales-report"),
]
```

- [ ] **Step 4: Write reports/tests.py**

```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User


class ReportAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)

    def test_inventory_report_pdf(self):
        response = self.client.get("/api/v1/reports/inventory/?format=pdf")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/pdf")
```

---

### Task 9: Frontend scaffolding

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/tsconfig.json`
- Create: `frontend/tsconfig.app.json`
- Create: `frontend/tsconfig.node.json`
- Create: `frontend/tailwind.config.ts`
- Create: `frontend/postcss.config.js`
- Create: `frontend/index.html`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/index.css`
- Create: `frontend/src/vite-env.d.ts`

- [ ] **Step 1: Create directory structure**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\frontend\src\components\ui" -Force
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\frontend\src\components\layout" -Force
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\frontend\src\pages" -Force
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\frontend\src\lib" -Force
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\frontend\src\hooks" -Force
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\frontend\src\types" -Force
```

- [ ] **Step 2: Write package.json**

```json
{
  "name": "inventory-frontend",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@tanstack/react-query": "^5.0.0",
    "@tanstack/react-table": "^8.0.0",
    "axios": "^1.7.0",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.0",
    "lucide-react": "^0.400.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "react-hook-form": "^7.52.0",
    "react-router-dom": "^6.26.0",
    "recharts": "^2.12.0",
    "tailwind-merge": "^2.4.0",
    "tailwindcss-animate": "^1.0.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.5.0",
    "vite": "^5.4.0"
  }
}
```

Path: `C:\Users\Janak\Desktop\inventory\frontend\package.json`

- [ ] **Step 3: Write vite.config.ts**

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
```

Path: `C:\Users\Janak\Desktop\inventory\frontend\vite.config.ts`

- [ ] **Step 4: Write tsconfig.json**

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

- [ ] **Step 5: Write tsconfig.app.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src"]
}
```

- [ ] **Step 6: Write tsconfig.node.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "strict": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 7: Write tailwind.config.ts**

```typescript
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [require("tailwindcss-animate")],
}

export default config
```

- [ ] **Step 8: Write postcss.config.js**

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

- [ ] **Step 9: Write index.html**

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Inventory Management</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 10: Write src/index.css**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 11: Write src/vite-env.d.ts**

```typescript
/// <reference types="vite/client" />
```

- [ ] **Step 12: Write src/main.tsx**

```typescript
import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import './index.css'

const queryClient = new QueryClient()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
)
```

---

### Task 10: Frontend types and API client

**Files:**
- Modify: `frontend/src/types/index.ts`
- Modify: `frontend/src/lib/api.ts`
- Modify: `frontend/src/hooks/useAuth.ts`

- [ ] **Step 1: Write types/index.ts**

```typescript
export interface Category {
  id: number
  name: string
  parent: number | null
  created_at: string
  updated_at: string
}

export interface Product {
  id: number
  name: string
  sku: string
  description: string
  unit: string
  price: string
  category: number | null
  category_name: string | null
  created_at: string
  updated_at: string
}

export interface Warehouse {
  id: number
  name: string
  location: string
  created_at: string
}

export interface Stock {
  id: number
  product: number
  product_name: string
  product_sku: string
  warehouse: number
  warehouse_name: string
  quantity: number
  reorder_level: number
  updated_at: string
}

export interface Supplier {
  id: number
  name: string
  contact_person: string
  email: string
  phone: string
  address: string
  created_at: string
}

export interface PurchaseOrder {
  id: number
  po_number: string
  supplier: number
  supplier_name: string
  order_date: string
  status: 'draft' | 'submitted' | 'received' | 'cancelled'
  total: string
  notes: string
  created_by: number | null
  created_at: string
  items: PurchaseOrderItem[]
}

export interface PurchaseOrderItem {
  id: number
  product: number
  product_name: string
  quantity: number
  unit_price: string
}

export interface SalesOrder {
  id: number
  so_number: string
  customer_name: string
  customer_email: string
  order_date: string
  status: 'draft' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'
  total: string
  notes: string
  created_by: number | null
  created_at: string
  items: SalesOrderItem[]
}

export interface SalesOrderItem {
  id: number
  product: number
  product_name: string
  quantity: number
  unit_price: string
}

export interface Barcode {
  id: number
  product: number
  product_name: string
  code: string
  format: 'code128' | 'qr'
  image: string
  created_at: string
}

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}
```

- [ ] **Step 2: Write lib/api.ts**

```typescript
import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const refresh = localStorage.getItem('refresh_token')
      if (refresh) {
        try {
          const { data } = await axios.post('/api/token/refresh/', { refresh })
          localStorage.setItem('access_token', data.access)
          error.config.headers.Authorization = `Bearer ${data.access}`
          return axios(error.config)
        } catch {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(error)
  }
)

export default api
```

---

### Task 11: Frontend layout + routing

**Files:**
- Create: `frontend/src/components/layout/AppShell.tsx`
- Create: `frontend/src/components/layout/Sidebar.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/pages/Login.tsx`

- [ ] **Step 1: Write Sidebar.tsx**

```typescript
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Package, Warehouse, Truck, ShoppingCart,
  ShoppingBag, Barcode, FileText, Users,
} from 'lucide-react'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/categories', label: 'Categories', icon: Package },
  { to: '/warehouses', label: 'Warehouses', icon: Warehouse },
  { to: '/stock', label: 'Stock', icon: Package },
  { to: '/suppliers', label: 'Suppliers', icon: Truck },
  { to: '/purchases', label: 'Purchases', icon: ShoppingCart },
  { to: '/sales', label: 'Sales', icon: ShoppingBag },
  { to: '/barcodes', label: 'Barcodes', icon: Barcode },
  { to: '/reports', label: 'Reports', icon: FileText },
]

export default function Sidebar() {
  return (
    <aside className="w-64 bg-slate-900 text-slate-100 flex flex-col h-screen">
      <div className="p-4 text-lg font-bold border-b border-slate-700">
        Inventory
      </div>
      <nav className="flex-1 overflow-y-auto p-2 space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                isActive
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <link.icon className="h-4 w-4" />
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
```

- [ ] **Step 2: Write AppShell.tsx**

```typescript
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

export default function AppShell() {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-y-auto bg-slate-50 p-6">
        <Outlet />
      </main>
    </div>
  )
}
```

- [ ] **Step 3: Write Login.tsx**

```typescript
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const { data } = await axios.post('/api/token/', { username, password })
      localStorage.setItem('access_token', data.access)
      localStorage.setItem('refresh_token', data.refresh)
      navigate('/')
    } catch {
      setError('Invalid credentials')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-lg shadow-md w-96">
        <h1 className="text-2xl font-bold mb-6 text-center">Inventory Login</h1>
        {error && <p className="text-red-600 text-sm mb-4">{error}</p>}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Username</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full border rounded-md px-3 py-2"
            required
          />
        </div>
        <div className="mb-6">
          <label className="block text-sm font-medium mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border rounded-md px-3 py-2"
            required
          />
        </div>
        <button
          type="submit"
          className="w-full bg-slate-900 text-white py-2 rounded-md hover:bg-slate-800"
        >
          Sign In
        </button>
      </form>
    </div>
  )
}
```

- [ ] **Step 4: Write App.tsx**

```typescript
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import Categories from './pages/Categories'
import Warehouses from './pages/Warehouses'
import Stock from './pages/Stock'
import Suppliers from './pages/Suppliers'
import Purchases from './pages/Purchases'
import Sales from './pages/Sales'
import Barcodes from './pages/Barcodes'
import Reports from './pages/Reports'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('access_token')
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/products" element={<Products />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/warehouses" element={<Warehouses />} />
          <Route path="/stock" element={<Stock />} />
          <Route path="/suppliers" element={<Suppliers />} />
          <Route path="/purchases" element={<Purchases />} />
          <Route path="/sales" element={<Sales />} />
          <Route path="/barcodes" element={<Barcodes />} />
          <Route path="/reports" element={<Reports />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
```

---

### Task 12: Frontend Dashboard page

- [ ] **Step 1: Write pages/Dashboard.tsx**

```typescript
import { useQuery } from '@tanstack/react-query'
import { Package, AlertTriangle, TrendingUp, ShoppingCart } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../lib/api'
import type { Stock, SalesOrder } from '../types'

function StatCard({ icon: Icon, label, value, color }: {
  icon: React.ElementType; label: string; value: string | number; color: string
}) {
  return (
    <div className="bg-white rounded-lg shadow p-4 flex items-center gap-4">
      <div className={`p-3 rounded-full ${color}`}>
        <Icon className="h-6 w-6 text-white" />
      </div>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { data: productData } = useQuery({
    queryKey: ['products-count'],
    queryFn: async () => {
      const { data } = await api.get('/products/?page_size=1')
      return data.count
    },
  })

  const { data: alertData } = useQuery({
    queryKey: ['stock-alerts'],
    queryFn: async () => {
      const { data } = await api.get('/stock/alerts/?reorder=true')
      return data as { count: number; results: Stock[] }
    },
  })

  const { data: salesData } = useQuery({
    queryKey: ['recent-sales'],
    queryFn: async () => {
      const { data } = await api.get('/sales-orders/?page_size=10&ordering=-created_at')
      return data as { count: number; results: SalesOrder[] }
    },
  })

  const chartData = (salesData?.results || []).map((so) => ({
    name: so.so_number?.slice(-6) || '',
    total: parseFloat(so.total || '0'),
  }))

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Package} label="Total Products" value={productData ?? '...'} color="bg-blue-600" />
        <StatCard icon={AlertTriangle} label="Low Stock Items" value={alertData?.count ?? '...'} color="bg-red-600" />
        <StatCard icon={ShoppingCart} label="Recent Orders" value={salesData?.count ?? '...'} color="bg-green-600" />
        <StatCard icon={TrendingUp} label="Total Revenue" value={salesData?.results?.reduce((s, o) => s + parseFloat(o.total || '0'), 0).toFixed(2) ?? '...'} color="bg-purple-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-4">
          <h2 className="font-semibold mb-4">Recent Sales</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="total" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <h2 className="font-semibold mb-4">Low Stock Alerts</h2>
          {alertData?.results?.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="pb-2">Product</th>
                  <th className="pb-2">Warehouse</th>
                  <th className="pb-2">Qty</th>
                  <th className="pb-2">Reorder</th>
                </tr>
              </thead>
              <tbody>
                {alertData.results.slice(0, 5).map((item) => (
                  <tr key={item.id} className="border-t">
                    <td className="py-2">{item.product_name}</td>
                    <td className="py-2">{item.warehouse_name}</td>
                    <td className="py-2 text-red-600 font-medium">{item.quantity}</td>
                    <td className="py-2">{item.reorder_level}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-slate-400 text-sm">No low stock items</p>
          )}
        </div>
      </div>
    </div>
  )
}
```

---

### Task 13: Frontend CRUD pages (Products, Categories, Warehouses, Suppliers)

- [ ] **Step 1: Write pages/Products.tsx**

```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import api from '../lib/api'
import type { Product, Category } from '../types'

export default function Products() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Product | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', sku: '', description: '', unit: 'pcs', price: '', category: '' })
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['products', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/products/', { params })
      return data as { count: number; results: Product[]; next: string | null; previous: string | null }
    },
  })

  const { data: categories } = useQuery({
    queryKey: ['categories-list'],
    queryFn: async () => {
      const { data } = await api.get('/categories/?page_size=100')
      return data as { results: Category[] }
    },
  })

  const mutation = useMutation({
    mutationFn: async (payload: typeof form & { id?: number }) => {
      if (payload.id) {
        await api.put(`/products/${payload.id}/`, { ...payload, category: payload.category ? Number(payload.category) : null })
      } else {
        await api.post('/products/', { ...payload, category: payload.category ? Number(payload.category) : null })
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      setShowForm(false)
      setEditing(null)
      setForm({ name: '', sku: '', description: '', unit: 'pcs', price: '', category: '' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/products/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
  })

  const openEdit = (p: Product) => {
    setEditing(p)
    setForm({ name: p.name, sku: p.sku, description: p.description, unit: p.unit, price: p.price, category: String(p.category || '') })
    setShowForm(true)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Products</h1>
        <button onClick={() => { setEditing(null); setForm({ name: '', sku: '', description: '', unit: 'pcs', price: '', category: '' }); setShowForm(true) }} className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-sm hover:bg-slate-800">
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      <input
        type="text"
        placeholder="Search products..."
        value={search}
        onChange={(e) => { setSearch(e.target.value); setPage(1) }}
        className="w-full border rounded-md px-3 py-2 mb-4"
      />

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit' : 'New'} Product</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border rounded-md px-3 py-2" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">SKU</label>
                <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="w-full border rounded-md px-3 py-2" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full border rounded-md px-3 py-2">
                  <option value="">None</option>
                  {categories?.results.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Price</label>
                <input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full border rounded-md px-3 py-2" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Unit</label>
                <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="w-full border rounded-md px-3 py-2" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border rounded-md px-3 py-2" rows={3} />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-md text-sm">Cancel</button>
              <button onClick={() => mutation.mutate({ ...form, id: editing?.id })} className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm">
                {editing ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Name</th>
              <th className="text-left px-4 py-3 font-medium">SKU</th>
              <th className="text-left px-4 py-3 font-medium">Category</th>
              <th className="text-left px-4 py-3 font-medium">Price</th>
              <th className="text-right px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Loading...</td></tr>
            ) : data?.results.map((p) => (
              <tr key={p.id} className="border-t hover:bg-slate-50">
                <td className="px-4 py-3">{p.name}</td>
                <td className="px-4 py-3 font-mono">{p.sku}</td>
                <td className="px-4 py-3">{p.category_name || '-'}</td>
                <td className="px-4 py-3">${parseFloat(p.price).toFixed(2)}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => openEdit(p)} className="p-1 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => deleteMutation.mutate(p.id)} className="p-1 hover:text-red-600 ml-1"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between px-4 py-3 border-t">
          <button disabled={!data?.previous} onClick={() => setPage(page - 1)} className="text-sm text-slate-600 hover:text-slate-900 disabled:opacity-50">Previous</button>
          <span className="text-sm text-slate-500">Page {page}</span>
          <button disabled={!data?.next} onClick={() => setPage(page + 1)} className="text-sm text-slate-600 hover:text-slate-900 disabled:opacity-50">Next</button>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Write pages/Categories.tsx**

```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import api from '../lib/api'
import type { Category } from '../types'

export default function Categories() {
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [parent, setParent] = useState('')
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await api.get('/categories/?page_size=100')
      return data as { results: Category[] }
    },
  })

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = { name, parent: parent ? Number(parent) : null }
      if (editing) await api.put(`/categories/${editing.id}/`, payload)
      else await api.post('/categories/', payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setShowForm(false)
      setEditing(null)
      setName('')
      setParent('')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/categories/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Categories</h1>
        <button onClick={() => { setEditing(null); setName(''); setParent(''); setShowForm(true) }} className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-sm">
          <Plus className="h-4 w-4" /> Add Category
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit' : 'New'} Category</h2>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full border rounded-md px-3 py-2" />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Parent Category</label>
              <select value={parent} onChange={(e) => setParent(e.target.value)} className="w-full border rounded-md px-3 py-2">
                <option value="">None (top-level)</option>
                {data?.results.filter((c) => !c.parent || c.id === editing?.id).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-md text-sm">Cancel</button>
              <button onClick={() => mutation.mutate()} className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm">{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Name</th>
              <th className="text-left px-4 py-3 font-medium">Parent</th>
              <th className="text-right px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data?.results.map((c) => (
              <tr key={c.id} className="border-t hover:bg-slate-50">
                <td className="px-4 py-3">{c.name}</td>
                <td className="px-4 py-3 text-slate-500">{data.results.find((p) => p.id === c.parent)?.name || '-'}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setEditing(c); setName(c.name); setParent(String(c.parent || '')); setShowForm(true) }} className="p-1 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => deleteMutation.mutate(c.id)} className="p-1 hover:text-red-600 ml-1"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Write pages/Warehouses.tsx**

```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import api from '../lib/api'
import type { Warehouse } from '../types'

export default function Warehouses() {
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Warehouse | null>(null)
  const [form, setForm] = useState({ name: '', location: '' })
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => {
      const { data } = await api.get('/warehouses/?page_size=100')
      return data as { results: Warehouse[] }
    },
  })

  const mutation = useMutation({
    mutationFn: async () => {
      if (editing) await api.put(`/warehouses/${editing.id}/`, form)
      else await api.post('/warehouses/', form)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] })
      setShowForm(false); setEditing(null); setForm({ name: '', location: '' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/warehouses/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['warehouses'] }),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Warehouses</h1>
        <button onClick={() => { setEditing(null); setForm({ name: '', location: '' }); setShowForm(true) }} className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-sm">
          <Plus className="h-4 w-4" /> Add Warehouse
        </button>
      </div>
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit' : 'New'} Warehouse</h2>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border rounded-md px-3 py-2" />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Location</label>
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="w-full border rounded-md px-3 py-2" />
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-md text-sm">Cancel</button>
              <button onClick={() => mutation.mutate()} className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm">{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      <div className="bg-white rounded-lg shadow">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr><th className="text-left px-4 py-3 font-medium">Name</th><th className="text-left px-4 py-3 font-medium">Location</th><th className="text-right px-4 py-3 font-medium">Actions</th></tr>
          </thead>
          <tbody>
            {data?.results.map((w) => (
              <tr key={w.id} className="border-t hover:bg-slate-50">
                <td className="px-4 py-3">{w.name}</td>
                <td className="px-4 py-3 text-slate-500">{w.location || '-'}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setEditing(w); setForm({ name: w.name, location: w.location }); setShowForm(true) }} className="p-1 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => deleteMutation.mutate(w.id)} className="p-1 hover:text-red-600 ml-1"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Write pages/Suppliers.tsx**

```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import api from '../lib/api'
import type { Supplier } from '../types'

export default function Suppliers() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Supplier | null>(null)
  const [form, setForm] = useState({ name: '', contact_person: '', email: '', phone: '', address: '' })
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['suppliers', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/suppliers/', { params })
      return data as { count: number; results: Supplier[]; next: string | null; previous: string | null }
    },
  })

  const mutation = useMutation({
    mutationFn: async () => {
      if (editing) await api.put(`/suppliers/${editing.id}/`, form)
      else await api.post('/suppliers/', form)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] })
      setShowForm(false); setEditing(null); setForm({ name: '', contact_person: '', email: '', phone: '', address: '' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/suppliers/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['suppliers'] }),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Suppliers</h1>
        <button onClick={() => { setEditing(null); setForm({ name: '', contact_person: '', email: '', phone: '', address: '' }); setShowForm(true) }} className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-sm">
          <Plus className="h-4 w-4" /> Add Supplier
        </button>
      </div>
      <input type="text" placeholder="Search suppliers..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="w-full border rounded-md px-3 py-2 mb-4" />
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h2 className="text-lg font-bold mb-4">{editing ? 'Edit' : 'New'} Supplier</h2>
            <div className="space-y-3">
              <div><label className="block text-sm font-medium mb-1">Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border rounded-md px-3 py-2" /></div>
              <div><label className="block text-sm font-medium mb-1">Contact Person</label><input value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="w-full border rounded-md px-3 py-2" /></div>
              <div><label className="block text-sm font-medium mb-1">Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full border rounded-md px-3 py-2" /></div>
              <div><label className="block text-sm font-medium mb-1">Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full border rounded-md px-3 py-2" /></div>
              <div><label className="block text-sm font-medium mb-1">Address</label><textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full border rounded-md px-3 py-2" rows={3} /></div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-md text-sm">Cancel</button>
              <button onClick={() => mutation.mutate()} className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm">{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr><th className="text-left px-4 py-3 font-medium">Name</th><th className="text-left px-4 py-3 font-medium">Contact</th><th className="text-left px-4 py-3 font-medium">Email</th><th className="text-left px-4 py-3 font-medium">Phone</th><th className="text-right px-4 py-3 font-medium">Actions</th></tr>
          </thead>
          <tbody>
            {data?.results.map((s) => (
              <tr key={s.id} className="border-t hover:bg-slate-50">
                <td className="px-4 py-3">{s.name}</td><td className="px-4 py-3">{s.contact_person || '-'}</td><td className="px-4 py-3">{s.email || '-'}</td><td className="px-4 py-3">{s.phone || '-'}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setEditing(s); setForm({ name: s.name, contact_person: s.contact_person, email: s.email, phone: s.phone, address: s.address }); setShowForm(true) }} className="p-1 hover:text-blue-600"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => deleteMutation.mutate(s.id)} className="p-1 hover:text-red-600 ml-1"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between px-4 py-3 border-t">
          <button disabled={!data?.previous} onClick={() => setPage(page - 1)} className="text-sm disabled:opacity-50">Previous</button>
          <span className="text-sm text-slate-500">Page {page}</span>
          <button disabled={!data?.next} onClick={() => setPage(page + 1)} className="text-sm disabled:opacity-50">Next</button>
        </div>
      </div>
    </div>
  )
}
```

---

### Task 14: Frontend Stock, Purchases, Sales pages

- [ ] **Step 1: Write pages/Stock.tsx**

```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import type { Stock, Warehouse } from '../types'

export default function StockPage() {
  const [warehouseFilter, setWarehouseFilter] = useState('')
  const [adjustModal, setAdjustModal] = useState<Stock | null>(null)
  const [adjustQty, setAdjustQty] = useState(0)
  const queryClient = useQueryClient()

  const { data: warehouses } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => {
      const { data } = await api.get('/warehouses/?page_size=100')
      return data as { results: Warehouse[] }
    },
  })

  const { data } = useQuery({
    queryKey: ['stock', warehouseFilter],
    queryFn: async () => {
      const params: Record<string, string> = { page_size: '200' }
      if (warehouseFilter) params.warehouse = warehouseFilter
      const { data } = await api.get('/stock/', { params })
      return data as { results: Stock[] }
    },
  })

  const adjustMutation = useMutation({
    mutationFn: async () => {
      if (!adjustModal) return
      await api.patch(`/stock/${adjustModal.id}/adjust/`, { quantity: adjustQty, reason: 'Manual adjustment' })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] })
      setAdjustModal(null)
      setAdjustQty(0)
    },
  })

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Stock</h1>
      <div className="mb-4">
        <select value={warehouseFilter} onChange={(e) => setWarehouseFilter(e.target.value)} className="border rounded-md px-3 py-2">
          <option value="">All Warehouses</option>
          {warehouses?.results.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </div>

      {adjustModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">Adjust Stock: {adjustModal.product_name}</h2>
            <p className="text-sm text-slate-500 mb-4">Current: {adjustModal.quantity} | Reorder: {adjustModal.reorder_level}</p>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Change Quantity (use negative to reduce)</label>
              <input type="number" value={adjustQty} onChange={(e) => setAdjustQty(Number(e.target.value))} className="w-full border rounded-md px-3 py-2" />
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setAdjustModal(null)} className="px-4 py-2 border rounded-md text-sm">Cancel</button>
              <button onClick={() => adjustMutation.mutate()} className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm">Adjust</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr><th className="text-left px-4 py-3 font-medium">Product</th><th className="text-left px-4 py-3 font-medium">SKU</th><th className="text-left px-4 py-3 font-medium">Warehouse</th><th className="text-left px-4 py-3 font-medium">Quantity</th><th className="text-left px-4 py-3 font-medium">Reorder</th><th className="text-right px-4 py-3 font-medium">Actions</th></tr>
          </thead>
          <tbody>
            {data?.results.map((s) => (
              <tr key={s.id} className={`border-t hover:bg-slate-50 ${s.quantity <= s.reorder_level ? 'bg-red-50' : ''}`}>
                <td className="px-4 py-3">{s.product_name}</td>
                <td className="px-4 py-3 font-mono">{s.product_sku}</td>
                <td className="px-4 py-3">{s.warehouse_name}</td>
                <td className="px-4 py-3 font-medium">{s.quantity}</td>
                <td className="px-4 py-3">{s.reorder_level}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setAdjustModal(s); setAdjustQty(0) }} className="text-sm text-blue-600 hover:underline">Adjust</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Write pages/Purchases.tsx**

```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import type { PurchaseOrder, Supplier, Product } from '../types'

export default function Purchases() {
  const [showForm, setShowForm] = useState(false)
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['purchases', page],
    queryFn: async () => {
      const { data } = await api.get(`/purchase-orders/?page=${page}`)
      return data as { count: number; results: PurchaseOrder[]; next: string | null; previous: string | null }
    },
  })

  const { data: suppliers } = useQuery({
    queryKey: ['suppliers-list'],
    queryFn: async () => {
      const { data } = await api.get('/suppliers/?page_size=100')
      return data as { results: Supplier[] }
    },
  })

  const { data: products } = useQuery({
    queryKey: ['products-list'],
    queryFn: async () => {
      const { data } = await api.get('/products/?page_size=200')
      return data as { results: Product[] }
    },
  })

  const [form, setForm] = useState({ supplier: '', notes: '' })
  const [items, setItems] = useState<{ product: string; quantity: string; unit_price: string }[]>([])

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/purchase-orders/', {
        supplier: Number(form.supplier),
        notes: form.notes,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] })
      setShowForm(false)
      setForm({ supplier: '', notes: '' })
      setItems([])
    },
  })

  const receiveMutation = useMutation({
    mutationFn: async (po: PurchaseOrder) => {
      const warehouseId = prompt('Enter warehouse ID to receive into:')
      if (!warehouseId) return
      await api.post(`/purchase-orders/${po.id}/receive/`, { warehouse_id: Number(warehouseId) })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['purchases'] }),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Purchase Orders</h1>
        <button onClick={() => setShowForm(true)} className="bg-slate-900 text-white px-4 py-2 rounded-md text-sm">New Purchase Order</button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl">
            <h2 className="text-lg font-bold mb-4">New Purchase Order</h2>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Supplier</label>
              <select value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} className="w-full border rounded-md px-3 py-2">
                <option value="">Select supplier...</option>
                {suppliers?.results.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Notes</label>
              <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full border rounded-md px-3 py-2" rows={3} />
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-md text-sm">Cancel</button>
              <button onClick={() => createMutation.mutate()} className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm">Create</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr><th className="text-left px-4 py-3 font-medium">PO #</th><th className="text-left px-4 py-3 font-medium">Supplier</th><th className="text-left px-4 py-3 font-medium">Date</th><th className="text-left px-4 py-3 font-medium">Status</th><th className="text-left px-4 py-3 font-medium">Total</th><th className="text-right px-4 py-3 font-medium">Actions</th></tr>
          </thead>
          <tbody>
            {data?.results.map((po) => (
              <tr key={po.id} className="border-t hover:bg-slate-50">
                <td className="px-4 py-3 font-mono">{po.po_number}</td>
                <td className="px-4 py-3">{po.supplier_name}</td>
                <td className="px-4 py-3">{po.order_date}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                    po.status === 'received' ? 'bg-green-100 text-green-800' :
                    po.status === 'submitted' ? 'bg-blue-100 text-blue-800' :
                    po.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                    'bg-slate-100 text-slate-800'
                  }`}>{po.status}</span>
                </td>
                <td className="px-4 py-3">${parseFloat(po.total || '0').toFixed(2)}</td>
                <td className="px-4 py-3 text-right">
                  {po.status === 'submitted' && (
                    <button onClick={() => receiveMutation.mutate(po)} className="text-sm text-green-600 hover:underline">Receive</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between px-4 py-3 border-t">
          <button disabled={!data?.previous} onClick={() => setPage(page - 1)} className="text-sm disabled:opacity-50">Previous</button>
          <span className="text-sm text-slate-500">Page {page}</span>
          <button disabled={!data?.next} onClick={() => setPage(page + 1)} className="text-sm disabled:opacity-50">Next</button>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Write pages/Sales.tsx**

```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import type { SalesOrder } from '../types'

export default function Sales() {
  const [showForm, setShowForm] = useState(false)
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['sales', page],
    queryFn: async () => {
      const { data } = await api.get(`/sales-orders/?page=${page}`)
      return data as { count: number; results: SalesOrder[]; next: string | null; previous: string | null }
    },
  })

  const [form, setForm] = useState({ customer_name: '', customer_email: '', notes: '' })

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/sales-orders/', form)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] })
      setShowForm(false)
      setForm({ customer_name: '', customer_email: '', notes: '' })
    },
  })

  const shipMutation = useMutation({
    mutationFn: async (so: SalesOrder) => {
      const warehouseId = prompt('Enter warehouse ID to ship from:')
      if (!warehouseId) return
      await api.post(`/sales-orders/${so.id}/ship/`, { warehouse_id: Number(warehouseId) })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sales'] }),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Sales Orders</h1>
        <button onClick={() => setShowForm(true)} className="bg-slate-900 text-white px-4 py-2 rounded-md text-sm">New Sales Order</button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-bold mb-4">New Sales Order</h2>
            <div className="space-y-3">
              <div><label className="block text-sm font-medium mb-1">Customer Name</label><input value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} className="w-full border rounded-md px-3 py-2" /></div>
              <div><label className="block text-sm font-medium mb-1">Customer Email</label><input type="email" value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} className="w-full border rounded-md px-3 py-2" /></div>
              <div><label className="block text-sm font-medium mb-1">Notes</label><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full border rounded-md px-3 py-2" rows={3} /></div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-md text-sm">Cancel</button>
              <button onClick={() => createMutation.mutate()} className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm">Create</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr><th className="text-left px-4 py-3 font-medium">SO #</th><th className="text-left px-4 py-3 font-medium">Customer</th><th className="text-left px-4 py-3 font-medium">Date</th><th className="text-left px-4 py-3 font-medium">Status</th><th className="text-left px-4 py-3 font-medium">Total</th><th className="text-right px-4 py-3 font-medium">Actions</th></tr>
          </thead>
          <tbody>
            {data?.results.map((so) => (
              <tr key={so.id} className="border-t hover:bg-slate-50">
                <td className="px-4 py-3 font-mono">{so.so_number}</td>
                <td className="px-4 py-3">{so.customer_name}</td>
                <td className="px-4 py-3">{so.order_date}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                    so.status === 'delivered' ? 'bg-green-100 text-green-800' :
                    so.status === 'shipped' ? 'bg-blue-100 text-blue-800' :
                    so.status === 'confirmed' ? 'bg-yellow-100 text-yellow-800' :
                    so.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                    'bg-slate-100 text-slate-800'
                  }`}>{so.status}</span>
                </td>
                <td className="px-4 py-3">${parseFloat(so.total || '0').toFixed(2)}</td>
                <td className="px-4 py-3 text-right">
                  {so.status === 'confirmed' && (
                    <button onClick={() => shipMutation.mutate(so)} className="text-sm text-blue-600 hover:underline">Ship</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between px-4 py-3 border-t">
          <button disabled={!data?.previous} onClick={() => setPage(page - 1)} className="text-sm disabled:opacity-50">Previous</button>
          <span className="text-sm text-slate-500">Page {page}</span>
          <button disabled={!data?.next} onClick={() => setPage(page + 1)} className="text-sm disabled:opacity-50">Next</button>
        </div>
      </div>
    </div>
  )
}
```

---

### Task 15: Frontend Barcodes, Reports pages

- [ ] **Step 1: Write pages/Barcodes.tsx**

```typescript
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import type { Barcode, Product } from '../types'

export default function BarcodesPage() {
  const [code, setCode] = useState('')
  const [productId, setProductId] = useState('')
  const [format, setFormat] = useState<'code128' | 'qr'>('code128')
  const [lookupCode, setLookupCode] = useState('')
  const [lookupResult, setLookupResult] = useState<Product | null>(null)
  const queryClient = useQueryClient()

  const { data: barcodes } = useQuery({
    queryKey: ['barcodes'],
    queryFn: async () => {
      const { data } = await api.get('/barcodes/?page_size=50')
      return data as { results: Barcode[] }
    },
  })

  const { data: products } = useQuery({
    queryKey: ['products-simple'],
    queryFn: async () => {
      const { data } = await api.get('/products/?page_size=200')
      return data as { results: Product[] }
    },
  })

  const createMutation = useMutation({
    mutationFn: () => api.post('/barcodes/', { code, product: Number(productId), format }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['barcodes'] })
      setCode(''); setProductId('')
    },
  })

  const lookupMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.get(`/barcodes/${lookupCode}/lookup/`)
      return data as Product
    },
    onSuccess: (data) => setLookupResult(data),
  })

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div>
        <h1 className="text-2xl font-bold mb-6">Barcodes</h1>
        <div className="bg-white rounded-lg shadow p-4 mb-4">
          <h2 className="font-semibold mb-4">Generate Barcode</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">Product</label>
              <select value={productId} onChange={(e) => setProductId(e.target.value)} className="w-full border rounded-md px-3 py-2">
                <option value="">Select product...</option>
                {products?.results.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Code</label>
              <input value={code} onChange={(e) => setCode(e.target.value)} className="w-full border rounded-md px-3 py-2" placeholder="e.g. 123456789" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Format</label>
              <select value={format} onChange={(e) => setFormat(e.target.value as 'code128' | 'qr')} className="w-full border rounded-md px-3 py-2">
                <option value="code128">Code 128</option>
                <option value="qr">QR Code</option>
              </select>
            </div>
            <button onClick={() => createMutation.mutate()} disabled={!code || !productId} className="bg-slate-900 text-white px-4 py-2 rounded-md text-sm disabled:opacity-50">Generate</button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <h2 className="font-semibold mb-4">Scan Barcode</h2>
          <div className="flex gap-2 mb-4">
            <input
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              className="flex-1 border rounded-md px-3 py-2"
              placeholder="Scan or type barcode code..."
              autoFocus
            />
            <button onClick={() => lookupMutation.mutate()} className="bg-slate-900 text-white px-4 py-2 rounded-md text-sm">Lookup</button>
          </div>
          {lookupResult && (
            <div className="bg-green-50 border border-green-200 rounded-md p-3">
              <p className="font-medium">{lookupResult.name}</p>
              <p className="text-sm text-slate-600">SKU: {lookupResult.sku} | Price: ${parseFloat(lookupResult.price).toFixed(2)}</p>
            </div>
          )}
          {lookupMutation.isError && (
            <p className="text-red-600 text-sm">Barcode not found</p>
          )}
        </div>
      </div>

      <div>
        <h2 className="text-xl font-bold mb-4">Generated Barcodes</h2>
        <div className="bg-white rounded-lg shadow">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr><th className="text-left px-4 py-3 font-medium">Code</th><th className="text-left px-4 py-3 font-medium">Product</th><th className="text-left px-4 py-3 font-medium">Format</th></tr>
            </thead>
            <tbody>
              {barcodes?.results.map((b) => (
                <tr key={b.id} className="border-t">
                  <td className="px-4 py-3 font-mono">{b.code}</td>
                  <td className="px-4 py-3">{b.product_name}</td>
                  <td className="px-4 py-3">{b.format}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Write pages/Reports.tsx**

```typescript
import { useState } from 'react'
import { FileText, FileSpreadsheet } from 'lucide-react'
import api from '../lib/api'

export default function Reports() {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [categoryId, setCategoryId] = useState('')

  const downloadReport = async (type: 'inventory' | 'sales', format: 'pdf' | 'xlsx') => {
    const params = new URLSearchParams()
    params.set('format', format)
    if (type === 'inventory') {
      if (warehouseId) params.set('warehouse', warehouseId)
      if (categoryId) params.set('category', categoryId)
    } else {
      if (dateFrom) params.set('date_from', dateFrom)
      if (dateTo) params.set('date_to', dateTo)
    }
    const response = await api.get(`/reports/${type}/?${params.toString()}`, {
      responseType: 'blob',
    })
    const blob = new Blob([response.data])
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${type}-report.${format}`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Reports</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Inventory Report</h2>
          <div className="space-y-3 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1">Warehouse ID (optional)</label>
              <input value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} className="w-full border rounded-md px-3 py-2" placeholder="Leave blank for all" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category ID (optional)</label>
              <input value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full border rounded-md px-3 py-2" placeholder="Leave blank for all" />
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => downloadReport('inventory', 'pdf')} className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-sm hover:bg-slate-800">
              <FileText className="h-4 w-4" /> Download PDF
            </button>
            <button onClick={() => downloadReport('inventory', 'xlsx')} className="flex items-center gap-2 border border-slate-300 px-4 py-2 rounded-md text-sm hover:bg-slate-50">
              <FileSpreadsheet className="h-4 w-4" /> Download Excel
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Sales Report</h2>
          <div className="space-y-3 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1">Date From</label>
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-full border rounded-md px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Date To</label>
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-full border rounded-md px-3 py-2" />
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => downloadReport('sales', 'pdf')} className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-sm hover:bg-slate-800">
              <FileText className="h-4 w-4" /> Download PDF
            </button>
            <button onClick={() => downloadReport('sales', 'xlsx')} className="flex items-center gap-2 border border-slate-300 px-4 py-2 rounded-md text-sm hover:bg-slate-50">
              <FileSpreadsheet className="h-4 w-4" /> Download Excel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
```

---

### Task 16: Final setup and install

- [ ] **Step 1: Install Python dependencies**

```bash
Set-Location -LiteralPath "C:\Users\Janak\Desktop\inventory\backend"
& "C:\Users\Janak\AppData\Local\Programs\Python\Python312\python.exe" -m venv venv
.\venv\Scripts\pip install -r requirements.txt
```

- [ ] **Step 2: Run Django migrations**

```bash
Set-Location "C:\Users\Janak\Desktop\inventory\backend"
.\venv\Scripts\python manage.py makemigrations products inventory suppliers purchases sales barcode
.\venv\Scripts\python manage.py migrate
```

- [ ] **Step 3: Create superuser**

```bash
Set-Location "C:\Users\Janak\Desktop\inventory\backend"
.\venv\Scripts\python manage.py createsuperuser
```

- [ ] **Step 4: Install frontend dependencies**

```bash
Set-Location "C:\Users\Janak\Desktop\inventory\frontend"
npm install
```

- [ ] **Step 5: Run backend + frontend dev servers**

```bash
# Terminal 1 - Backend
Set-Location "C:\Users\Janak\Desktop\inventory\backend"
.\venv\Scripts\python manage.py runserver

# Terminal 2 - Frontend
Set-Location "C:\Users\Janak\Desktop\inventory\frontend"
npm run dev
```

---

### Task 17: Run backend tests

- [ ] **Step 1: Run all Django tests**

```bash
Set-Location "C:\Users\Janak\Desktop\inventory\backend"
.\venv\Scripts\python manage.py test products inventory suppliers purchases sales barcode reports -v 2
```

Expected: All 10+ tests pass. Tests cover model creation, API CRUD, stock adjustment, barcode generation, barcode lookup, and report generation.
