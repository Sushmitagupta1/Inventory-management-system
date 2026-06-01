from django.test import TestCase
from rest_framework.test import APITestCase
from django.contrib.auth.models import User
from products.models import Product
from suppliers.models import Supplier
from inventory.models import Warehouse, Stock
from .models import PurchaseOrder, PurchaseOrderItem


class PurchaseAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="testpass")
        self.client.force_authenticate(user=self.user)
        self.supplier = Supplier.objects.create(name="Acme")
        self.product = Product.objects.create(name="Widget", sku="W-001", price=10.00)
        self.warehouse = Warehouse.objects.create(name="Main")

    def test_create_po(self):
        data = {"supplier": self.supplier.id, "status": "draft"}
        response = self.client.post("/api/v1/purchase-orders/", data)
        self.assertEqual(response.status_code, 201)
        self.assertIn("po_number", response.data)

    def test_po_workflow(self):
        po = PurchaseOrder.objects.create(supplier=self.supplier, status="draft")
        PurchaseOrderItem.objects.create(purchase_order=po, product=self.product, quantity=10, unit_price=5.00)
        r = self.client.post(f"/api/v1/purchase-orders/{po.id}/submit/")
        self.assertEqual(r.status_code, 200)
        po.refresh_from_db()
        self.assertEqual(po.status, "pending_approval")
        r = self.client.post(f"/api/v1/purchase-orders/{po.id}/approve/")
        self.assertEqual(r.status_code, 200)
        po.refresh_from_db()
        self.assertEqual(po.status, "approved")
        r = self.client.post(f"/api/v1/purchase-orders/{po.id}/order/")
        self.assertEqual(r.status_code, 200)
        po.refresh_from_db()
        self.assertEqual(po.status, "ordered")

    def test_cannot_receive_unapproved_po(self):
        po = PurchaseOrder.objects.create(supplier=self.supplier, status="draft")
        r = self.client.post(f"/api/v1/purchase-orders/{po.id}/receive/", {"warehouse_id": self.warehouse.id})
        self.assertEqual(r.status_code, 400)

    def test_po_pdf(self):
        po = PurchaseOrder.objects.create(supplier=self.supplier, status="draft")
        PurchaseOrderItem.objects.create(purchase_order=po, product=self.product, quantity=5, unit_price=10)
        r = self.client.get(f"/api/v1/purchase-orders/{po.id}/pdf/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r["Content-Type"], "application/pdf")
