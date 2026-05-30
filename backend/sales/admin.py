from django.contrib import admin
from .models import SalesOrder, SalesOrderItem


class SalesOrderItemInline(admin.TabularInline):
    model = SalesOrderItem
    extra = 1


@admin.register(SalesOrder)
class SalesOrderAdmin(admin.ModelAdmin):
    list_display = ["so_number", "customer_name", "order_date", "status", "total"]
    list_filter = ["status"]
    search_fields = ["so_number", "customer_name"]
    inlines = [SalesOrderItemInline]
