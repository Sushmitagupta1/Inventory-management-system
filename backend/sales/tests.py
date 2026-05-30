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
