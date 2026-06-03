from django.db import models


class Source(models.Model):
    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=200)
    address = models.TextField(blank=True)
    manager_name = models.CharField(max_length=200, blank=True)
    contact = models.CharField(max_length=50, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Outlet(models.Model):
    OUTLET_TYPE_CHOICES = [
        ("restaurant", "Restaurant"),
        ("retail", "Retail Shop"),
        ("cafe", "Cafe"),
        ("other", "Other"),
    ]
    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=200)
    outlet_type = models.CharField(max_length=20, choices=OUTLET_TYPE_CHOICES, default="restaurant")
    address = models.TextField(blank=True)
    contact = models.CharField(max_length=50, blank=True)
    logo = models.URLField(max_length=500, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return f"{self.code} - {self.name}"
