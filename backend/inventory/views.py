from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import F
from .models import Warehouse, Stock, StockBatch, StockMovement
from .serializers import WarehouseSerializer, StockSerializer, StockAdjustSerializer, StockBatchSerializer, StockMovementSerializer


class WarehouseViewSet(viewsets.ModelViewSet):
    queryset = Warehouse.objects.all()
    serializer_class = WarehouseSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["name"]


class StockViewSet(viewsets.ModelViewSet):
    queryset = Stock.objects.select_related("product", "warehouse").all()
    serializer_class = StockSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["warehouse", "product"]

    @action(detail=False, methods=["get"])
    def alerts(self, request):
        threshold = request.query_params.get("reorder", "false").lower() == "true"
        if threshold:
            qs = self.get_queryset().filter(quantity__lte=F("reorder_level"))
        else:
            min_qty = int(request.query_params.get("min", "0"))
            qs = self.get_queryset().filter(quantity__lte=min_qty)
        page = self.paginate_queryset(qs)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)

    @action(detail=True, methods=["patch"])
    def adjust(self, request, pk=None):
        stock = self.get_object()
        serializer = StockAdjustSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        stock.quantity += serializer.validated_data["quantity"]
        stock.save()
        return Response(StockSerializer(stock).data, status=status.HTTP_200_OK)


class StockBatchViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = StockBatch.objects.select_related("product", "warehouse").all()
    serializer_class = StockBatchSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["product", "warehouse", "status"]
    search_fields = ["batch_number", "product__name"]


class StockMovementViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = StockMovement.objects.select_related("product", "warehouse", "batch").all()
    serializer_class = StockMovementSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["product", "warehouse", "movement_type"]
