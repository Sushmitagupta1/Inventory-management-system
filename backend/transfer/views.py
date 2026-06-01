from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.db.models import Sum
from .models import Transfer, TransferItem
from .serializers import TransferSerializer, TransferItemSerializer
from inventory.models import Warehouse, Stock, StockMovement


class TransferViewSet(viewsets.ModelViewSet):
    queryset = Transfer.objects.prefetch_related(
        "items__product", "source_warehouse", "destination_factory"
    ).all()
    serializer_class = TransferSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["transfer_number"]

    def perform_create(self, serializer):
        transfer = serializer.save(created_by=self.request.user)

        with transaction.atomic():
            dest_warehouse_name = f"{transfer.destination_factory.name} - Main"
            dest_warehouse, _ = Warehouse.objects.get_or_create(
                name=dest_warehouse_name,
                defaults={"location": transfer.destination_factory.address},
            )

            for item in transfer.items.all():
                src_stock = Stock.objects.get_or_create(
                    product=item.product,
                    warehouse=transfer.source_warehouse,
                    defaults={"quantity": 0},
                )[0]
                src_stock.quantity -= item.quantity
                src_stock.save()

                dst_stock = Stock.objects.get_or_create(
                    product=item.product,
                    warehouse=dest_warehouse,
                    defaults={"quantity": 0},
                )[0]
                dst_stock.quantity += item.quantity
                dst_stock.save()

                StockMovement.objects.create(
                    product=item.product,
                    warehouse=transfer.source_warehouse,
                    movement_type="transfer",
                    quantity_change=-item.quantity,
                    reference_type="transfer",
                    reference_id=transfer.id,
                    created_by=self.request.user,
                )
                StockMovement.objects.create(
                    product=item.product,
                    warehouse=dest_warehouse,
                    movement_type="transfer",
                    quantity_change=item.quantity,
                    reference_type="transfer",
                    reference_id=transfer.id,
                    created_by=self.request.user,
                )
