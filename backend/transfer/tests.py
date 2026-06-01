from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from inventory.models import Warehouse
from factories.models import Factory
from .models import Transfer, TransferItem


class TransferAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.warehouse = Warehouse.objects.create(name="Central WH")
        self.factory = Factory.objects.create(code="THOL", name="Thol Factory")
        self.product = Product.objects.create(name="Flour", sku="FL-001", price=10.00)

    def test_create_transfer(self):
        data = {
            "source_warehouse": self.warehouse.id,
            "destination_factory": self.factory.id,
            "items": [{"product": self.product.id, "quantity": 50}],
        }
        response = self.client.post("/api/v1/transfers/", data, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Transfer.objects.count(), 1)
