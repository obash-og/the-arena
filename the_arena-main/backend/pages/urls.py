"""
URL configuration for the pages application.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PageViewSet

# Create router and register viewset
router = DefaultRouter()
router.register(r'pages', PageViewSet, basename='page')

urlpatterns = [
    path('', include(router.urls)),
]

