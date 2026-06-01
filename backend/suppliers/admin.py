from django.contrib import admin
from .models import Supplier


@admin.register(Supplier)
class SupplierAdmin(admin.ModelAdmin):
    list_display = ["name", "contact_person", "email", "phone", "gst_number", "rating", "is_active"]
    list_filter = ["is_active", "rating"]
    search_fields = ["name", "contact_person"]
