from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.db.models import Sum
from .models import GRN, GRNItem
from .serializers import GRNSerializer, GRNItemSerializer
from activity_log.utils import log_action


class GRNViewSet(viewsets.ModelViewSet):
    queryset = GRN.objects.prefetch_related(
        "items__product", "purchase_order__supplier", "warehouse"
    ).all()
    serializer_class = GRNSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["grn_number", "purchase_order__po_number"]
    filterset_fields = ["warehouse"]

    def perform_create(self, serializer):
        from inventory.models import StockBatch, Stock, StockMovement

        grn = serializer.save(created_by=self.request.user)
        po = grn.purchase_order

        with transaction.atomic():
            total_ordered = po.items.aggregate(total=Sum("quantity"))["total"] or 0
            total_received = GRNItem.objects.filter(
                grn__purchase_order=po
            ).exclude(grn=grn).aggregate(total=Sum("quantity_received"))["total"] or 0
            total_received += grn.items.aggregate(total=Sum("quantity_received"))["total"] or 0

            for item in grn.items.all():
                batch, _ = StockBatch.objects.get_or_create(
                    product=item.product,
                    warehouse=grn.warehouse,
                    batch_number=item.batch_number or f"BATCH-{item.product.sku}-{grn.grn_number}",
                    defaults={"cost_price": item.unit_cost, "expiry_date": item.expiry_date},
                )
                batch.quantity += item.quantity_accepted
                batch.save()

                stock, _ = Stock.objects.get_or_create(
                    product=item.product,
                    warehouse=grn.warehouse,
                    defaults={"quantity": 0},
                )
                stock.quantity += item.quantity_accepted
                stock.save()

            if total_received >= total_ordered:
                po.status = "completed"
            else:
                po.status = "partially_received"
            po.save()

        log_action(self.request.user, "receive", grn, {"po_number": po.po_number})

    def perform_destroy(self, instance):
        log_action(self.request.user, "delete", instance)
        instance.delete()
