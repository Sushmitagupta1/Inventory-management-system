from django.db import models
from django.conf import settings


class Challan(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("accepted", "Accepted"),
        ("dispatched", "Dispatched"),
        ("delivered", "Delivered"),
        ("disputed", "Disputed"),
        ("cancelled", "Cancelled"),
    ]
    challan_number = models.CharField(max_length=100, unique=True)
    factory = models.ForeignKey(
        "factories.Factory", on_delete=models.CASCADE, related_name="challans"
    )
    outlet = models.ForeignKey(
        "factories.Outlet", on_delete=models.CASCADE, related_name="challans"
    )
    order_date = models.DateField()
    order_time = models.TimeField(auto_now_add=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    vehicle_number = models.CharField(max_length=50, blank=True)
    driver_name = models.CharField(max_length=200, blank=True)
    dispatch_date = models.DateField(null=True, blank=True)
    dispatch_time = models.TimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    outlet_order = models.ForeignKey(
        "outlet_orders.OutletOrder", on_delete=models.SET_NULL, null=True, blank=True, related_name="challans"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"CHL-{self.challan_number} ({self.outlet.name})"

    def save(self, *args, **kwargs):
        if not self.challan_number:
            from datetime import date
            prefix = f"CHL-{date.today().strftime('%Y%m')}-"
            last = Challan.objects.filter(challan_number__startswith=prefix).count() + 1
            self.challan_number = f"{prefix}{last:04d}"
        super().save(*args, **kwargs)


class ChallanItem(models.Model):
    challan = models.ForeignKey(Challan, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey("products.Product", on_delete=models.CASCADE)
    ordered_quantity = models.IntegerField()
    dispatched_quantity = models.IntegerField(default=0)
    received_quantity = models.IntegerField(null=True, blank=True)
    damaged_quantity = models.IntegerField(default=0)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    def __str__(self):
        return f"{self.product.name} x {self.ordered_quantity}"


class Wastage(models.Model):
    REASON_CHOICES = [
        ("production_waste", "Production Waste"),
        ("damage", "Damage"),
        ("expired", "Expired"),
        ("lost", "Lost"),
        ("returned", "Returned"),
    ]
    wastage_number = models.CharField(max_length=100, unique=True)
    factory = models.ForeignKey(
        "factories.Factory", on_delete=models.CASCADE, related_name="wastage_records"
    )
    product = models.ForeignKey("products.Product", on_delete=models.CASCADE)
    quantity = models.IntegerField()
    reason = models.CharField(max_length=20, choices=REASON_CHOICES)
    date = models.DateField(auto_now_add=True)
    notes = models.TextField(blank=True)
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "wastage records"

    def __str__(self):
        return f"WST-{self.wastage_number} ({self.product.name})"

    def save(self, *args, **kwargs):
        if not self.wastage_number:
            from datetime import date
            prefix = f"WST-{date.today().strftime('%Y%m')}-"
            last = Wastage.objects.filter(wastage_number__startswith=prefix).count() + 1
            self.wastage_number = f"{prefix}{last:04d}"
        super().save(*args, **kwargs)
