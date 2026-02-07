"""
Custom permission classes for role-based access control.
"""
from rest_framework import permissions


class IsCommunityManager(permissions.BasePermission):
    """
    Permission class that allows access only to community managers.
    """
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.is_community_manager
        )


class IsStaff(permissions.BasePermission):
    """
    Permission class that allows access only to staff users.
    """
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.is_staff
        )


class IsCommunityManagerOrReadOnly(permissions.BasePermission):
    """
    Permission class that allows read-only access to everyone,
    but write access only to community managers.
    """
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return (
            request.user and
            request.user.is_authenticated and
            request.user.is_community_manager
        )


class AllowReadOnly(permissions.BasePermission):
    """
    Permission class that allows unauthenticated users to perform GET, HEAD, 
    and OPTIONS requests only. Requires authentication for POST, PUT, PATCH, 
    and DELETE requests.
    
    This permission is used for public landing page functionality where 
    visitors can view content without authentication but must sign in to interact.
    """
    def has_permission(self, request, view):
        # Allow safe methods (GET, HEAD, OPTIONS) without authentication
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # Require authentication for unsafe methods (POST, PUT, PATCH, DELETE)
        return bool(request.user and request.user.is_authenticated)

