from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from sources.models import Source, Outlet
from products.models import Category, Product
from inventory.models import Stock
from dispatch.models import Challan, ChallanItem
from outlet_orders.models import OutletOrder, OutletOrderItem


class ReportAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.source = Source.objects.create(code="THOL", name="Thol")
        self.outlet = Outlet.objects.create(code="OUT1", name="Test Outlet")
        self.cat = Category.objects.create(name="Cakes")
        self.product = Product.objects.create(
            name="Black Forest", sku="BF001", category=self.cat,
            unit="nos", price=1000, product_type="finished_good"
        )

    def test_dispatch_report_pdf(self):
        order = OutletOrder.objects.create(
            order_number="OO-TEST-001", source=self.source, outlet=self.outlet,
            created_by=self.user, status="delivered"
        )
        OutletOrderItem.objects.create(outlet_order=order, product=self.product, quantity=5, unit_price=1000)
        challan = Challan.objects.create(
            challan_number="CH-TEST-001", source=self.source, outlet=self.outlet,
            outlet_order=order, status="delivered", order_date="2026-06-02"
        )
        ChallanItem.objects.create(
            challan=challan, product=self.product,
            ordered_quantity=5, dispatched_quantity=5, unit_price=1000
        )
        Stock.objects.create(product=self.product, source=self.source, quantity=20)

        response = self.client.get("/api/v1/reports/inventory/", {"fmt": "pdf"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/pdf")

    def test_dispatch_report_xlsx(self):
        order = OutletOrder.objects.create(
            order_number="OO-TEST-002", source=self.source, outlet=self.outlet,
            created_by=self.user, status="delivered"
        )
        OutletOrderItem.objects.create(outlet_order=order, product=self.product, quantity=3, unit_price=500)
        challan = Challan.objects.create(
            challan_number="CH-TEST-002", source=self.source, outlet=self.outlet,
            outlet_order=order, status="dispatched", order_date="2026-06-02"
        )
        ChallanItem.objects.create(
            challan=challan, product=self.product,
            ordered_quantity=3, dispatched_quantity=3, unit_price=500
        )
        Stock.objects.create(product=self.product, source=self.source, quantity=15)

        response = self.client.get("/api/v1/reports/inventory/", {"fmt": "xlsx"})
        self.assertEqual(response.status_code, 200)
        self.assertIn("spreadsheetml", response["Content-Type"])
