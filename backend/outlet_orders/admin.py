from django.contrib import admin
from .models import OutletOrder, OutletOrderItem


class OutletOrderItemInline(admin.TabularInline):
    model = OutletOrderItem
    extra = 1


@admin.register(OutletOrder)
class OutletOrderAdmin(admin.ModelAdmin):
    list_display = ["order_number", "outlet", "source", "status", "created_at"]
    list_filter = ["status", "source"]
    inlines = [OutletOrderItemInline]
