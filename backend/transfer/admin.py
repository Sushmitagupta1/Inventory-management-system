from django.contrib import admin
from .models import Transfer, TransferItem


class TransferItemInline(admin.TabularInline):
    model = TransferItem
    extra = 1


@admin.register(Transfer)
class TransferAdmin(admin.ModelAdmin):
    list_display = ["transfer_number", "source_warehouse", "destination_factory", "created_at"]
    inlines = [TransferItemInline]
