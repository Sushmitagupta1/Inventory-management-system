from rest_framework import serializers
from .models import Barcode


class BarcodeSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = Barcode
        fields = ["id", "product", "product_name", "code", "format", "image", "created_at"]
        read_only_fields = ["image"]
