from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        profile = getattr(user, "outlet_profile", None)
        token["is_outlet"] = profile is not None
        token["outlet_id"] = profile.outlet_id if profile else None
        token["outlet_name"] = profile.outlet.name if profile else None
        return token


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def auth_me(request):
    profile = getattr(request.user, "outlet_profile", None)
    data = {"role": "outlet" if profile else "admin"}
    if profile:
        data["outlet_id"] = profile.outlet_id
        data["outlet_name"] = profile.outlet.name
    return Response(data)
