from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.utils import timezone
from .models import Challan, ChallanItem, Wastage
from .serializers import ChallanSerializer, ChallanItemSerializer, WastageSerializer
from inventory.models import Warehouse, Stock, StockMovement
from activity_log.utils import log_action

CHALLAN_TRANSITIONS = {
    "pending": ["accepted", "cancelled"],
    "accepted": ["dispatched", "cancelled"],
    "dispatched": ["delivered", "disputed"],
    "delivered": [],
    "disputed": [],
}


class ChallanViewSet(viewsets.ModelViewSet):
    queryset = Challan.objects.prefetch_related(
        "items__product", "factory", "outlet"
    ).all()
    serializer_class = ChallanSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["challan_number", "outlet__name", "factory__name"]
    filterset_fields = ["status", "factory"]

    def perform_create(self, serializer):
        challan = serializer.save(created_by=self.request.user)
        log_action(self.request.user, "create", challan)

    def _transition(self, request, pk, target_status):
        challan = self.get_object()
        allowed = CHALLAN_TRANSITIONS.get(challan.status, [])
        if target_status not in allowed:
            return Response(
                {"error": f"Cannot transition from {challan.status} to {target_status}"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        challan.status = target_status
        challan.save()
        log_action(request.user, target_status, challan)
        return Response(ChallanSerializer(challan).data)

    @action(detail=True, methods=["post"])
    def accept(self, request, pk=None):
        return self._transition(request, pk, "accepted")

    @action(detail=True, methods=["post"])
    def mark_dispatched(self, request, pk=None):
        challan = self.get_object()
        if challan.status != "accepted":
            return Response(
                {"error": "Only accepted challans can be dispatched"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        vehicle = request.data.get("vehicle_number", "")
        driver = request.data.get("driver_name", "")
        factory_wh_name = f"{challan.factory.name} - Main"

        with transaction.atomic():
            challan.vehicle_number = vehicle
            challan.driver_name = driver
            challan.dispatch_date = timezone.now().date()
            challan.dispatch_time = timezone.now().time()
            challan.status = "dispatched"

            for item in challan.items.all():
                item.dispatched_quantity = item.dispatched_quantity or item.ordered_quantity
                item.save()

                try:
                    fw = Warehouse.objects.get(name=factory_wh_name)
                    s = Stock.objects.get(product=item.product, warehouse=fw)
                    s.quantity -= item.dispatched_quantity
                    s.save()
                    StockMovement.objects.create(
                        product=item.product,
                        warehouse=fw,
                        movement_type="transfer",
                        quantity_change=-item.dispatched_quantity,
                        reference_type="challan",
                        reference_id=challan.id,
                        created_by=request.user,
                    )
                except (Warehouse.DoesNotExist, Stock.DoesNotExist):
                    pass

            challan.save()

        log_action(request.user, "dispatch", challan)
        return Response(ChallanSerializer(challan).data)

    @action(detail=True, methods=["post"])
    def receive(self, request, pk=None):
        challan = self.get_object()
        if challan.status != "dispatched":
            return Response(
                {"error": "Only dispatched challans can be received"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        with transaction.atomic():
            challan.status = "delivered"
            for item in challan.items.all():
                item.received_quantity = request.data.get(
                    f"received_{item.id}", item.dispatched_quantity
                )
                item.damaged_quantity = request.data.get(
                    f"damaged_{item.id}", 0
                )
                item.save()
            challan.save()
            if challan.outlet_order:
                challan.outlet_order.status = "delivered"
                challan.outlet_order.save()
        log_action(request.user, "receive", challan)
        return Response(ChallanSerializer(challan).data)


class WastageViewSet(viewsets.ModelViewSet):
    queryset = Wastage.objects.select_related("product", "factory").all()
    serializer_class = WastageSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["factory", "reason", "product"]
    search_fields = ["wastage_number", "product__name"]

    def perform_create(self, serializer):
        wastage = serializer.save()
        factory_wh_name = f"{wastage.factory.name} - Main"
        try:
            fw = Warehouse.objects.get(name=factory_wh_name)
            s = Stock.objects.get(product=wastage.product, warehouse=fw)
            s.quantity -= wastage.quantity
            s.save()
            StockMovement.objects.create(
                product=wastage.product,
                warehouse=fw,
                movement_type="wastage",
                quantity_change=-wastage.quantity,
                reference_type="wastage",
                reference_id=wastage.id,
                notes=wastage.reason,
                created_by=self.request.user,
            )
        except (Warehouse.DoesNotExist, Stock.DoesNotExist):
            pass
        log_action(self.request.user, "create", wastage)
