from rest_framework import serializers
from .models import OutletOrder, OutletOrderItem


class OutletOrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = OutletOrderItem
        fields = ["id", "product", "product_name", "quantity", "unit_price"]


class OutletOrderSerializer(serializers.ModelSerializer):
    items = OutletOrderItemSerializer(many=True, required=False)
    factory_name = serializers.CharField(source="factory.name", read_only=True)
    outlet_name = serializers.CharField(source="outlet.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.username", read_only=True)

    class Meta:
        model = OutletOrder
        fields = ["id", "order_number", "factory", "factory_name",
                   "outlet", "outlet_name", "status", "notes",
                   "created_by", "created_by_name", "created_at", "updated_at", "items"]
        read_only_fields = ["order_number", "status", "created_by", "created_at", "updated_at"]

    def create(self, validated_data):
        items_data = validated_data.pop("items", [])
        order = OutletOrder.objects.create(**validated_data)
        for item_data in items_data:
            OutletOrderItem.objects.create(outlet_order=order, **item_data)
        return order
