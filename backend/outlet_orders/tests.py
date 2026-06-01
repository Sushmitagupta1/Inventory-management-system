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
