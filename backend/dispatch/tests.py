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
