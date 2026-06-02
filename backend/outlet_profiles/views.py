from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, BasePermission
from django.db import transaction
from django.template.loader import render_to_string
from django.http import HttpResponse
from decimal import Decimal
from .models import OutletProfile
from .serializers import OutletProfileSerializer, PortalOrderCreateSerializer
from outlet_orders.models import OutletOrder, OutletOrderItem
from outlet_orders.serializers import OutletOrderSerializer
from activity_log.utils import log_action


class IsOutletUser(BasePermission):
    def has_permission(self, request, view):
        return hasattr(request.user, "outlet_profile")


class PortalViewSet(viewsets.GenericViewSet):
    permission_classes = [IsAuthenticated, IsOutletUser]

    def get_queryset(self):
        profile = self.request.user.outlet_profile
        return OutletOrder.objects.filter(outlet=profile.outlet).prefetch_related(
            "items__product", "factory"
        )

    @action(detail=False, methods=["get"])
    def profile(self, request):
        profile = request.user.outlet_profile
        return Response(OutletProfileSerializer(profile).data)

    @action(detail=False, methods=["get", "post"])
    def orders(self, request):
        if request.method == "GET":
            queryset = self.get_queryset()
            page = self.paginate_queryset(queryset)
            if page is not None:
                serializer = OutletOrderSerializer(page, many=True)
                return self.get_paginated_response(serializer.data)
            serializer = OutletOrderSerializer(queryset, many=True)
            return Response(serializer.data)

        # POST - create order
        serializer = PortalOrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = request.user.outlet_profile
        items_data = serializer.validated_data.pop("items", [])

        with transaction.atomic():
            order = OutletOrder.objects.create(
                factory=serializer.validated_data["factory"],
                outlet=profile.outlet,
                notes=serializer.validated_data.get("notes", ""),
                created_by=request.user,
                status="pending",
            )
            for item_data in items_data:
                OutletOrderItem.objects.create(outlet_order=order, **item_data)

        log_action(request.user, "create", order)
        return Response(OutletOrderSerializer(order).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.status != "pending":
            return Response(
                {"error": "Only pending orders can be cancelled"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        order.status = "cancelled"
        order.save()
        log_action(request.user, "cancel", order)
        return Response(OutletOrderSerializer(order).data)

    @action(detail=True, methods=["get"])
    def invoice(self, request, pk=None):
        order = self.get_object()
        if order.status != "delivered":
            return Response(
                {"error": "Invoice available only for delivered orders"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        items = []
        total = Decimal("0.00")
        for i, item in enumerate(order.items.all(), 1):
            line_total = item.quantity * item.unit_price
            total += line_total
            items.append({
                "sno": i,
                "product": item.product.name,
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "total": line_total,
            })
        html = render_to_string("portal/invoice.html", {
            "order": order,
            "items": items,
            "total": total,
            "outlet": order.outlet,
        })
        return HttpResponse(html, content_type="text/html; charset=utf-8")
