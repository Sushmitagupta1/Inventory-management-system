from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from .models import Supplier


class SupplierAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)

    def test_create_supplier(self):
        data = {"name": "Acme Corp", "email": "acme@example.com", "gst_number": "27AAACO1234A1Z5"}
        response = self.client.post("/api/v1/suppliers/", data)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Supplier.objects.count(), 1)

    def test_list_suppliers(self):
        Supplier.objects.create(name="Beta Inc")
        response = self.client.get("/api/v1/suppliers/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["results"]), 1)
