from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import Source, Outlet
from .serializers import SourceSerializer, OutletSerializer


class SourceViewSet(viewsets.ModelViewSet):
    queryset = Source.objects.all()
    serializer_class = SourceSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["code", "name", "manager_name"]
    filterset_fields = ["is_active"]


class OutletViewSet(viewsets.ModelViewSet):
    queryset = Outlet.objects.all()
    serializer_class = OutletSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["code", "name"]
    filterset_fields = ["outlet_type", "is_active"]
