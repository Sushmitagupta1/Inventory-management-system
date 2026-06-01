from rest_framework import serializers
from .models import Transfer, TransferItem


class TransferItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = TransferItem
        fields = ["id", "product", "product_name", "quantity", "batch_number"]


class TransferSerializer(serializers.ModelSerializer):
    items = TransferItemSerializer(many=True)
    source_warehouse_name = serializers.CharField(source="source_warehouse.name", read_only=True)
    destination_factory_name = serializers.CharField(source="destination_factory.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.username", read_only=True)

    class Meta:
        model = Transfer
        fields = ["id", "transfer_number", "source_warehouse", "source_warehouse_name",
                   "destination_factory", "destination_factory_name", "notes",
                   "created_by", "created_by_name", "created_at", "items"]
        read_only_fields = ["transfer_number", "created_by", "created_at"]

    def create(self, validated_data):
        items_data = validated_data.pop("items", [])
        transfer = Transfer.objects.create(**validated_data)
        for item_data in items_data:
            TransferItem.objects.create(transfer=transfer, **item_data)
        return transfer
