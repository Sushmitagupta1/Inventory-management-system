# Outlet Portal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an Outlet Portal where outlet users log in, place orders, track status, and download invoices.

**Architecture:** New `outlet_profiles` Django app links User accounts to Outlet models via OutletProfile. A custom JWT serializer adds `is_outlet`/`outlet_id` claims. Portal API endpoints under `/api/v1/portal/` filter orders by the user's outlet. The frontend checks JWT claims to show the OutletDashboard instead of the admin dashboard. Invoices are server-rendered HTML with print-to-PDF.

**Tech Stack:** Django 5 + DRF + React 18 + TypeScript + Vite + SimpleJWT

---

## File Structure

### New Files
- `backend/outlet_profiles/__init__.py`
- `backend/outlet_profiles/models.py` — OutletProfile
- `backend/outlet_profiles/serializers.py` — portal serializers
- `backend/outlet_profiles/views.py` — PortalViewSet with profile/orders/invoice endpoints
- `backend/outlet_profiles/urls.py` — portal routes
- `backend/outlet_profiles/admin.py` — link users to outlets
- `backend/outlet_profiles/tests.py`
- `backend/outlet_profiles/templates/portal/invoice.html`
- `backend/config/views.py` — custom JWT token view
- `frontend/src/pages/OutletDashboard.tsx`

### Modified Files
- `backend/config/settings.py` — add `outlet_profiles`
- `backend/config/urls.py` — add portal routes, custom token endpoint
- `frontend/src/App.tsx` — role-based routing
- `frontend/src/components/layout/AppShell.tsx` — outlet-aware layout

---

### Task 1: Create outlet_profiles app with OutletProfile model

**Files:**
- Create: `backend/outlet_profiles/__init__.py`
- Create: `backend/outlet_profiles/models.py`

- [ ] **Step 1: Create app directory structure**

```bash
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\outlet_profiles" -Force
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\outlet_profiles\migrations" -Force
New-Item -ItemType Directory -Path "C:\Users\Janak\Desktop\inventory\backend\outlet_profiles\templates\portal" -Force
```

- [ ] **Step 2: Write __init__.py files**

```bash
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\outlet_profiles\__init__.py" -Value ""
New-Item -ItemType File -Path "C:\Users\Janak\Desktop\inventory\backend\outlet_profiles\migrations\__init__.py" -Value ""
```

- [ ] **Step 3: Write models.py**

Create `C:\Users\Janak\Desktop\inventory\backend\outlet_profiles\models.py`:
```python
from django.db import models
from django.conf import settings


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

- [ ] **Step 4: Add to settings.py temporarily for initial migration, then commit**

Edit `C:\Users\Janak\Desktop\inventory\backend\config\settings.py`:
```python
    "dispatch",
    "outlet_orders",
    "outlet_profiles",
]
```

- [ ] **Step 5: Create initial migration**

```bash
Set-Location -LiteralPath "C:\Users\Janak\Desktop\inventory\backend"; & ".\venv\Scripts\python.exe" manage.py makemigrations; if ($?) { & ".\venv\Scripts\python.exe" manage.py migrate }
```

Expected: Migration `outlet_profiles/0001_initial.py` created and applied.

- [ ] **Step 6: Commit**

```bash
Set-Location -LiteralPath "C:\Users\Janak\Desktop\inventory"
git add backend/outlet_profiles/ backend/config/settings.py
git commit -m "feat: add outlet_profiles app with OutletProfile model"
```

---

### Task 2: Custom JWT token with outlet claims

**Files:**
- Create: `backend/config/views.py`
- Modify: `backend/config/urls.py`

- [ ] **Step 1: Create custom token serializer and view**

Create `C:\Users\Janak\Desktop\inventory\backend\config\views.py`:
```python
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        profile = getattr(user, "outlet_profile", None)
        token["is_outlet"] = profile is not None
        token["outlet_id"] = profile.outlet_id if profile else None
        token["outlet_name"] = profile.outlet.name if profile else None
        return token


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
```

- [ ] **Step 2: Update urls.py to use custom view**

Edit `C:\Users\Janak\Desktop\inventory\backend\config\urls.py`:
```python
from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenRefreshView
from .views import CustomTokenObtainPairView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/token/", CustomTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
```

- [ ] **Step 3: Commit**

```bash
git add backend/config/views.py backend/config/urls.py
git commit -m "feat: custom JWT token with outlet claims"
```

---

### Task 3: Portal API endpoints

**Files:**
- Create: `backend/outlet_profiles/serializers.py`
- Create: `backend/outlet_profiles/views.py`
- Create: `backend/outlet_profiles/urls.py`

- [ ] **Step 1: Write serializers.py**

Create `C:\Users\Janak\Desktop\inventory\backend\outlet_profiles\serializers.py`:
```python
from rest_framework import serializers
from .models import OutletProfile
from outlet_orders.models import OutletOrder, OutletOrderItem
from outlet_orders.serializers import OutletOrderItemSerializer, OutletOrderSerializer


