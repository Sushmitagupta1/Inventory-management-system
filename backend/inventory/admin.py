from django.contrib import admin
from .models import Warehouse, Stock


@admin.register(Warehouse)
class WarehouseAdmin(admin.ModelAdmin):
    list_display = ["name", "location", "created_at"]
    search_fields = ["name"]


@admin.register(Stock)
class StockAdmin(admin.ModelAdmin):
    list_display = ["product", "warehouse", "quantity", "reorder_level"]
    list_filter = ["warehouse"]
    search_fields = ["product__name", "product__sku"]
    autocomplete_fields = ["product", "warehouse"]
