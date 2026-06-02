from rest_framework import serializers
from .models import OutletProfile
from outlet_orders.models import OutletOrder, OutletOrderItem
from outlet_orders.serializers import OutletOrderItemSerializer, OutletOrderSerializer


class OutletProfileSerializer(serializers.ModelSerializer):
    outlet_name = serializers.CharField(source="outlet.name", read_only=True)
    outlet_address = serializers.CharField(source="outlet.address", read_only=True)
    outlet_contact = serializers.CharField(source="outlet.contact", read_only=True)

    class Meta:
        model = OutletProfile
        fields = ["id", "outlet", "outlet_name", "outlet_address", "outlet_contact", "created_at"]


class PortalOrderCreateSerializer(serializers.ModelSerializer):
    items = OutletOrderItemSerializer(many=True)

    class Meta:
        model = OutletOrder
        fields = ["id", "factory", "notes", "items"]
