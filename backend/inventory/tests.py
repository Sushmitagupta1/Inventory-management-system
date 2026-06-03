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
