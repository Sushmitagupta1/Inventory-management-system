from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from suppliers.models import Supplier
from inventory.models import Warehouse
from purchases.models import PurchaseOrder, PurchaseOrderItem
from .models import GRN


class GRNAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.supplier = Supplier.objects.create(name="Acme")
        self.product = Product.objects.create(name="Widget", sku="W-001", price=10.00)
        self.warehouse = Warehouse.objects.create(name="Main")
        self.po = PurchaseOrder.objects.create(supplier=self.supplier, status="ordered")
        PurchaseOrderItem.objects.create(purchase_order=self.po, product=self.product, quantity=10, unit_price=5.00)

    def test_create_grn(self):
        data = {
            "purchase_order": self.po.id,
            "warehouse": self.warehouse.id,
        }
        response = self.client.post("/api/v1/grns/", data, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertIn("grn_number", response.data)

    def test_grn_updates_po_status(self):
        data = {
            "purchase_order": self.po.id,
            "warehouse": self.warehouse.id,
            "items": [
                {
                    "po_item": self.po.items.first().id,
                    "product": self.product.id,
                    "quantity_received": 10,
                    "quantity_accepted": 10,
                    "unit_cost": "5.00",
                }
            ],
        }
        self.client.post("/api/v1/grns/", data, format="json")
        self.po.refresh_from_db()
        self.assertEqual(self.po.status, "completed")

    def test_grn_creates_stock(self):
        from inventory.models import Stock
        data = {
            "purchase_order": self.po.id,
            "warehouse": self.warehouse.id,
            "items": [
                {
                    "po_item": self.po.items.first().id,
                    "product": self.product.id,
                    "quantity_received": 10,
                    "quantity_accepted": 10,
                    "unit_cost": "5.00",
                }
            ],
        }
        self.client.post("/api/v1/grns/", data, format="json")
        stock = Stock.objects.get(product=self.product, warehouse=self.warehouse)
        self.assertEqual(stock.quantity, 10)
