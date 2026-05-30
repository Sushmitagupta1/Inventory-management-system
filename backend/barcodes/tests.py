from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from .models import Barcode


class BarcodeAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.product = Product.objects.create(name="Widget", sku="W-001", price=5.00)

    def test_generate_barcode(self):
        data = {"product": self.product.id, "code": "123456789", "format": "code128"}
        response = self.client.post("/api/v1/barcodes/", data)
        self.assertEqual(response.status_code, 201)
        self.assertIn("image", response.data)

    def test_lookup_by_code(self):
        Barcode.objects.create(product=self.product, code="BARCODE-001")
        response = self.client.get("/api/v1/barcodes/BARCODE-001/lookup/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["name"], "Widget")
