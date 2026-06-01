from django.db import models
from django.conf import settings


class GRN(models.Model):
    grn_number = models.CharField(max_length=100, unique=True)
    purchase_order = models.ForeignKey(
        "purchases.PurchaseOrder", on_delete=models.CASCADE, related_name="grns"
    )
    warehouse = models.ForeignKey(
        "inventory.Warehouse", on_delete=models.CASCADE
    )
    received_date = models.DateField(auto_now_add=True)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Goods Receipt Note"
        verbose_name_plural = "Goods Receipt Notes"

    def __str__(self):
        return f"GRN-{self.grn_number} (PO: {self.purchase_order.po_number})"

    def save(self, *args, **kwargs):
        if not self.grn_number:
            today = self.received_date or __import__("datetime").date.today()
            prefix = f"GRN-{today.strftime('%Y%m%d')}-"
            last = GRN.objects.filter(grn_number__startswith=prefix).count() + 1
            self.grn_number = f"{prefix}{last:04d}"
        super().save(*args, **kwargs)


class GRNItem(models.Model):
    grn = models.ForeignKey(GRN, on_delete=models.CASCADE, related_name="items")
    po_item = models.ForeignKey(
        "purchases.PurchaseOrderItem", on_delete=models.CASCADE
    )
    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE
    )
    quantity_received = models.IntegerField()
    quantity_accepted = models.IntegerField()
    quantity_rejected = models.IntegerField(default=0)
    batch_number = models.CharField(max_length=100, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2)

    def __str__(self):
        return f"{self.product.name} x {self.quantity_received}"
