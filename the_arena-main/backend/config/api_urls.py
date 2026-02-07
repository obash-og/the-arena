"""
API URL configuration for The Arena Hive project.
All API endpoints are prefixed with /api/
"""
from django.urls import path, include
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

urlpatterns = [
    # JWT Authentication endpoints
    path('auth/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    
    # Users app endpoints (includes auth and profile endpoints)
    path('', include('users.urls')),
    
    # App-specific API endpoints will be added here
    path('', include('core.urls')),
    path('', include('content.urls')),
    path('communities/', include('communities.urls')),
    path('gamification/', include('gamification.urls')),
    path('', include('fancam.urls')),
    path('', include('feedback.urls')),
    path('notifications/', include('notifications.urls')),
    path('', include('pages.urls')),
]
