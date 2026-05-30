from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Barcode
from .serializers import BarcodeSerializer
from products.serializers import ProductSerializer


class BarcodeViewSet(viewsets.ModelViewSet):
    queryset = Barcode.objects.select_related("product").all()
    serializer_class = BarcodeSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["code"]

    @action(detail=False, methods=["get"], url_path="(?P<code>[^/.]+)/lookup")
    def lookup(self, request, code=None):
        try:
            barcode = Barcode.objects.select_related("product").get(code=code)
            return Response(ProductSerializer(barcode.product).data)
        except Barcode.DoesNotExist:
            return Response(
                {"error": "Barcode not found"},
                status=status.HTTP_404_NOT_FOUND,
            )
