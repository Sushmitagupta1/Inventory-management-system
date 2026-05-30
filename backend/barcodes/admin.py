from django.contrib import admin
from .models import Barcode


@admin.register(Barcode)
class BarcodeAdmin(admin.ModelAdmin):
    list_display = ["code", "product", "format", "created_at"]
    search_fields = ["code", "product__name"]
    autocomplete_fields = ["product"]
