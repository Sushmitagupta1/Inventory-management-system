from django.contrib import admin
from .models import Factory, Outlet


@admin.register(Factory)
class FactoryAdmin(admin.ModelAdmin):
    list_display = ["code", "name", "manager_name", "contact", "is_active"]
    list_filter = ["is_active"]
    search_fields = ["code", "name", "manager_name"]


@admin.register(Outlet)
class OutletAdmin(admin.ModelAdmin):
    list_display = ["code", "name", "outlet_type", "contact", "is_active"]
    list_filter = ["outlet_type", "is_active"]
    search_fields = ["code", "name"]
