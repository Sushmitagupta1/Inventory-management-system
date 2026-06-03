from django.contrib import admin
from .models import Challan, ChallanItem, Wastage


class ChallanItemInline(admin.TabularInline):
    model = ChallanItem
    extra = 1


@admin.register(Challan)
class ChallanAdmin(admin.ModelAdmin):
    list_display = ["challan_number", "source", "outlet", "status", "order_date"]
    list_filter = ["status", "source"]
    inlines = [ChallanItemInline]


@admin.register(Wastage)
class WastageAdmin(admin.ModelAdmin):
    list_display = ["wastage_number", "product", "quantity", "reason", "source", "date"]
    list_filter = ["reason", "source"]
