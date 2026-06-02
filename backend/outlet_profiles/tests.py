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

        self.outlet_user = User.objects.create_user(username="outlet1", password="pass123")
        self.profile = OutletProfile.objects.create(user=self.outlet_user, outlet=self.outlet)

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
