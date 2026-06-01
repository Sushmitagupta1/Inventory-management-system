from django.contrib import admin
from .models import GRN, GRNItem


class GRNItemInline(admin.TabularInline):
    model = GRNItem
    readonly_fields = ["product", "quantity_received", "quantity_accepted", "batch_number", "unit_cost"]
    can_delete = False
    extra = 0


@admin.register(GRN)
class GRNAdmin(admin.ModelAdmin):
    list_display = ["grn_number", "purchase_order", "warehouse", "received_date", "created_by"]
    list_filter = ["warehouse"]
    search_fields = ["grn_number", "purchase_order__po_number"]
    inlines = [GRNItemInline]
    readonly_fields = ["grn_number", "created_by", "created_at"]
