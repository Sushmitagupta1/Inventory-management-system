from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from .models import PurchaseOrder, PurchaseOrderItem
from .serializers import PurchaseOrderSerializer, PurchaseOrderItemSerializer
from inventory.models import Stock


class PurchaseOrderViewSet(viewsets.ModelViewSet):
    queryset = PurchaseOrder.objects.prefetch_related("items__product", "supplier").all()
    serializer_class = PurchaseOrderSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["po_number", "supplier__name"]
    filterset_fields = ["status"]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=["post"])
    def receive(self, request, pk=None):
        po = self.get_object()
        if po.status != "submitted":
            return Response(
                {"error": "Only submitted orders can be received"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        warehouse_id = request.data.get("warehouse_id")
        if not warehouse_id:
            return Response(
                {"error": "warehouse_id is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        with transaction.atomic():
            for item in po.items.all():
                stock, _ = Stock.objects.get_or_create(
                    product=item.product,
                    warehouse_id=warehouse_id,
                    defaults={"quantity": 0},
                )
                stock.quantity += item.quantity
                stock.save()
            po.status = "received"
            po.save()
        return Response(PurchaseOrderSerializer(po).data)


class PurchaseOrderItemViewSet(viewsets.ModelViewSet):
    queryset = PurchaseOrderItem.objects.select_related("product").all()
    serializer_class = PurchaseOrderItemSerializer
    permission_classes = [IsAuthenticated]
