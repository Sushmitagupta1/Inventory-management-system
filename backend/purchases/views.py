from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.utils import timezone
from .models import PurchaseOrder, PurchaseOrderItem
from .serializers import PurchaseOrderSerializer, PurchaseOrderItemSerializer
from inventory.models import Stock

VALID_TRANSITIONS = {
    "draft": ["pending_approval", "cancelled"],
    "pending_approval": ["approved", "cancelled"],
    "approved": ["ordered", "cancelled"],
    "ordered": ["cancelled"],
    "partially_received": ["completed", "cancelled"],
    "completed": [],
    "cancelled": [],
}


class PurchaseOrderViewSet(viewsets.ModelViewSet):
    queryset = PurchaseOrder.objects.prefetch_related("items__product", "supplier").all()
    serializer_class = PurchaseOrderSerializer
    permission_classes = [IsAuthenticated]
    search_fields = ["po_number", "supplier__name"]
    filterset_fields = ["status"]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def _transition(self, request, pk, target_status):
        po = self.get_object()
        allowed = VALID_TRANSITIONS.get(po.status, [])
        if target_status not in allowed:
            return Response(
                {"error": f"Cannot transition from {po.status} to {target_status}"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if target_status == "approved":
            po.approved_by = request.user
            po.approved_at = timezone.now()
        po.status = target_status
        po.save()
        return Response(PurchaseOrderSerializer(po).data)

    @action(detail=True, methods=["post"])
    def submit(self, request, pk=None):
        return self._transition(request, pk, "pending_approval")

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        return self._transition(request, pk, "approved")

    @action(detail=True, methods=["post"])
    def order(self, request, pk=None):
        return self._transition(request, pk, "ordered")

    @action(detail=True, methods=["post"])
    def receive(self, request, pk=None):
        po = self.get_object()
        if po.status not in ("ordered", "partially_received"):
            return Response(
                {"error": "Only ordered POs can be received"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        warehouse_id = request.data.get("warehouse_id")
        if not warehouse_id:
            return Response(
                {"error": "warehouse_id is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        from grn.models import GRN, GRNItem
        with transaction.atomic():
            grn = GRN.objects.create(
                purchase_order=po,
                warehouse_id=warehouse_id,
                created_by=request.user,
                notes=request.data.get("notes", ""),
            )
            for item in po.items.all():
                GRNItem.objects.create(
                    grn=grn,
                    po_item=item,
                    product=item.product,
                    quantity_received=item.quantity,
                    quantity_accepted=item.quantity,
                    unit_cost=item.unit_price,
                )
            po.status = "completed"
            po.save()
        return Response(PurchaseOrderSerializer(po).data)

    @action(detail=True, methods=["get"])
    def pdf(self, request, pk=None):
        po = self.get_object()
        from django.http import HttpResponse
        from reportlab.lib.pagesizes import letter
        from reportlab.pdfgen import canvas
        from reportlab.lib.units import inch
        response = HttpResponse(content_type="application/pdf")
        response["Content-Disposition"] = f'attachment; filename="PO-{po.po_number}.pdf"'
        p = canvas.Canvas(response, pagesize=letter)
        p.setFont("Helvetica-Bold", 18)
        p.drawString(1 * inch, 10.5 * inch, f"Purchase Order: {po.po_number}")
        p.setFont("Helvetica", 11)
        y = 9.5 * inch
        p.drawString(1 * inch, y, f"Supplier: {po.supplier.name}")
        y -= 0.3 * inch
        p.drawString(1 * inch, y, f"Date: {po.order_date}")
        y -= 0.3 * inch
        p.drawString(1 * inch, y, f"Status: {po.get_status_display()}")
        y -= 0.5 * inch
        p.setFont("Helvetica-Bold", 11)
        p.drawString(1 * inch, y, "Items")
        y -= 0.3 * inch
        p.setFont("Helvetica", 10)
        for item in po.items.all():
            line = f"{item.product.name} x {item.quantity} @ ${item.unit_price}"
            p.drawString(1.2 * inch, y, line)
            y -= 0.25 * inch
        y -= 0.3 * inch
        p.setFont("Helvetica-Bold", 11)
        p.drawString(1 * inch, y, f"Total: ${float(po.total):.2f}")
        p.showPage()
        p.save()
        return response


class PurchaseOrderItemViewSet(viewsets.ModelViewSet):
    queryset = PurchaseOrderItem.objects.select_related("product").all()
    serializer_class = PurchaseOrderItemSerializer
    permission_classes = [IsAuthenticated]
