from django.conf import settings
from django.db import models


class Stock(models.Model):
    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="stock_items"
    )
    source = models.ForeignKey(
        "sources.Source", on_delete=models.CASCADE, related_name="stock_items"
    )
    quantity = models.IntegerField(default=0)
    reorder_level = models.IntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "stock"
        unique_together = ["product", "source"]
        ordering = ["product__name"]

    def __str__(self):
        return f"{self.product} @ {self.source.name}: {self.quantity}"


class StockBatch(models.Model):
    STATUS_CHOICES = [
        ("available", "Available"),
        ("reserved", "Reserved"),
        ("damaged", "Damaged"),
        ("expired", "Expired"),
    ]
    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="stock_batches"
    )
    source = models.ForeignKey(
        "sources.Source", on_delete=models.CASCADE, related_name="stock_batches"
    )
    batch_number = models.CharField(max_length=100, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    quantity = models.IntegerField(default=0)
    cost_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="available")
    received_date = models.DateField(auto_now_add=True)

    class Meta:
        ordering = ["-received_date"]
        unique_together = ["product", "source", "batch_number"]

    def __str__(self):
        return f"{self.product.name} batch {self.batch_number} @ {self.source.name}"


class StockMovement(models.Model):
    MOVEMENT_TYPES = [
        ("adjustment", "Adjustment"),
        ("dispatch", "Dispatch"),
        ("wastage", "Wastage"),
        ("return", "Return"),
    ]
    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="stock_movements"
    )
    source = models.ForeignKey(
        "sources.Source", on_delete=models.CASCADE, related_name="stock_movements"
    )
    batch = models.ForeignKey(
        StockBatch, on_delete=models.SET_NULL, null=True, blank=True, related_name="movements"
    )
    movement_type = models.CharField(max_length=20, choices=MOVEMENT_TYPES)
    quantity_change = models.IntegerField()
    reference_type = models.CharField(max_length=50, blank=True)
    reference_id = models.IntegerField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.movement_type}: {self.product.name} x {self.quantity_change}"
