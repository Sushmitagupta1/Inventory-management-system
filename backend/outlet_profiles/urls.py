from django.urls import path
from . import views

urlpatterns = [
    path("portal/profile/", views.PortalViewSet.as_view({"get": "profile"})),
    path("portal/orders/", views.PortalViewSet.as_view({"get": "orders", "post": "orders"})),
    path("portal/orders/<int:pk>/cancel/", views.PortalViewSet.as_view({"post": "cancel"})),
    path("portal/orders/<int:pk>/invoice/", views.PortalViewSet.as_view({"get": "invoice"})),
]
