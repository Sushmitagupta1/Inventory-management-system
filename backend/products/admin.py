from django.contrib import admin
from .models import Category, Product


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "parent", "created_at"]
    list_filter = ["parent"]
    search_fields = ["name"]


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["name", "sku", "product_type", "category", "unit", "price"]
    list_filter = ["product_type", "category", "unit"]
    search_fields = ["name", "sku"]
    autocomplete_fields = ["category"]
