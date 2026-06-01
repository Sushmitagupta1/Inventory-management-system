from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from .models import Factory, Outlet


class FactoryModelTest(TestCase):
    def test_factory_creation(self):
        factory = Factory.objects.create(code="THOL", name="Thol Factory")
        self.assertEqual(str(factory), "THOL - Thol Factory")


class OutletModelTest(TestCase):
    def test_outlet_creation(self):
        outlet = Outlet.objects.create(code="SBR", name="SBR Restaurant", outlet_type="restaurant")
        self.assertEqual(str(outlet), "SBR - SBR Restaurant")


class FactoryAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)

    def test_list_factories(self):
        Factory.objects.create(code="THOL", name="Thol Factory")
        response = self.client.get("/api/v1/factories/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["results"]), 1)

    def test_create_factory(self):
        data = {"code": "VASTRA", "name": "Vastrapur Factory"}
        response = self.client.post("/api/v1/factories/", data)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Factory.objects.count(), 1)


class OutletAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)

    def test_list_outlets(self):
        Outlet.objects.create(code="SBR", name="SBR Restaurant")
        response = self.client.get("/api/v1/outlets/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["results"]), 1)

    def test_create_outlet(self):
        data = {"code": "SBR", "name": "SBR Restaurant", "outlet_type": "restaurant"}
        response = self.client.post("/api/v1/outlets/", data)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Outlet.objects.count(), 1)
