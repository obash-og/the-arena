from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import FanCamViewSet

router = DefaultRouter()
router.register(r'fancam', FanCamViewSet, basename='fancam')

urlpatterns = [
    path('', include(router.urls)),
]
