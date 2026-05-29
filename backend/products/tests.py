from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from .models import Category, Product


class ProductModelTest(TestCase):
    def test_product_creation(self):
        product = Product.objects.create(
            name="Test Widget", sku="WID-001", price=10.99
        )
        self.assertEqual(str(product), "Test Widget (WID-001)")

    def test_category_creation(self):
        parent = Category.objects.create(name="Electronics")
        child = Category.objects.create(name="Laptops", parent=parent)
        self.assertEqual(child.parent.name, "Electronics")


class ProductAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)

    def test_list_products(self):
        Product.objects.create(name="Widget", sku="W-001", price=5.00)
        response = self.client.get("/api/v1/products/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["results"]), 1)

    def test_create_product(self):
        data = {"name": "New Item", "sku": "NI-001", "price": "15.00"}
        response = self.client.post("/api/v1/products/", data)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Product.objects.count(), 1)
