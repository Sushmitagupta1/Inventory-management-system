from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.db.models import F
from .models import SalesOrder, SalesOrderItem
from .serializers import SalesOrderSerializer
from inventory.models import Stock


class SalesOrderViewSet(viewsets.ModelViewSet):
    queryset = SalesOrder.objects.prefetch_related("items__product").all()
    serializer_class = SalesOrderSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["so_number", "customer_name"]
    filterset_fields = ["status"]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=["post"])
    def ship(self, request, pk=None):
        so = self.get_object()
        if so.status != "confirmed":
            return Response(
                {"error": "Only confirmed orders can be shipped"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        warehouse_id = request.data.get("warehouse_id")
        if not warehouse_id:
            return Response(
                {"error": "warehouse_id is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        with transaction.atomic():
            for item in so.items.all():
                stock = Stock.objects.filter(
                    product=item.product, warehouse_id=warehouse_id
                ).first()
                if not stock or stock.quantity < item.quantity:
                    return Response(
                        {"error": f"Insufficient stock for {item.product.name}"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                stock.quantity -= item.quantity
                stock.save()
            so.status = "shipped"
            so.save()
        return Response(SalesOrderSerializer(so).data)
