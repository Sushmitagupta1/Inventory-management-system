from django.db import models
from django.conf import settings


class OutletProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name="outlet_profile"
    )
    outlet = models.ForeignKey(
        "factories.Outlet", on_delete=models.CASCADE,
        related_name="profiles"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} → {self.outlet.name}"
