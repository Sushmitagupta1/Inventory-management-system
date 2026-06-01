from django.contrib import admin
from .models import PurchaseOrder, PurchaseOrderItem


class PurchaseOrderItemInline(admin.TabularInline):
    model = PurchaseOrderItem
    extra = 1


@admin.register(PurchaseOrder)
class PurchaseOrderAdmin(admin.ModelAdmin):
    list_display = ["po_number", "supplier", "order_date", "status", "total", "expected_delivery_date"]
    list_filter = ["status"]
    search_fields = ["po_number", "supplier__name"]
    inlines = [PurchaseOrderItemInline]
