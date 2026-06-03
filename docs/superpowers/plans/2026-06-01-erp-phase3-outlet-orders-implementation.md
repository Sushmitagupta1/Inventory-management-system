# Phase 3: Outlet Orders Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Outlet Order workflow — outlets place orders to factories, which auto-create Challans for dispatch tracking.

**Architecture:** New Django app (`outlet_orders`) with OutletOrder + OutletOrderItem models. Extends existing `dispatch` app (Challan gets `outlet_order` FK and `cancelled` status). When an order is accepted, a Challan is auto-created. Cancel cascades to stop the linked Challan.

**Tech Stack:** Django 5 + DRF + React 18 + TypeScript + Vite

---

## File Structure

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
- `backend/dispatch/models.py` — add `cancelled` status, add `outlet_order` FK
- `backend/dispatch/views.py` — update `receive` to auto-update OutletOrder
- `backend/config/settings.py` — add `outlet_orders`
- `backend/config/urls.py` — add route
- `frontend/src/App.tsx` — add route
- `frontend/src/components/layout/Sidebar.tsx` — add link
- `frontend/src/types/index.ts` — add OutletOrder/OutletOrderItem types

---

### Task 1: Extend Challan model for OutletOrder integration

**Files:**
- Modify: `backend/dispatch/models.py`
- Create migration: `dispatch/migrations/0002_outlet_order_link.py`

- [ ] **Step 1: Add `cancelled` status and `outlet_order` FK to Challan**

Modify `backend/dispatch/models.py`:

Replace the STATUS_CHOICES:
```python
STATUS_CHOICES = [
    ("pending", "Pending"),
    ("accepted", "Accepted"),
    ("dispatched", "Dispatched"),
    ("delivered", "Delivered"),
    ("disputed", "Disputed"),
    ("cancelled", "Cancelled"),
]
```

Add after the `created_by` field:
```python
outlet_order = models.ForeignKey(
    "outlet_orders.OutletOrder", on_delete=models.SET_NULL, null=True, blank=True, related_name="challans"
)
```

Note: The FK references `outlet_orders.OuterOrder` which will be created in Task 2. The migration will be created after both models exist (Task 3 will make the migration for both together).

- [ ] **Step 2: Create migration** (will be done after Task 2 models exist)

---

### Task 2: Create outlet_orders app with models

**Files:**
- Create: `backend/outlet_orders/__init__.py`
- Create: `backend/outlet_orders/models.py`

- [ ] **Step 1: Create app directory**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\outlet_orders" -Force
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\outlet_orders\migrations" -Force
```

- [ ] **Step 2: Write __init__.py files**

```bash
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\outlet_orders\__init__.py" -Value ""
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\outlet_orders\migrations\__init__.py" -Value ""
```

- [ ] **Step 3: Write models.py**

Create `C:\Users\Janak\Desktop\inventory\backend\outlet_orders\models.py`:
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
    factory = models.ForeignKey(
        "factories.Factory", on_delete=models.CASCADE, related_name="outlet_orders"
    )
    outlet = models.ForeignKey(
        "factories.Outlet", on_delete=models.CASCADE, related_name="outlet_orders"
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
        return f"OO-{self.order_number} ({self.outlet.name})"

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

---

### Task 3: Create serializers, views, URLs, admin, tests for outlet_orders

**Files:**
- Create: `backend/outlet_orders/serializers.py`
- Create: `backend/outlet_orders/views.py`
- Create: `backend/outlet_orders/urls.py`
- Create: `backend/outlet_orders/admin.py`
- Create: `backend/outlet_orders/tests.py`

- [ ] **Step 1: Write serializers.py**

Create `C:\Users\Janak\Desktop\inventory\backend\outlet_orders\serializers.py`:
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
    factory_name = serializers.CharField(source="factory.name", read_only=True)
    outlet_name = serializers.CharField(source="outlet.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.username", read_only=True)

    class Meta:
        model = OutletOrder
        fields = ["id", "order_number", "factory", "factory_name",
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

- [ ] **Step 2: Write views.py**

Create `C:\Users\Janak\Desktop\inventory\backend\outlet_orders\views.py`:
```python
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from .models import OutletOrder, OutletOrderItem
from .serializers import OutletOrderSerializer
from dispatch.models import Challan, ChallanItem
from activity_log.utils import log_action