class OutletProfileSerializer(serializers.ModelSerializer):
    outlet_name = serializers.CharField(source="outlet.name", read_only=True)
    outlet_address = serializers.CharField(source="outlet.address", read_only=True)
    outlet_contact = serializers.CharField(source="outlet.contact", read_only=True)

    class Meta:
        model = OutletProfile
        fields = ["id", "outlet", "outlet_name", "outlet_address", "outlet_contact", "created_at"]


class PortalOrderCreateSerializer(serializers.ModelSerializer):
    items = OutletOrderItemSerializer(many=True)

    class Meta:
        model = OutletOrder
        fields = ["id", "factory", "notes", "items"]
```

- [ ] **Step 2: Write views.py**

Create `C:\Users\Janak\Desktop\inventory\backend\outlet_profiles\views.py`:

```python
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, BasePermission
from django.db import transaction
from django.template.loader import render_to_string
from django.http import HttpResponse
from decimal import Decimal
from .models import OutletProfile
from .serializers import OutletProfileSerializer, PortalOrderCreateSerializer
from outlet_orders.models import OutletOrder, OutletOrderItem
from outlet_orders.serializers import OutletOrderSerializer
from activity_log.utils import log_action


class IsOutletUser(BasePermission):
    def has_permission(self, request, view):
        return hasattr(request.user, "outlet_profile")


