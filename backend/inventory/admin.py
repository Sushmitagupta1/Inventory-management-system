from django.contrib import admin
from .models import Stock


@admin.register(Stock)
class StockAdmin(admin.ModelAdmin):
    list_display = ["product", "source", "quantity", "reorder_level"]
    list_filter = ["source"]
    search_fields = ["product__name", "product__sku"]
    autocomplete_fields = ["product", "source"]
