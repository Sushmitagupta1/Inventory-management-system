from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone
from .models import OutletOrder, OutletOrderItem
from .serializers import OutletOrderSerializer
from dispatch.models import Challan, ChallanItem
from inventory.models import Stock, StockMovement
from activity_log.utils import log_action


class OutletOrderViewSet(viewsets.ModelViewSet):
    queryset = OutletOrder.objects.prefetch_related(
        "items__product", "source", "outlet"
    ).all()
    serializer_class = OutletOrderSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["order_number", "outlet__name", "source__name"]
    filterset_fields = ["status", "source"]

    def perform_create(self, serializer):
        order = serializer.save(created_by=self.request.user, status="pending")
        log_action(self.request.user, "create", order)

    def perform_destroy(self, instance):
        if instance.status != "pending":
            raise ValidationError("Only pending orders can be deleted")
        instance.delete()

    @action(detail=True, methods=["post"])
    def accept(self, request, pk=None):
        order = self.get_object()

        existing_challan = Challan.objects.filter(outlet_order=order).first()
        if existing_challan:
            return Response(
                {"message": "Challan already exists", "challan_id": existing_challan.id},
                status=status.HTTP_200_OK,
            )

        if order.status != "pending":
            return Response(
                {"error": "Only pending orders can be accepted"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            order.status = "accepted"
            order.save()

            challan = Challan.objects.create(
                source=order.source,
                outlet=order.outlet,
                order_date=order.created_at.date(),
                status="accepted",
                notes=order.notes,
                created_by=request.user,
                outlet_order=order,
            )
            for item in order.items.all():
                ChallanItem.objects.create(
                    challan=challan,
                    product=item.product,
                    ordered_quantity=item.quantity,
                    unit_price=item.unit_price,
                )

        log_action(request.user, "accept", order)
        return Response(OutletOrderSerializer(order).data)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.status not in ("pending", "accepted", "processing"):
            return Response(
                {"error": "Only pending, accepted, or processing orders can be cancelled"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            order.status = "cancelled"
            order.save()

            challan = Challan.objects.filter(outlet_order=order).first()
            if challan and challan.status in ("pending", "accepted"):
                challan.status = "cancelled"
                challan.save()

        log_action(request.user, "cancel", order)
        return Response(OutletOrderSerializer(order).data)

    @action(detail=True, methods=["post"])
    def process(self, request, pk=None):
        order = self.get_object()
        if order.status != "accepted":
            return Response(
                {"error": "Only accepted orders can be processed"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        order.status = "processing"
        order.save()
        log_action(request.user, "process", order)
        return Response(OutletOrderSerializer(order).data)

    @action(detail=True, methods=["post"])
    def out_for_delivery(self, request, pk=None):
        order = self.get_object()
        if order.status != "processing":
            return Response(
                {"error": "Only processing orders can be marked out for delivery"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            order.status = "out_for_delivery"
            order.save()

            challan = Challan.objects.filter(outlet_order=order).first()
            if challan and challan.status == "accepted":
                challan.vehicle_number = request.data.get("vehicle_number", "")
                challan.driver_name = request.data.get("driver_name", "")
                challan.dispatch_date = timezone.now().date()
                challan.dispatch_time = timezone.now().time()
                challan.status = "dispatched"

                for item in challan.items.all():
                    item.dispatched_quantity = item.dispatched_quantity or item.ordered_quantity
                    item.save()
                    try:
                        s = Stock.objects.get(product=item.product, source=challan.source)
                        s.quantity -= item.dispatched_quantity
                        s.save()
                        StockMovement.objects.create(
                            product=item.product,
                            source=challan.source,
                            movement_type="dispatch",
                            quantity_change=-item.dispatched_quantity,
                            reference_type="challan",
                            reference_id=challan.id,
                            created_by=request.user,
                        )
                    except Stock.DoesNotExist:
                        pass

                challan.save()

        log_action(request.user, "out_for_delivery", order)
        return Response(OutletOrderSerializer(order).data)

    @action(detail=True, methods=["post"])
    def mark_delivered(self, request, pk=None):
        order = self.get_object()
        if order.status != "out_for_delivery":
            return Response(
                {"error": "Only orders out for delivery can be marked delivered"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            order.status = "delivered"
            order.save()

            challan = Challan.objects.filter(outlet_order=order).first()
            if challan and challan.status == "dispatched":
                challan.status = "delivered"
                for item in challan.items.all():
                    item.received_quantity = item.dispatched_quantity
                    item.damaged_quantity = 0
                    item.save()
                challan.save()

        log_action(request.user, "deliver", order)
        return Response(OutletOrderSerializer(order).data)
