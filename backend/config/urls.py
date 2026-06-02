from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenRefreshView
from .views import CustomTokenObtainPairView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/token/", CustomTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/v1/", include("products.urls")),
    path("api/v1/", include("inventory.urls")),
    path("api/v1/", include("suppliers.urls")),
    path("api/v1/", include("purchases.urls")),
    path("api/v1/", include("sales.urls")),
    path("api/v1/", include("barcodes.urls")),
    path("api/v1/", include("grn.urls")),
    path("api/v1/", include("reports.urls")),
    path("api/v1/", include("factories.urls")),
    path("api/v1/", include("transfer.urls")),
    path("api/v1/", include("dispatch.urls")),
    path("api/v1/", include("outlet_orders.urls")),
    path("api/v1/", include("outlet_profiles.urls")),
]
