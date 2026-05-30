from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User


class ReportAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)

    def test_inventory_report_pdf(self):
        response = self.client.get("/api/v1/reports/inventory/", {"fmt": "pdf"})
        if response.status_code != 200:
            print(f"Response status: {response.status_code}")
            print(f"Response content: {response.content[:500]}")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/pdf")
