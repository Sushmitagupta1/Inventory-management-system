import io
from datetime import date
from django.http import HttpResponse
from django.db.models import Sum, Count, F
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment
from inventory.models import Stock
from sales.models import SalesOrder
from purchases.models import PurchaseOrder


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def inventory_report(request):
    fmt = request.query_params.get("fmt", "pdf")
    warehouse_id = request.query_params.get("warehouse")
    category_id = request.query_params.get("category")

    qs = Stock.objects.select_related("product", "product__category", "warehouse").all()
    if warehouse_id:
        qs = qs.filter(warehouse_id=warehouse_id)
    if category_id:
        qs = qs.filter(product__category_id=category_id)

    if fmt == "xlsx":
        wb = Workbook()
        ws = wb.active
        ws.title = "Inventory Report"
        headers = ["Product", "SKU", "Category", "Warehouse", "Quantity", "Reorder Level"]
        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col, value=header)
            cell.font = Font(bold=True)
            cell.alignment = Alignment(horizontal="center")
        for row, stock in enumerate(qs, 2):
            ws.cell(row=row, column=1, value=stock.product.name)
            ws.cell(row=row, column=2, value=stock.product.sku)
            ws.cell(row=row, column=3, value=str(stock.product.category))
            ws.cell(row=row, column=4, value=stock.warehouse.name)
            ws.cell(row=row, column=5, value=stock.quantity)
            ws.cell(row=row, column=6, value=stock.reorder_level)
        response = HttpResponse(
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )
        response["Content-Disposition"] = f'attachment; filename="inventory-report-{date.today()}.xlsx"'
        wb.save(response)
        return response

    response = HttpResponse(content_type="application/pdf")
    response["Content-Disposition"] = f'attachment; filename="inventory-report-{date.today()}.pdf"'
    p = canvas.Canvas(response, pagesize=letter)
    p.setFont("Helvetica", 16)
    p.drawString(1 * inch, 10.5 * inch, "Inventory Report")
    p.setFont("Helvetica", 10)
    y = 10 * inch
    p.drawString(0.5 * inch, y, "Product")
    p.drawString(2.5 * inch, y, "SKU")
    p.drawString(4 * inch, y, "Warehouse")
    p.drawString(6 * inch, y, "Qty")
    p.drawString(7 * inch, y, "Reorder")
    y -= 0.3 * inch
    p.line(0.5 * inch, y, 7.5 * inch, y)
    y -= 0.2 * inch
    for stock in qs:
        p.drawString(0.5 * inch, y, stock.product.name[:30])
        p.drawString(2.5 * inch, y, stock.product.sku)
        p.drawString(4 * inch, y, stock.warehouse.name[:20])
        p.drawString(6 * inch, y, str(stock.quantity))
        p.drawString(7 * inch, y, str(stock.reorder_level))
        y -= 0.3 * inch
        if y < 1 * inch:
            p.showPage()
            p.setFont("Helvetica", 10)
            y = 10 * inch
    p.showPage()
    p.save()
    return response


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def sales_report(request):
    fmt = request.query_params.get("fmt", "pdf")
    date_from = request.query_params.get("date_from")
    date_to = request.query_params.get("date_to")

    qs = SalesOrder.objects.all()
    if date_from:
        qs = qs.filter(order_date__gte=date_from)
    if date_to:
        qs = qs.filter(order_date__lte=date_to)

    if fmt == "xlsx":
        wb = Workbook()
        ws = wb.active
        ws.title = "Sales Report"
        headers = ["SO#", "Customer", "Date", "Status", "Total"]
        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col, value=header)
            cell.font = Font(bold=True)
        for row, so in enumerate(qs, 2):
            ws.cell(row=row, column=1, value=so.so_number)
            ws.cell(row=row, column=2, value=so.customer_name)
            ws.cell(row=row, column=3, value=str(so.order_date))
            ws.cell(row=row, column=4, value=so.status)
            ws.cell(row=row, column=5, value=float(so.total))
        response = HttpResponse(
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )
        response["Content-Disposition"] = f'attachment; filename="sales-report-{date.today()}.xlsx"'
        wb.save(response)
        return response

    response = HttpResponse(content_type="application/pdf")
    response["Content-Disposition"] = f'attachment; filename="sales-report-{date.today()}.pdf"'
    p = canvas.Canvas(response, pagesize=letter)
    p.setFont("Helvetica", 16)
    p.drawString(1 * inch, 10.5 * inch, "Sales Report")
    p.setFont("Helvetica", 10)
    y = 10 * inch
    p.drawString(0.5 * inch, y, "SO#")
    p.drawString(2 * inch, y, "Customer")
    p.drawString(4 * inch, y, "Date")
    p.drawString(5.5 * inch, y, "Status")
    p.drawString(7 * inch, y, "Total")
    y -= 0.3 * inch
    p.line(0.5 * inch, y, 7.5 * inch, y)
    y -= 0.2 * inch
    for so in qs:
        p.drawString(0.5 * inch, y, so.so_number)
        p.drawString(2 * inch, y, so.customer_name[:25])
        p.drawString(4 * inch, y, str(so.order_date))
        p.drawString(5.5 * inch, y, so.status)
        p.drawString(7 * inch, y, f"${float(so.total):.2f}")
        y -= 0.3 * inch
    p.showPage()
    p.save()
    return response
