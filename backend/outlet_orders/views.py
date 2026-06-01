from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
from django.db import transaction
from .models import OutletOrder, OutletOrderItem
from .serializers import OutletOrderSerializer
from dispatch.models import Challan, ChallanItem
from activity_log.utils import log_action


class OutletOrderViewSet(viewsets.ModelViewSet):
    queryset = OutletOrder.objects.prefetch_related(
        "items__product", "factory", "outlet"
    ).all()
    serializer_class = OutletOrderSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["order_number", "outlet__name", "factory__name"]
    filterset_fields = ["status", "factory"]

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

        # Idempotent: check if Challan already exists first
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
                factory=order.factory,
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
        if order.status not in ("pending", "accepted"):
            return Response(
                {"error": "Only pending or accepted orders can be cancelled"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            order.status = "cancelled"
            order.save()

            # Cascade cancel to linked Challan if not yet dispatched
            challan = Challan.objects.filter(outlet_order=order).first()
            if challan and challan.status in ("pending", "accepted"):
                challan.status = "cancelled"
                challan.save()

        log_action(request.user, "cancel", order)
        return Response(OutletOrderSerializer(order).data)
