from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenRefreshView
from .views import CustomTokenObtainPairView, auth_me

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/token/", CustomTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/v1/", include("products.urls")),
    path("api/v1/", include("inventory.urls")),
    path("api/v1/", include("barcodes.urls")),
    path("api/v1/", include("reports.urls")),
    path("api/v1/", include("sources.urls")),
    path("api/v1/", include("dispatch.urls")),
    path("api/v1/", include("outlet_orders.urls")),
    path("api/v1/", include("outlet_profiles.urls")),
    path("api/v1/auth/me/", auth_me, name="auth-me"),
]
