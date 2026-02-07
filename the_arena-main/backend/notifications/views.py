from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Notification
from .serializers import NotificationSerializer


class NotificationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing user notifications.
    Provides endpoints for listing, reading, and deleting notifications.
    """
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """Return notifications for the authenticated user only."""
        return Notification.objects.filter(user=self.request.user)

    def list(self, request, *args, **kwargs):
        """
        GET /api/notifications/
        Get all notifications for the authenticated user.
        """
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def destroy(self, request, *args, **kwargs):
        """
        DELETE /api/notifications/{id}/
        Delete a specific notification.
        """
        notification = self.get_object()
        notification.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['put'], url_path='read')
    def mark_as_read(self, request, pk=None):
        """
        PUT /api/notifications/{id}/read/
        Mark a specific notification as read.
        """
        notification = self.get_object()
        notification.is_read = True
        notification.save()
        serializer = self.get_serializer(notification)
        return Response(serializer.data)

    @action(detail=False, methods=['put'], url_path='read-all')
    def mark_all_as_read(self, request):
        """
        PUT /api/notifications/read-all/
        Mark all notifications as read for the authenticated user.
        """
        updated_count = self.get_queryset().filter(is_read=False).update(is_read=True)
        return Response({
            'message': f'{updated_count} notifications marked as read',
            'updated_count': updated_count
        })

    @action(detail=False, methods=['post'], url_path='mark-celebration-viewed')
    def mark_celebration_viewed(self, request):
        """
        POST /api/notifications/mark-celebration-viewed/
        Mark badge celebration notifications as viewed.
        
        Request body:
        {
            "notification_ids": [1, 2, 3]  # Optional, if not provided marks all unviewed
        }
        """
        notification_ids = request.data.get('notification_ids', None)
        
        queryset = self.get_queryset().filter(
            notification_type='badge',
            celebration_viewed=False
        )
        
        if notification_ids:
            queryset = queryset.filter(id__in=notification_ids)
        
        updated_count = queryset.update(celebration_viewed=True)
        
        return Response({
            'message': f'{updated_count} celebrations marked as viewed',
            'updated_count': updated_count
        })

    @action(detail=False, methods=['get'], url_path='unread-celebrations')
    def unread_celebrations(self, request):
        """
        GET /api/notifications/unread-celebrations/
        Get all unread badge celebration notifications.
        """
        queryset = self.get_queryset().filter(
            notification_type='badge',
            celebration_viewed=False
        )
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
