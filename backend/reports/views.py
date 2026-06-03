import io
from datetime import date
from decimal import Decimal
from django.http import HttpResponse
from django.db.models import Sum
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment
from dispatch.models import Challan
from inventory.models import Stock


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def inventory_report(request):
    fmt = request.query_params.get("fmt", "pdf")
    source_id = request.query_params.get("source")
    outlet_id = request.query_params.get("outlet")
    date_from = request.query_params.get("date_from")
    date_to = request.query_params.get("date_to")

    qs = Challan.objects.select_related(
        "source", "outlet", "outlet_order"
    ).prefetch_related(
        "items__product__category"
    ).filter(status__in=("dispatched", "delivered"))

    if source_id:
        qs = qs.filter(source_id=source_id)
    if outlet_id:
        qs = qs.filter(outlet_id=outlet_id)
    if date_from:
        qs = qs.filter(order_date__gte=date_from)
    if date_to:
        qs = qs.filter(order_date__lte=date_to)

    rows = []
    for challan in qs:
        for item in challan.items.all():
            stock_left = 0
            try:
                s = Stock.objects.get(product=item.product, source=challan.source)
                stock_left = s.quantity
            except Stock.DoesNotExist:
                pass
            qty = item.dispatched_quantity or item.ordered_quantity
            line_total = Decimal(str(qty)) * item.unit_price if item.unit_price else Decimal("0")
            rows.append({
                "order_no": challan.outlet_order.order_number if challan.outlet_order else "",
                "date": challan.order_date,
                "source": challan.source.name,
                "outlet_name": challan.outlet.name,
                "challan_no": challan.challan_number,
                "product": item.product.name,
                "category": item.product.category.name if item.product.category else "",
                "quantity": qty,
                "unit_price": float(item.unit_price) if item.unit_price else 0,
                "line_total": float(line_total),
                "stock_left": stock_left,
            })

    if fmt == "xlsx":
        wb = Workbook()
        ws = wb.active
        ws.title = "Dispatch Report"
        headers = [
            "Order #", "Date", "Source", "Outlet", "Challan #", "Product",
            "Category", "Qty", "Unit Price", "Total", "Stock Left"
        ]
        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col, value=header)
            cell.font = Font(bold=True)
            cell.alignment = Alignment(horizontal="center")

        for row_idx, r in enumerate(rows, 2):
            ws.cell(row=row_idx, column=1, value=r["order_no"])
            ws.cell(row=row_idx, column=2, value=str(r["date"]))
            ws.cell(row=row_idx, column=3, value=r["source"])
            ws.cell(row=row_idx, column=4, value=r["outlet_name"])
            ws.cell(row=row_idx, column=5, value=r["challan_no"])
            ws.cell(row=row_idx, column=6, value=r["product"])
            ws.cell(row=row_idx, column=7, value=r["category"])
            ws.cell(row=row_idx, column=8, value=r["quantity"])
            ws.cell(row=row_idx, column=9, value=r["unit_price"])
            ws.cell(row=row_idx, column=10, value=r["line_total"])
            ws.cell(row=row_idx, column=11, value=r["stock_left"])

        response = HttpResponse(
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )
        response["Content-Disposition"] = f'attachment; filename="dispatch-report-{date.today()}.xlsx"'
        wb.save(response)
        return response

    response = HttpResponse(content_type="application/pdf")
    response["Content-Disposition"] = f'attachment; filename="dispatch-report-{date.today()}.pdf"'
    p = canvas.Canvas(response, pagesize=letter)
    width, height = letter

    p.setFont("Helvetica", 16)
    p.drawString(0.5 * inch, height - 0.5 * inch, "Dispatch Report")
    p.setFont("Helvetica", 7)
    y = height - 1 * inch
    col_x = [0.3, 1.3, 2.1, 2.9, 3.8, 4.6, 5.2, 5.7, 6.4, 7.1, 7.7]
    headers = ["Order #", "Date", "Source", "Outlet", "Challan #", "Product", "Cat", "Qty", "Price", "Total", "Left"]
    for i, h in enumerate(headers):
        p.drawString(col_x[i] * inch, y, h)
    y -= 0.2 * inch
    p.line(0.3 * inch, y, 8.3 * inch, y)
    y -= 0.15 * inch

    for r in rows:
        line = f"{r['order_no'][:10]:10s} {str(r['date']):8s} {r['source'][:8]:8s} {r['outlet_name'][:9]:9s} {r['challan_no'][:9]:9s} {r['product'][:8]:8s} {r['category'][:6]:6s} {str(r['quantity']):5s} {str(r['unit_price']):7s} {str(r['line_total']):7s} {str(r['stock_left']):5s}"
        p.drawString(0.3 * inch, y, line)
        y -= 0.25 * inch
        if y < 0.5 * inch:
            p.showPage()
            p.setFont("Helvetica", 7)
            y = height - 0.5 * inch

    p.showPage()
    p.save()
    return response
