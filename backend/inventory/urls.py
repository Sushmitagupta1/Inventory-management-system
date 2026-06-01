from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r"warehouses", views.WarehouseViewSet)
router.register(r"stock", views.StockViewSet)
router.register(r"stock-batches", views.StockBatchViewSet)
router.register(r"stock-movements", views.StockMovementViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
