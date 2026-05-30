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
