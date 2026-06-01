from django.contrib import admin
from .models import ActivityLog


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = ["action_type", "model_name", "object_repr", "user", "created_at"]
    list_filter = ["action_type", "model_name"]
    search_fields = ["object_repr"]
    readonly_fields = ["user", "action_type", "model_name", "object_id", "object_repr", "details", "created_at"]