class PortalViewSet(viewsets.GenericViewSet):
    permission_classes = [IsAuthenticated, IsOutletUser]

    def get_queryset(self):
        profile = self.request.user.outlet_profile
        return OutletOrder.objects.filter(outlet=profile.outlet).prefetch_related(
            "items__product", "factory"
        )

    @action(detail=False, methods=["get"])
    def profile(self, request):
        profile = request.user.outlet_profile
        return Response(OutletProfileSerializer(profile).data)

    @action(detail=False, methods=["get", "post"])
    def orders(self, request):
        if request.method == "GET":
            queryset = self.get_queryset()
            page = self.paginate_queryset(queryset)
            if page is not None:
                serializer = OutletOrderSerializer(page, many=True)
                return self.get_paginated_response(serializer.data)
            serializer = OutletOrderSerializer(queryset, many=True)
            return Response(serializer.data)

        # POST - create order
        serializer = PortalOrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = request.user.outlet_profile
        items_data = serializer.validated_data.pop("items", [])

        with transaction.atomic():
            order = OutletOrder.objects.create(
                factory=serializer.validated_data["factory"],
                outlet=profile.outlet,
                notes=serializer.validated_data.get("notes", ""),
                created_by=request.user,
                status="pending",
            )
            for item_data in items_data:
                OutletOrderItem.objects.create(outlet_order=order, **item_data)

        log_action(request.user, "create", order)
        return Response(OutletOrderSerializer(order).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.status != "pending":
            return Response(
                {"error": "Only pending orders can be cancelled"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        order.status = "cancelled"
        order.save()
        log_action(request.user, "cancel", order)
        return Response(OutletOrderSerializer(order).data)

    @action(detail=True, methods=["get"])
    def invoice(self, request, pk=None):
        order = self.get_object()
        if order.status != "delivered":
            return Response(
                {"error": "Invoice available only for delivered orders"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        items = []
        total = Decimal("0.00")
        for i, item in enumerate(order.items.all(), 1):
            line_total = item.quantity * item.unit_price
            total += line_total
            items.append({
                "sno": i,
                "product": item.product.name,
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "total": line_total,
            })
        html = render_to_string("portal/invoice.html", {
            "order": order,
            "items": items,
            "total": total,
            "outlet": order.outlet,
        })
        return HttpResponse(html, content_type="text/html; charset=utf-8")
```

**BUG FIX NOTE:** The `orders` action uses both `@action(detail=False, methods=["get", "post"])` and pagination. The `GenericViewSet` needs pagination_class set. We'll handle this DRF pattern correctly — add `pagination_class` from settings default.

- [ ] **Step 3: Write urls.py**

Create `C:\Users\Janak\Desktop\inventory\backend\outlet_profiles\urls.py`:
```python
from django.urls import path
from . import views

urlpatterns = [
    path("portal/profile/", views.PortalViewSet.as_view({"get": "profile"})),
    path("portal/orders/", views.PortalViewSet.as_view({"get": "orders", "post": "orders"})),
    path("portal/orders/<int:pk>/cancel/", views.PortalViewSet.as_view({"post": "cancel"})),
    path("portal/orders/<int:pk>/invoice/", views.PortalViewSet.as_view({"get": "invoice"})),
]
```

- [ ] **Step 4: Commit**

```bash
git add backend/outlet_profiles/serializers.py backend/outlet_profiles/views.py backend/outlet_profiles/urls.py
git commit -m "feat: portal API endpoints for outlet users"
```

---

### Task 4: Invoice template

**Files:**
- Create: `backend/outlet_profiles/templates/portal/invoice.html`

- [ ] **Step 1: Write invoice HTML template**

Create `C:\Users\Janak\Desktop\inventory\backend\outlet_profiles\templates\portal\invoice.html`:
```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Invoice {{ order.order_number }}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Inter', Arial, sans-serif; color: #1e293b; padding: 40px; max-width: 800px; margin: 0 auto; }
  .header { display: flex; justify-content: space-between; align-items: start; margin-bottom: 40px; padding-bottom: 20px; border-bottom: 2px solid #e2e8f0; }
  .header h1 { font-size: 24px; color: #1e40af; }
  .header .inv-number { font-size: 14px; color: #64748b; margin-top: 4px; }
  .outlet-info { margin-bottom: 32px; }
  .outlet-info h2 { font-size: 16px; color: #334155; margin-bottom: 4px; }
  .outlet-info p { font-size: 14px; color: #64748b; line-height: 1.6; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
  th { background: #f1f5f9; text-align: left; padding: 10px 12px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; }
  td { padding: 10px 12px; font-size: 14px; border-bottom: 1px solid #e2e8f0; }
  td:last-child, th:last-child { text-align: right; }
  td:nth-child(3), th:nth-child(3) { text-align: center; }
  .total-row td { font-weight: 700; font-size: 16px; border-bottom: none; padding-top: 16px; }
  .status { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; background: #dcfce7; color: #166534; margin-top: 8px; }
  .footer { margin-top: 48px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center; }
  .actions { margin: 24px 0; text-align: center; }
  .actions button { padding: 10px 24px; background: #1e40af; color: white; border: none; border-radius: 6px; font-size: 14px; cursor: pointer; }
  @media print { .actions { display: none; } body { padding: 20px; } }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>INVOICE</h1>
      <p class="inv-number">{{ order.order_number }}</p>
    </div>
    <div style="text-align:right">
      <p style="font-size:14px;color:#64748b">Date: {{ order.created_at|date:"d M Y" }}</p>
      <span class="status">Delivered</span>
    </div>
  </div>
  <div class="outlet-info">
    <h2>{{ outlet.name }}</h2>
    <p>{{ outlet.address }}<br>{{ outlet.contact }}</p>
  </div>
  <table>
    <thead>
      <tr><th>#</th><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr>
    </thead>
    <tbody>
      {% for item in items %}
      <tr>
        <td>{{ item.sno }}</td>
        <td>{{ item.product }}</td>
        <td>{{ item.quantity }}</td>
        <td>₹{{ item.unit_price }}</td>
        <td>₹{{ item.total }}</td>
      </tr>
      {% endfor %}
    </tbody>
  </table>
  <table>
    <tr class="total-row">
      <td colspan="4" style="text-align:right">Grand Total</td>
      <td>₹{{ total }}</td>
    </tr>
  </table>
  <div class="actions">
    <button onclick="window.print()">Download PDF</button>
  </div>
  <div class="footer">Thank you for your business!</div>
</body>
</html>
```

- [ ] **Step 2: Commit**

```bash
git add backend/outlet_profiles/templates/portal/invoice.html
git commit -m "feat: invoice HTML template with print-to-PDF"
```

---

### Task 5: Admin linking page

**Files:**
- Create: `backend/outlet_profiles/admin.py`

- [ ] **Step 1: Write admin.py**

Create `C:\Users\Janak\Desktop\inventory\backend\outlet_profiles\admin.py`:
```python
from django.contrib import admin
from django.contrib.auth.models import User
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import OutletProfile


class OutletProfileInline(admin.StackedInline):
    model = OutletProfile
    can_delete = False
    verbose_name_plural = "outlet profiles"
    extra = 0
    autocomplete_fields = ["outlet"]


class UserAdmin(BaseUserAdmin):
    inlines = [OutletProfileInline]


admin.site.unregister(User)
admin.site.register(User, UserAdmin)
```

- [ ] **Step 2: Commit**

```bash
git add backend/outlet_profiles/admin.py
git commit -m "feat: admin linking page for outlet profiles"
```

---

### Task 6: Wire backend routes

**Files:**
- Modify: `backend/config/settings.py` (if not already done in Task 1)
- Modify: `backend/config/urls.py`

- [ ] **Step 1: Add URL route for portal**

Edit `C:\Users\Janak\Desktop\inventory\backend\config\urls.py`:
```python
    path("api/v1/", include("dispatch.urls")),
    path("api/v1/", include("outlet_orders.urls")),
    path("api/v1/", include("outlet_profiles.urls")),
]
```

- [ ] **Step 2: Commit**

```bash
git add backend/config/urls.py
git commit -m "feat: wire portal API routes"
```

---

### Task 7: Frontend role-based routing

**Files:**
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/components/layout/AppShell.tsx`

- [ ] **Step 1: Update AppShell to be outlet-aware**

Read the current `C:\Users\Janak\Desktop\inventory\frontend\src\components\layout\AppShell.tsx`. Get the decoded token from localStorage and check if user is outlet.

The AppShell already renders `<Sidebar />` and `<main><Outlet /></main>`. Modify it to:
- Decode JWT token from `localStorage.getItem('access_token')`
- If `is_outlet` is true, render the children without `<Sidebar />`
- Expose `isOutlet` to children if needed

Create/edit `C:\Users\Janak\Desktop\inventory\frontend\src\components\layout\AppShell.tsx`:
```tsx
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

function decodeToken(token: string) {
  try {
    return JSON.parse(atob(token.split('.')[1]))
  } catch {
    return null
  }
}

export default function AppShell() {
  const token = localStorage.getItem('access_token')
  const claims = token ? decodeToken(token) : null
  const isOutlet = claims?.is_outlet === true

  if (isOutlet) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Outlet />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 overflow-auto p-6">
        <Outlet />
      </main>
    </div>
  )
}
```

- [ ] **Step 2: Update App.tsx with outlet routing**

The existing ProtectedRoute checks for the token. The outlet user also needs a token. No changes needed to ProtectedRoute.

Add the OutletDashboard import and route. The outlet dashboard replaces the `/` route for outlet users. But since routing is handled declaratively, we need a wrapper component that checks the token and renders the appropriate dashboard.

Create a `DashboardRouter` component in App.tsx:
```tsx
import { useNavigate } from 'react-router-dom'
// ... other imports
import OutletDashboard from './pages/OutletDashboard'

function decodeToken(token: string) {
  try {
    return JSON.parse(atob(token.split('.')[1]))
  } catch {
    return null
  }
}

function DashboardRouter() {
  const token = localStorage.getItem('access_token')
  const claims = token ? decodeToken(token) : null
  if (claims?.is_outlet) return <OutletDashboard />
  return <Dashboard />
}
```

Then update the route:
```tsx
<Route path="/" element={<DashboardRouter />} />
// Remove or keep: <Route path="/" element={<Dashboard />} />
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/App.tsx frontend/src/components/layout/AppShell.tsx
git commit -m "feat: role-based routing for outlet portal"
```

---

### Task 8: Create OutletDashboard page

**Files:**
- Create: `frontend/src/pages/OutletDashboard.tsx`

- [ ] **Step 1: Write the OutletDashboard component**

Create `C:\Users\Janak\Desktop\inventory\frontend\src\pages\OutletDashboard.tsx`:

```tsx
import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, XCircle, FileText, Package, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import type { OutletOrder, Factory, Product } from '../types'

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

function decodeToken(token: string) {
  try {
    return JSON.parse(atob(token.split('.')[1]))
  } catch {
    return null
  }
}

export default function OutletDashboard() {
  const token = localStorage.getItem('access_token')
  const claims = token ? decodeToken(token) : null
  const outletName = claims?.outlet_name || ''
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [invoiceHtml, setInvoiceHtml] = useState<string | null>(null)
  const [form, setForm] = useState({ factory: '', notes: '', items: [{ product: '', quantity: 0, unit_price: '' }] })
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  // Fetch outlet profile
  const { data: profile } = useQuery({
    queryKey: ['portal-profile'],
    queryFn: async () => {
      const { data } = await api.get('/portal/profile/')
      return data as { outlet_name: string; outlet_address: string; outlet_contact: string }
    },
  })

  // Fetch orders
  const { data: ordersData } = useQuery({
    queryKey: ['portal-orders', page],
    queryFn: async () => {
      const { data } = await api.get(`/portal/orders/?page=${page}`)
      return data as { count: number; results: OutletOrder[]; next: string | null; previous: string | null }
    },
  })

  // Fetch factories
  const { data: factories } = useQuery({
    queryKey: ['factories-list'],
    queryFn: async () => {
      const { data } = await api.get('/factories/?page_size=100')
      return data as { results: Factory[] }
    },
  })

  // Fetch products
  const { data: products } = useQuery({
    queryKey: ['products-list'],
    queryFn: async () => {
      const { data } = await api.get('/products/?page_size=100')
      return data as { results: Product[] }
    },
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/portal/orders/', {
        factory: Number(form.factory),
        notes: form.notes,
        items: form.items.map(i => ({
          product: Number(i.product),
          quantity: Number(i.quantity),
          unit_price: String(i.unit_price),
        })),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portal-orders'] })
      setShowForm(false)
      setForm({ factory: '', notes: '', items: [{ product: '', quantity: 0, unit_price: '' }] })
    },
  })

  const cancelMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.post(`/portal/orders/${id}/cancel/`)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['portal-orders'] }),
  })

  const fetchInvoice = async (id: number) => {
    const { data } = await api.get(`/portal/orders/${id}/invoice/`, { responseType: 'text' })
    setInvoiceHtml(data as string)
  }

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

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    navigate('/login')
  }

  return (
    <div className="max-w-5xl mx-auto p-6 animate-fade-in">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{outletName}</h1>
          {profile && (
            <p className="text-sm text-slate-500 mt-0.5">
              {profile.outlet_address} &middot; {profile.outlet_contact}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> New Order
          </button>
          <button onClick={handleLogout} className="btn-ghost p-2 text-slate-500" title="Logout">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* New Order Form Modal */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up max-w-xl">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">New Order</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="label">Factory</label>
                <select value={form.factory} onChange={(e) => setForm({ ...form, factory: e.target.value })} className="input">
                  <option value="">Select factory...</option>
                  {factories?.results.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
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
              <button onClick={() => createMutation.mutate()} className="btn-primary">Place Order</button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {invoiceHtml && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setInvoiceHtml(null)}>
          <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-slate-200 px-4 py-2 flex justify-end">
              <button onClick={() => setInvoiceHtml(null)} className="btn-ghost text-sm">Close</button>
            </div>
            <iframe srcDoc={invoiceHtml} className="w-full h-[80vh]" title="Invoice" />
          </div>
        </div>
      )}

      {/* Orders Table */}
      <div className="card">
        <div className="px-4 py-3 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-700">My Orders</h2>
        </div>
        <div className="table-container">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="table-header px-4 py-3">Order #</th>
                <th className="table-header px-4 py-3">Date</th>
                <th className="table-header px-4 py-3">Items</th>
                <th className="table-header px-4 py-3">Status</th>
                <th className="table-header px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ordersData?.results.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">{o.order_number}</td>
                  <td className="px-4 py-3 text-slate-600">{new Date(o.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-slate-600">{o.items?.length || 0} items</td>
                  <td className="px-4 py-3"><span className={STATUS_COLORS[o.status] || 'badge-slate'}>{STATUS_LABELS[o.status]}</span></td>
                  <td className="px-4 py-3 text-right">
                    {o.status === 'pending' && (
                      <button onClick={() => cancelMutation.mutate(o.id)} className="btn-ghost p-1.5 text-xs flex items-center gap-1 text-red-500 ml-auto" title="Cancel">
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </button>
                    )}
                    {o.status === 'delivered' && (
                      <button onClick={() => fetchInvoice(o.id)} className="btn-ghost p-1.5 text-xs flex items-center gap-1 text-blue-600 ml-auto" title="Invoice">
                        <FileText className="h-3.5 w-3.5" /> Invoice
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200">
          <button disabled={!ordersData?.previous} onClick={() => setPage(page - 1)} className="btn-secondary text-xs">Previous</button>
          <span className="text-sm text-slate-500">Page {page}</span>
          <button disabled={!ordersData?.next} onClick={() => setPage(page + 1)} className="btn-secondary text-xs">Next</button>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/pages/OutletDashboard.tsx
git commit -m "feat: OutletDashboard page with order form, tracking, and invoices"
```

---

### Task 9: Write backend tests

**Files:**
- Create: `backend/outlet_profiles/tests.py`

- [ ] **Step 1: Write tests**

Create `C:\Users\Janak\Desktop\inventory\backend\outlet_profiles\tests.py`:
```python
from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from factories.models import Factory, Outlet
from outlet_orders.models import OutletOrder
from .models import OutletProfile


class PortalAPITest(APITestCase):
    def setUp(self):
        self.factory = Factory.objects.create(code="THOL", name="Thol Factory")
        self.outlet = Outlet.objects.create(code="CGR", name="CG Road", address="123 Main St", contact="9876543210")
        self.product = Product.objects.create(name="Cake", sku="CK-001", price=100.00)

        # Create outlet user with profile
        self.outlet_user = User.objects.create_user(username="outlet1", password="pass123")
        self.profile = OutletProfile.objects.create(user=self.outlet_user, outlet=self.outlet)

        # Create admin user without profile
        self.admin_user = User.objects.create_user(username="admin", password="pass123")

    def test_profile_endpoint(self):
        self.client.force_authenticate(user=self.outlet_user)
        response = self.client.get("/api/v1/portal/profile/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["outlet_name"], "CG Road")
        self.assertEqual(response.data["outlet_address"], "123 Main St")
        self.assertEqual(response.data["outlet_contact"], "9876543210")

    def test_create_order(self):
        self.client.force_authenticate(user=self.outlet_user)
        data = {
            "factory": self.factory.id,
            "items": [{"product": self.product.id, "quantity": 5, "unit_price": "50.00"}],
        }
        response = self.client.post("/api/v1/portal/orders/", data, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertIn("order_number", response.data)
        self.assertEqual(response.data["status"], "pending")

    def test_list_own_orders(self):
        self.client.force_authenticate(user=self.outlet_user)
        OutletOrder.objects.create(
            factory=self.factory, outlet=self.outlet, status="pending",
            order_number="OO-202606-0001", created_by=self.outlet_user,
        )
        response = self.client.get("/api/v1/portal/orders/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["results"]), 1)

    def test_cancel_own_order(self):
        self.client.force_authenticate(user=self.outlet_user)
        order = OutletOrder.objects.create(
            factory=self.factory, outlet=self.outlet, status="pending",
            order_number="OO-202606-0002", created_by=self.outlet_user,
        )
        response = self.client.post(f"/api/v1/portal/orders/{order.id}/cancel/")
        self.assertEqual(response.status_code, 200)
        order.refresh_from_db()
        self.assertEqual(order.status, "cancelled")

    def test_non_outlet_gets_403(self):
        self.client.force_authenticate(user=self.admin_user)
        response = self.client.get("/api/v1/portal/profile/")
        self.assertEqual(response.status_code, 403)

    def test_invoice_only_for_delivered(self):
        self.client.force_authenticate(user=self.outlet_user)
        order = OutletOrder.objects.create(
            factory=self.factory, outlet=self.outlet, status="pending",
            order_number="OO-202606-0003", created_by=self.outlet_user,
        )
        response = self.client.get(f"/api/v1/portal/orders/{order.id}/invoice/")
        self.assertEqual(response.status_code, 400)
```

- [ ] **Step 2: Run tests**

```bash
Set-Location -LiteralPath "C:\Users\Janak\Desktop\inventory\backend"; & ".\venv\Scripts\python.exe" manage.py test outlet_profiles.tests --verbosity=2 2>&1
```

Expected: All 6 tests pass.

- [ ] **Step 3: Commit**

```bash
git add backend/outlet_profiles/tests.py
git commit -m "test: portal API tests"
```

---

### Task 10: Run all tests and build frontend

- [ ] **Step 1: Run all backend tests**

```bash
Set-Location -LiteralPath "C:\Users\Janak\Desktop\inventory\backend"; & ".\venv\Scripts\python.exe" manage.py test --verbosity=2 2>&1
```

Expected: All tests pass (36 existing + 6 new = 42 total).

- [ ] **Step 2: Build frontend**

```bash
Set-Location -LiteralPath "C:\Users\Janak\Desktop\inventory\frontend"; npm run build 2>&1
```

Expected: Clean build, no TypeScript errors.

- [ ] **Step 3: Commit and push**

```bash
Set-Location -LiteralPath "C:\Users\Janak\Desktop\inventory"
git add backend/outlet_profiles/ backend/config/settings.py backend/config/urls.py backend/config/views.py frontend/src/pages/OutletDashboard.tsx frontend/src/App.tsx frontend/src/components/layout/AppShell.tsx
git commit -m "feat: Phase 4 - Outlet Portal with order placement, tracking, and invoices

- Add outlet_profiles app linking User accounts to Outlets
- Custom JWT token with is_outlet/outlet_id claims
- Portal API endpoints for profile, orders, cancel, invoice
- Invoice HTML template with print-to-PDF
- Admin linking page for outlet profiles
- OutletDashboard frontend page with order form and tracking
- Role-based routing in AppShell (no sidebar for outlet users)
- All backend tests passing, frontend build clean"
git push origin master
```
