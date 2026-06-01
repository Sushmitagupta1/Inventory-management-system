from rest_framework import serializers
from .models import PurchaseOrder, PurchaseOrderItem


class PurchaseOrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = PurchaseOrderItem
        fields = ["id", "product", "product_name", "quantity", "unit_price"]


class PurchaseOrderSerializer(serializers.ModelSerializer):
    items = PurchaseOrderItemSerializer(many=True, read_only=True)
    supplier_name = serializers.CharField(source="supplier.name", read_only=True)

    class Meta:
        model = PurchaseOrder
        fields = [
            "id", "po_number", "supplier", "supplier_name",
            "order_date", "status", "total", "notes", "created_by", "created_at", "items",
            "expected_delivery_date", "tax_percent", "tax_amount", "subtotal",
            "approved_by", "approved_at",
        ]
        read_only_fields = ["po_number", "total", "subtotal", "tax_amount", "created_by", "created_at"]
