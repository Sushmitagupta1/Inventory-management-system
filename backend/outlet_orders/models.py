from django.db import models
from django.conf import settings


class OutletOrder(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("accepted", "Accepted"),
        ("processing", "Processing"),
        ("out_for_delivery", "Out for Delivery"),
        ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
    ]
    order_number = models.CharField(max_length=100, unique=True)
    source = models.ForeignKey(
        "sources.Source", on_delete=models.CASCADE, related_name="outlet_orders"
    )
    outlet = models.ForeignKey(
        "sources.Outlet", on_delete=models.CASCADE, related_name="outlet_orders"
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.order_number} ({self.outlet.name})"

    def save(self, *args, **kwargs):
        if not self.order_number:
            from datetime import date
            prefix = f"OO-{date.today().strftime('%Y%m')}-"
            last = OutletOrder.objects.filter(order_number__startswith=prefix).count() + 1
            self.order_number = f"{prefix}{last:04d}"
        super().save(*args, **kwargs)


class OutletOrderItem(models.Model):
    outlet_order = models.ForeignKey(
        OutletOrder, on_delete=models.CASCADE, related_name="items"
    )
    product = models.ForeignKey("products.Product", on_delete=models.CASCADE)
    quantity = models.IntegerField()
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)

    def __str__(self):
        return f"{self.product.name} x {self.quantity}"
