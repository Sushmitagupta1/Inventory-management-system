from django.contrib import admin
from django.contrib.auth.models import User
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import OutletProfile


class OutletProfileInline(admin.StackedInline):
    model = OutletProfile
    can_delete = False
    verbose_name_plural = "outlet profiles"
    extra = 0
    autocomplete_fields = ["outlet"]


class UserAdmin(BaseUserAdmin):
    inlines = [OutletProfileInline]


admin.site.unregister(User)
admin.site.register(User, UserAdmin)
