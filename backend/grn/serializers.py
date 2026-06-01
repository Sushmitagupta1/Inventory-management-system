from rest_framework import serializers
from .models import GRN, GRNItem


class GRNItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = GRNItem
        fields = ["id", "grn", "po_item", "product", "product_name",
                   "quantity_received", "quantity_accepted", "quantity_rejected",
                   "batch_number", "expiry_date", "unit_cost"]
        extra_kwargs = {"grn": {"required": False}}


class GRNSerializer(serializers.ModelSerializer):
    items = GRNItemSerializer(many=True, required=False)
    po_number = serializers.CharField(source="purchase_order.po_number", read_only=True)
    warehouse_name = serializers.CharField(source="warehouse.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.username", read_only=True)

    class Meta:
        model = GRN
        fields = ["id", "grn_number", "purchase_order", "po_number",
                   "warehouse", "warehouse_name", "received_date", "notes",
                   "created_by", "created_by_name", "created_at", "items"]
        read_only_fields = ["grn_number", "created_by", "created_at"]

    def create(self, validated_data):
        items_data = validated_data.pop("items", [])
        grn = GRN.objects.create(**validated_data)
        for item_data in items_data:
            GRNItem.objects.create(grn=grn, **item_data)
        return grn
