"""
URL configuration for core app.
"""
from django.urls import path
from .views import ImageUploadView

urlpatterns = [
    path('images/upload/', ImageUploadView.as_view(), name='image-upload'),
]
