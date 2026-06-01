from rest_framework import serializers
from .models import Warehouse, Stock, StockBatch, StockMovement


class WarehouseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Warehouse
        fields = ["id", "name", "location", "created_at"]


class StockSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    warehouse_name = serializers.CharField(source="warehouse.name", read_only=True)

    class Meta:
        model = Stock
        fields = [
            "id", "product", "product_name", "product_sku",
            "warehouse", "warehouse_name", "quantity",
            "reorder_level", "updated_at",
        ]


class StockAdjustSerializer(serializers.Serializer):
    quantity = serializers.IntegerField()
    reason = serializers.CharField(max_length=500, required=False)


class StockBatchSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    warehouse_name = serializers.CharField(source="warehouse.name", read_only=True)

    class Meta:
        model = StockBatch
        fields = ["id", "product", "product_name", "product_sku",
                   "warehouse", "warehouse_name", "batch_number",
                   "expiry_date", "quantity", "cost_price", "status", "received_date"]


class StockMovementSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    warehouse_name = serializers.CharField(source="warehouse.name", read_only=True)

    class Meta:
        model = StockMovement
        fields = ["id", "product", "product_name", "warehouse", "warehouse_name",
                   "batch", "movement_type", "quantity_change",
                   "reference_type", "reference_id", "notes", "created_by", "created_at"]
        read_only_fields = ["created_by", "created_at"]
