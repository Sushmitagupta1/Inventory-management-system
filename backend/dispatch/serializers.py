from rest_framework import serializers
from .models import Challan, ChallanItem, Wastage


class ChallanItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = ChallanItem
        fields = ["id", "challan", "product", "product_name",
                   "ordered_quantity", "dispatched_quantity",
                   "received_quantity", "damaged_quantity", "unit_price"]
        extra_kwargs = {"challan": {"required": False}}


class ChallanSerializer(serializers.ModelSerializer):
    items = ChallanItemSerializer(many=True, required=False)
    factory_name = serializers.CharField(source="factory.name", read_only=True)
    outlet_name = serializers.CharField(source="outlet.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.username", read_only=True)

    class Meta:
        model = Challan
        fields = ["id", "challan_number", "factory", "factory_name",
                   "outlet", "outlet_name", "order_date", "order_time",
                   "status", "vehicle_number", "driver_name",
                   "dispatch_date", "dispatch_time", "notes",
                   "created_by", "created_by_name", "created_at", "items"]
        read_only_fields = ["challan_number", "order_time", "created_by", "created_at"]

    def create(self, validated_data):
        items_data = validated_data.pop("items", [])
        challan = Challan.objects.create(**validated_data)
        for item_data in items_data:
            ChallanItem.objects.create(challan=challan, **item_data)
        return challan


class WastageSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    factory_name = serializers.CharField(source="factory.name", read_only=True)

    class Meta:
        model = Wastage
        fields = ["id", "wastage_number", "factory", "factory_name",
                   "product", "product_name", "quantity", "reason",
                   "date", "notes", "approved_by", "created_at"]
        read_only_fields = ["wastage_number", "created_at"]
