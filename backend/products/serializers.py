from rest_framework import serializers
from .models import Category, Product


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "parent", "created_at", "updated_at"]


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = Product
        fields = [
            "id", "name", "sku", "description", "unit", "product_type",
            "price",
            "min_stock_level", "cost_price", "hsn_code",
            "category", "category_name", "created_at", "updated_at",
        ]
        extra_kwargs = {
            "price": {"min_value": 0},
            "sku": {"required": True},
        }
