from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from django.contrib.auth import get_user_model
from .models import Feedback
from .serializers import (
    FeedbackSerializer,
    FeedbackCreateSerializer,
    FeedbackUpdateSerializer
)

User = get_user_model()


class FeedbackViewSet(viewsets.ModelViewSet):
    """ViewSet for user feedback - allows unauthenticated submissions"""
    permission_classes = [IsAuthenticated]
    queryset = Feedback.objects.all()

    def get_serializer_class(self):
        """Return appropriate serializer based on action"""
        if self.action == 'create':
            return FeedbackCreateSerializer
        elif self.action in ['update', 'partial_update', 'respond']:
            return FeedbackUpdateSerializer
        return FeedbackSerializer

    def get_queryset(self):
        """Filter queryset based on user permissions"""
        if self.request.user.is_staff:
            # Admins can see all feedback
            return Feedback.objects.select_related('user').order_by('-created_at')
        else:
            # Regular users can only see their own feedback
            return Feedback.objects.filter(user=self.request.user).order_by('-created_at')

    def get_permissions(self):
        """Set permissions based on action"""
        if self.action == 'create':
            # Allow anyone to create feedback
            return [AllowAny()]
        elif self.action in ['update', 'partial_update', 'respond', 'list']:
            # Only admins can update feedback or see all feedback
            # But users can see their own via my_feedback action
            if self.action == 'list' and self.request.user.is_authenticated and not self.request.user.is_staff:
                return [IsAuthenticated()]
            return [IsAdminUser()]
        return [IsAuthenticated()]

    def create(self, request, *args, **kwargs):
        """Submit feedback - allows unauthenticated users"""
        serializer = self.get_serializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        
        # Determine user
        user = None
        if request.user.is_authenticated:
            user = request.user
        else:
            # Try to find user by email if provided
            email = serializer.validated_data.get('email')
            if email:
                try:
                    user = User.objects.get(email=email)
                except User.DoesNotExist:
                    pass
        
        # Save with user (can be None for anonymous feedback)
        feedback = serializer.save(user=user)

        # Return full feedback object
        response_serializer = FeedbackSerializer(feedback)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)

    def list(self, request, *args, **kwargs):
        """List all feedback (admin only)"""
        if not request.user.is_staff:
            return Response(
                {'error': 'Only administrators can view all feedback.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        queryset = self.get_queryset()
        
        # Filter by status if provided
        status_filter = request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        # Filter by feedback type if provided
        type_filter = request.query_params.get('feedback_type')
        if type_filter:
            queryset = queryset.filter(feedback_type=type_filter)

        page = self.paginate_queryset(queryset)
        
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def update(self, request, *args, **kwargs):
        """Update feedback status (admin only)"""
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        # Return full feedback object
        response_serializer = FeedbackSerializer(instance)
        return Response(response_serializer.data)

    @action(detail=False, methods=['get'], url_path='my-feedback')
    def my_feedback(self, request):
        """Get user's feedback history"""
        queryset = Feedback.objects.filter(user=request.user).order_by('-created_at')
        
        # Filter by status if provided
        status_filter = request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)

        page = self.paginate_queryset(queryset)
        
        if page is not None:
            serializer = FeedbackSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = FeedbackSerializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[IsAdminUser])
    def respond(self, request, pk=None):
        """Respond to feedback (admin only)"""
        feedback = self.get_object()
        admin_response = request.data.get('admin_response')
        new_status = request.data.get('status')

        if not admin_response:
            return Response(
                {'error': 'Admin response is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Update feedback with response
        feedback.admin_response = admin_response
        
        if new_status:
            feedback.status = new_status
        else:
            # Default to 'in_review' if no status provided
            feedback.status = 'in_review'
        
        feedback.save()

        # Send email notification to user (async) if user exists or email provided
        email_to_send = None
        username = 'User'
        
        if feedback.user:
            email_to_send = feedback.user.email
            username = feedback.user.username
        elif feedback.email:
            email_to_send = feedback.email
            username = 'Guest'
        
        if email_to_send:
            from notifications.tasks import send_feedback_response_email
            send_feedback_response_email.delay(
                email_to_send,
                username,
                feedback.subject,
                admin_response
            )

        serializer = FeedbackSerializer(feedback)
        return Response(serializer.data)
