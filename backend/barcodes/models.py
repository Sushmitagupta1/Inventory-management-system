import base64
from io import BytesIO
from django.db import models
import barcode
from barcode.writer import ImageWriter
import qrcode


class Barcode(models.Model):
    FORMAT_CHOICES = [("code128", "Code 128"), ("qr", "QR Code")]

    product = models.ForeignKey(
        "products.Product", on_delete=models.CASCADE, related_name="barcodes"
    )
    code = models.CharField(max_length=200, unique=True)
    format = models.CharField(max_length=20, choices=FORMAT_CHOICES, default="code128")
    image = models.TextField(blank=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.code} ({self.get_format_display()})"

    def generate_image(self):
        if self.format == "qr":
            qr = qrcode.QRCode(border=1, box_size=10)
            qr.add_data(self.code)
            img = qr.make_image(fill_color="black", back_color="white")
            buf = BytesIO()
            img.save(buf, format="PNG")
            self.image = base64.b64encode(buf.getvalue()).decode()
        else:
            code128 = barcode.get("code128", self.code, writer=ImageWriter())
            buf = BytesIO()
            code128.write(buf)
            self.image = base64.b64encode(buf.getvalue()).decode()

    def save(self, *args, **kwargs):
        if not self.image:
            self.generate_image()
        super().save(*args, **kwargs)
