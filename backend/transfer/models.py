from django.db import models
from django.conf import settings


class Transfer(models.Model):
    transfer_number = models.CharField(max_length=100, unique=True)
    source_warehouse = models.ForeignKey(
        "inventory.Warehouse", on_delete=models.CASCADE, related_name="transfers_out"
    )
    destination_factory = models.ForeignKey(
        "factories.Factory", on_delete=models.CASCADE, related_name="transfers_in"
    )
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"TRF-{self.transfer_number}"

    def save(self, *args, **kwargs):
        if not self.transfer_number:
            from datetime import date
            prefix = f"TRF-{date.today().strftime('%Y%m')}-"
            last = Transfer.objects.filter(transfer_number__startswith=prefix).count() + 1
            self.transfer_number = f"{prefix}{last:04d}"
        super().save(*args, **kwargs)


class TransferItem(models.Model):
    transfer = models.ForeignKey(Transfer, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey("products.Product", on_delete=models.CASCADE)
    quantity = models.IntegerField()
    batch_number = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return f"{self.product.name} x {self.quantity}"