class OutletOrderViewSet(viewsets.ModelViewSet):
    queryset = OutletOrder.objects.prefetch_related(
        "items__product", "factory", "outlet"
    ).all()
    serializer_class = OutletOrderSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["order_number", "outlet__name", "factory__name"]
    filterset_fields = ["status", "factory"]

    def perform_create(self, serializer):
        order = serializer.save(created_by=self.request.user, status="pending")
        log_action(self.request.user, "create", order)

    def perform_destroy(self, instance):
        if instance.status != "pending":
            return Response(
                {"error": "Only pending orders can be deleted"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        instance.delete()

    @action(detail=True, methods=["post"])
    def accept(self, request, pk=None):
        order = self.get_object()
        if order.status != "pending":
            return Response(
                {"error": "Only pending orders can be accepted"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Idempotent: check if Challan already exists
        existing_challan = Challan.objects.filter(outlet_order=order).first()
        if existing_challan:
            return Response(
                {"message": "Challan already exists", "challan_id": existing_challan.id},
                status=status.HTTP_200_OK,
            )

        with transaction.atomic():
            order.status = "accepted"
            order.save()

            challan = Challan.objects.create(
                factory=order.factory,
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
        if order.status != "pending":
            return Response(
                {"error": "Only pending orders can be cancelled"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            order.status = "cancelled"
            order.save()

            # Cascade cancel to linked Challan if not yet dispatched
            challan = Challan.objects.filter(outlet_order=order).first()
            if challan and challan.status in ("pending", "accepted"):
                challan.status = "cancelled"
                challan.save()

        log_action(request.user, "cancel", order)
        return Response(OutletOrderSerializer(order).data)
```

- [ ] **Step 3: Write urls.py**

Create `C:\Users\Janak\Desktop\inventory\backend\outlet_orders\urls.py`:
```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"outlet-orders", views.OutletOrderViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
```

- [ ] **Step 4: Write admin.py**

Create `C:\Users\Janak\Desktop\inventory\backend\outlet_orders\admin.py`:
```python
from django.contrib import admin
from .models import OutletOrder, OutletOrderItem


class OutletOrderItemInline(admin.TabularInline):
    model = OutletOrderItem
    extra = 1


@admin.register(OutletOrder)
class OutletOrderAdmin(admin.ModelAdmin):
    list_display = ["order_number", "outlet", "factory", "status", "created_at"]
    list_filter = ["status", "factory"]
    inlines = [OutletOrderItemInline]
```

- [ ] **Step 5: Write tests.py**

Create `C:\Users\Janak\Desktop\inventory\backend\outlet_orders\tests.py`:
```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from factories.models import Factory, Outlet
from dispatch.models import Challan
from .models import OutletOrder


class OutletOrderAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.factory = Factory.objects.create(code="THOL", name="Thol Factory")
        self.outlet = Outlet.objects.create(code="CGR", name="CG Road")
        self.product = Product.objects.create(name="Cake", sku="CK-001", price=100.00)

    def test_create_order(self):
        data = {
            "factory": self.factory.id,
            "outlet": self.outlet.id,
            "items": [{"product": self.product.id, "quantity": 10, "unit_price": "50.00"}],
        }
        response = self.client.post("/api/v1/outlet-orders/", data, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertIn("order_number", response.data)
        self.assertEqual(response.data["status"], "pending")

    def test_accept_creates_challan(self):
        order = OutletOrder.objects.create(
            factory=self.factory, outlet=self.outlet, status="pending"
        )
        response = self.client.post(f"/api/v1/outlet-orders/{order.id}/accept/")
        self.assertEqual(response.status_code, 200)
        order.refresh_from_db()
        self.assertEqual(order.status, "accepted")
        self.assertTrue(Challan.objects.filter(outlet_order=order).exists())

    def test_accept_is_idempotent(self):
        order = OutletOrder.objects.create(
            factory=self.factory, outlet=self.outlet, status="pending"
        )
        self.client.post(f"/api/v1/outlet-orders/{order.id}/accept/")
        r2 = self.client.post(f"/api/v1/outlet-orders/{order.id}/accept/")
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(Challan.objects.filter(outlet_order=order).count(), 1)

    def test_cancel_cascades_to_challan(self):
        order = OutletOrder.objects.create(
            factory=self.factory, outlet=self.outlet, status="accepted"
        )
        challan = Challan.objects.create(
            factory=self.factory, outlet=self.outlet, order_date="2026-06-01",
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
            factory=self.factory, outlet=self.outlet, status="delivered"
        )
        response = self.client.post(f"/api/v1/outlet-orders/{order.id}/accept/")
        self.assertEqual(response.status_code, 400)
```

---

### Task 4: Wire outlet_orders into backend, create migrations

**Files:**
- Modify: `backend/config/settings.py`
- Modify: `backend/config/urls.py`
- Modify: `backend/dispatch/models.py` (add the FK)
- Create migration and migrate

- [ ] **Step 1: Add to INSTALLED_APPS**

Edit `backend/config/settings.py`:
```python
    "dispatch",
    "outlet_orders",
]
```

- [ ] **Step 2: Add URL route**

Edit `backend/config/urls.py`:
```python
    path("api/v1/", include("dispatch.urls")),
    path("api/v1/", include("outlet_orders.urls")),
]
```

- [ ] **Step 3: Add outlet_order FK to Challan model**

Edit `backend/dispatch/models.py`. Add after the `created_by` field:
```python
outlet_order = models.ForeignKey(
    "outlet_orders.OutletOrder", on_delete=models.SET_NULL, null=True, blank=True, related_name="challans"
)
```

- [ ] **Step 4: Run makemigrations and migrate**

```bash
Set-Location -LiteralPath "C:\Users\Janak\Desktop\inventory\backend"; & ".\venv\Scripts\python.exe" manage.py makemigrations; if ($?) { & ".\venv\Scripts\python.exe" manage.py migrate }
```

Expected output: Migrations created and applied for `outlet_orders` and `dispatch`.

---

### Task 5: Update dispatch views to auto-update OutletOrder on receive

**Files:**
- Modify: `backend/dispatch/views.py`

- [ ] **Step 1: Update ChallanViewSet.receive to mark OutletOrder delivered**

Edit `backend/dispatch/views.py`. In the `receive` method, after `challan.save()`, add:

```python
            if challan.outlet_order:
                challan.outlet_order.status = "delivered"
                challan.outlet_order.save()
```

The full receive method should look like:
```python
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
```

---

### Task 6: Update frontend types

**Files:**
- Modify: `frontend/src/types/index.ts`

- [ ] **Step 1: Add OutletOrder and OutletOrderItem types**

Add before the `PaginatedResponse` interface:
```typescript
export interface OutletOrderItem {
  id: number
  product: number
  product_name: string
  quantity: number
  unit_price: string
}

export interface OutletOrder {
  id: number
  order_number: string
  factory: number
  factory_name: string
  outlet: number
  outlet_name: string
  status: 'pending' | 'accepted' | 'delivered' | 'cancelled'
  notes: string
  created_by: number | null
  created_by_name: string
  created_at: string
  updated_at: string
  items: OutletOrderItem[]
}
```

---

### Task 7: Create OutletOrders.tsx page

**Files:**
- Create: `frontend/src/pages/OutletOrders.tsx`

- [ ] **Step 1: Write the page component**

Create `C:\Users\Janak\Desktop\inventory\frontend\src\pages\OutletOrders.tsx`:
```tsx
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, CheckCircle, XCircle, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import type { OutletOrder, Factory, Outlet, Product } from '../types'

const STATUS_COLORS: Record<string, string> = {
  pending: 'badge-yellow',
  accepted: 'badge-blue',
  delivered: 'badge-green',
  cancelled: 'badge-red',
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export default function OutletOrders() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ factory: '', outlet: '', notes: '', items: [{ product: '', quantity: 0, unit_price: '' }] })
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const { data } = useQuery({
    queryKey: ['outlet-orders', page, search],
    queryFn: async () => {
      const params: Record<string, string> = { page: String(page) }
      if (search) params.search = search
      const { data } = await api.get('/outlet-orders/', { params })
      return data as { count: number; results: OutletOrder[]; next: string | null; previous: string | null }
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

  const { data: products } = useQuery({
    queryKey: ['products-list'],
    queryFn: async () => {
      const { data } = await api.get('/products/?page_size=100')
      return data as { results: Product[] }
    },
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/outlet-orders/', {
        factory: Number(form.factory),
        outlet: Number(form.outlet),
        notes: form.notes,
        items: form.items.map(i => ({
          product: Number(i.product),
          quantity: Number(i.quantity),
          unit_price: String(i.unit_price),
        })),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outlet-orders'] })
      setShowForm(false)
      setForm({ factory: '', outlet: '', notes: '', items: [{ product: '', quantity: 0, unit_price: '' }] })
    },
  })

  const workflowMutation = useMutation({
    mutationFn: async ({ id, action }: { id: number; action: string }) => {
      await api.post(`/outlet-orders/${id}/${action}/`)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['outlet-orders'] }),
  })

  const addItem = () => setForm({ ...form, items: [...form.items, { product: '', quantity: 0, unit_price: '' }] })
  const updateItem = (i: number, key: string, val: string | number) => {
    const items = [...form.items]
    items[i] = { ...items[i], [key]: val }
    setForm({ ...form, items })
  }
  const removeItem = (i: number) => {
    if (form.items.length === 1) return
    setForm({ ...form, items: form.items.filter((_, idx) => idx !== i) })
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Outlet Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">Outlets place orders to factories</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> New Order
        </button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search orders..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="input pl-10"
        />
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up max-w-2xl">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">New Outlet Order</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Factory</label>
                  <select value={form.factory} onChange={(e) => setForm({ ...form, factory: e.target.value })} className="input">
                    <option value="">Select factory...</option>
                    {factories?.results.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Outlet</label>
                  <select value={form.outlet} onChange={(e) => setForm({ ...form, outlet: e.target.value })} className="input">
                    <option value="">Select outlet...</option>
                    {outlets?.results.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input" rows={2} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="label !mb-0">Items</label>
                  <button onClick={addItem} className="btn-secondary text-xs">+ Add Item</button>
                </div>
                {form.items.map((item, idx) => (
                  <div key={idx} className="flex gap-2 mb-2">
                    <select value={item.product} onChange={(e) => updateItem(idx, 'product', e.target.value)} className="input flex-[2]">
                      <option value="">Select product...</option>
                      {products?.results.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                    </select>
                    <input type="number" placeholder="Qty" value={item.quantity || ''} onChange={(e) => updateItem(idx, 'quantity', Number(e.target.value))} className="input w-20" min={1} />
                    <input type="number" step="0.01" placeholder="Price" value={item.unit_price || ''} onChange={(e) => updateItem(idx, 'unit_price', e.target.value)} className="input w-24" min={0} />
                    <button onClick={() => removeItem(idx)} className="btn-ghost p-1.5 text-red-500">✕</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => createMutation.mutate()} className="btn-primary">Create Order</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-header px-4 py-3">Order #</th>
                <th className="table-header px-4 py-3">Outlet</th>
                <th className="table-header px-4 py-3">Factory</th>
                <th className="table-header px-4 py-3">Date</th>
                <th className="table-header px-4 py-3">Items</th>
                <th className="table-header px-4 py-3">Status</th>
                <th className="table-header px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.results.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">{o.order_number}</td>
                  <td className="px-4 py-3 text-slate-600">{o.outlet_name}</td>
                  <td className="px-4 py-3 text-slate-600">{o.factory_name}</td>
                  <td className="px-4 py-3 text-slate-600">{new Date(o.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-slate-600">{o.items?.length || 0} items</td>
                  <td className="px-4 py-3"><span className={STATUS_COLORS[o.status] || 'badge-slate'}>{STATUS_LABELS[o.status]}</span></td>
                  <td className="px-4 py-3 text-right">
                    {o.status === 'pending' && (
                      <div className="flex gap-1 justify-end">
                        <button onClick={() => workflowMutation.mutate({ id: o.id, action: 'accept' })} className="btn-ghost p-1.5 text-xs flex items-center gap-1 text-green-600" title="Accept">
                          <CheckCircle className="h-3.5 w-3.5" /> Accept
                        </button>
                        <button onClick={() => workflowMutation.mutate({ id: o.id, action: 'cancel' })} className="btn-ghost p-1.5 text-xs flex items-center gap-1 text-red-500" title="Cancel">
                          <XCircle className="h-3.5 w-3.5" /> Cancel
                        </button>
                      </div>
                    )}
                    {o.status === 'accepted' && (
                      <button onClick={() => navigate('/challans')} className="btn-ghost p-1.5 text-xs text-blue-600">
                        View Challan
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200">
          <button disabled={!data?.previous} onClick={() => setPage(page - 1)} className="btn-secondary text-xs">Previous</button>
          <span className="text-sm text-slate-500">Page {page}</span>
          <button disabled={!data?.next} onClick={() => setPage(page + 1)} className="btn-secondary text-xs">Next</button>
        </div>
      </div>
    </div>
  )
}
```

---

### Task 8: Wire frontend routes and sidebar

**Files:**
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Add import and route in App.tsx**

Add import:
```typescript
import OutletOrders from './pages/OutletOrders'
```

Add route inside the protected routes (before the closing `</Route>`):
```tsx
          <Route path="/outlet-orders" element={<OutletOrders />} />
```

- [ ] **Step 2: Add sidebar link**

Add to links array (after Outlets, before Warehouses):
```typescript
  { to: '/outlet-orders', label: 'Outlet Orders', icon: ClipboardList },
```

Note: `ClipboardList` is already imported in the sidebar (used by Challans link). No new import needed.

---

### Task 9: Run tests and verify

- [ ] **Step 1: Run all backend tests**

```bash
Set-Location -LiteralPath "C:\Users\Janak\Desktop\inventory\backend"; & ".\venv\Scripts\python.exe" manage.py test --verbosity=2
```

Expected: All tests pass (31 existing + 5 new = 36 total).

- [ ] **Step 2: Build frontend**

```bash
Set-Location -LiteralPath "C:\Users\Janak\Desktop\inventory\frontend"; npm run build
```

Expected: Clean build, no TypeScript errors.

- [ ] **Step 3: Commit and push**

```bash
Set-Location -LiteralPath "C:\Users\Janak\Desktop\inventory"
git add backend/outlet_orders/ backend/dispatch/models.py backend/dispatch/views.py backend/dispatch/migrations/ backend/config/settings.py backend/config/urls.py frontend/src/pages/OutletOrders.tsx frontend/src/App.tsx frontend/src/components/layout/Sidebar.tsx frontend/src/types/index.ts
git commit -m "feat: Phase 3 - Outlet Orders with Challan auto-creation

- Add outlet_orders app with OutletOrder + OutletOrderItem models
- Auto-create Challan on order accept (idempotent)
- Cancel cascades to linked Challan (if not dispatched)
- Challan receive auto-updates OutletOrder to delivered
- Frontend OutletOrders page with create/accept/cancel workflow
- All backend tests passing, frontend build clean"
git push origin master
```
