"""
Admin views for email verification statistics and monitoring.
Provides endpoints for viewing verification metrics and recent attempts.
"""
from rest_framework import status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.contrib.auth import get_user_model
from django.db.models import Count, Q, Avg, F
from django.db.models.functions import TruncDate
from django.utils import timezone
from datetime import timedelta
from .models import EmailVerificationAttempt, EmailVerificationToken

User = get_user_model()


class VerificationStatisticsView(APIView):
    """
    API endpoint for viewing email verification statistics.
    GET /api/admin/verification-statistics/
    
    Query parameters:
    - start_date: Filter attempts from this date (ISO format)
    - end_date: Filter attempts until this date (ISO format)
    - attempt_type: Filter by type ('send' or 'verify')
    - success: Filter by success status ('true' or 'false')
    
    Returns comprehensive verification metrics including:
    - Total verifications
    - Success rate
    - Average time to verify
    - Recent verification attempts
    - Daily statistics
    
    Requires admin permissions.
    """
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        # Get query parameters for filtering
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        attempt_type = request.query_params.get('attempt_type')
        success_filter = request.query_params.get('success')
        
        # Build base queryset
        attempts_queryset = EmailVerificationAttempt.objects.all()
        
        # Apply date filters
        if start_date:
            try:
                start_datetime = timezone.datetime.fromisoformat(start_date.replace('Z', '+00:00'))
                attempts_queryset = attempts_queryset.filter(created_at__gte=start_datetime)
            except (ValueError, AttributeError):
                return Response({
                    'error': 'Invalid start_date format. Use ISO format (YYYY-MM-DD or YYYY-MM-DDTHH:MM:SS)'
                }, status=status.HTTP_400_BAD_REQUEST)
        
        if end_date:
            try:
                end_datetime = timezone.datetime.fromisoformat(end_date.replace('Z', '+00:00'))
                attempts_queryset = attempts_queryset.filter(created_at__lte=end_datetime)
            except (ValueError, AttributeError):
                return Response({
                    'error': 'Invalid end_date format. Use ISO format (YYYY-MM-DD or YYYY-MM-DDTHH:MM:SS)'
                }, status=status.HTTP_400_BAD_REQUEST)
        
        # Apply attempt type filter
        if attempt_type:
            if attempt_type not in ['send', 'verify']:
                return Response({
                    'error': 'Invalid attempt_type. Must be "send" or "verify"'
                }, status=status.HTTP_400_BAD_REQUEST)
            attempts_queryset = attempts_queryset.filter(attempt_type=attempt_type)
        
        # Apply success filter
        if success_filter:
            if success_filter.lower() == 'true':
                attempts_queryset = attempts_queryset.filter(success=True)
            elif success_filter.lower() == 'false':
                attempts_queryset = attempts_queryset.filter(success=False)
        
        # Calculate overall statistics
        total_attempts = attempts_queryset.count()
        
        # Email send statistics
        send_attempts = attempts_queryset.filter(attempt_type='send')
        total_sends = send_attempts.count()
        successful_sends = send_attempts.filter(success=True).count()
        send_success_rate = (successful_sends / total_sends * 100) if total_sends > 0 else 0
        
        # Verification statistics
        verify_attempts = attempts_queryset.filter(attempt_type='verify')
        total_verifications = verify_attempts.count()
        successful_verifications = verify_attempts.filter(success=True).count()
        verification_success_rate = (successful_verifications / total_verifications * 100) if total_verifications > 0 else 0
        
        # Calculate average time to verify
        # Find users who have verified their email
        verified_users = User.objects.filter(
            is_email_verified=True,
            email_verified_at__isnull=False
        )
        
        # Calculate time differences
        time_to_verify_list = []
        for user in verified_users:
            # Find the first verification token for this user
            first_token = EmailVerificationToken.objects.filter(
                user=user
            ).order_by('created_at').first()
            
            if first_token and user.email_verified_at:
                time_diff = user.email_verified_at - first_token.created_at
                time_to_verify_list.append(time_diff.total_seconds())
        
        avg_time_to_verify_seconds = sum(time_to_verify_list) / len(time_to_verify_list) if time_to_verify_list else 0
        avg_time_to_verify_hours = avg_time_to_verify_seconds / 3600
        
        # Get recent verification attempts (last 50)
        recent_attempts = attempts_queryset.order_by('-created_at')[:50]
        recent_attempts_data = []
        
        for attempt in recent_attempts:
            recent_attempts_data.append({
                'id': attempt.id,
                'email': attempt.email,
                'ip_address': attempt.ip_address,
                'attempt_type': attempt.attempt_type,
                'success': attempt.success,
                'error_message': attempt.error_message,
                'created_at': attempt.created_at.isoformat()
            })
        
        # Get daily statistics for the filtered period
        daily_stats = attempts_queryset.annotate(
            date=TruncDate('created_at')
        ).values('date').annotate(
            total=Count('id'),
            successful=Count('id', filter=Q(success=True)),
            failed=Count('id', filter=Q(success=False)),
            sends=Count('id', filter=Q(attempt_type='send')),
            verifications=Count('id', filter=Q(attempt_type='verify'))
        ).order_by('-date')[:30]  # Last 30 days
        
        daily_stats_data = []
        for stat in daily_stats:
            daily_stats_data.append({
                'date': stat['date'].isoformat(),
                'total_attempts': stat['total'],
                'successful_attempts': stat['successful'],
                'failed_attempts': stat['failed'],
                'email_sends': stat['sends'],
                'verifications': stat['verifications'],
                'success_rate': (stat['successful'] / stat['total'] * 100) if stat['total'] > 0 else 0
            })
        
        # Get token statistics
        total_tokens = EmailVerificationToken.objects.count()
        active_tokens = EmailVerificationToken.objects.filter(
            is_used=False,
            expires_at__gt=timezone.now()
        ).count()
        expired_tokens = EmailVerificationToken.objects.filter(
            is_used=False,
            expires_at__lte=timezone.now()
        ).count()
        used_tokens = EmailVerificationToken.objects.filter(is_used=True).count()
        
        # Get user verification statistics
        total_users = User.objects.count()
        verified_users_count = User.objects.filter(is_email_verified=True).count()
        unverified_users_count = User.objects.filter(is_email_verified=False).count()
        verification_rate = (verified_users_count / total_users * 100) if total_users > 0 else 0
        
        # Compile response
        response_data = {
            'summary': {
                'total_attempts': total_attempts,
                'total_email_sends': total_sends,
                'successful_sends': successful_sends,
                'send_success_rate': round(send_success_rate, 2),
                'total_verifications': total_verifications,
                'successful_verifications': successful_verifications,
                'verification_success_rate': round(verification_success_rate, 2),
                'average_time_to_verify_hours': round(avg_time_to_verify_hours, 2),
                'average_time_to_verify_minutes': round(avg_time_to_verify_hours * 60, 2)
            },
            'user_statistics': {
                'total_users': total_users,
                'verified_users': verified_users_count,
                'unverified_users': unverified_users_count,
                'verification_rate': round(verification_rate, 2)
            },
            'token_statistics': {
                'total_tokens': total_tokens,
                'active_tokens': active_tokens,
                'expired_tokens': expired_tokens,
                'used_tokens': used_tokens
            },
            'recent_attempts': recent_attempts_data,
            'daily_statistics': daily_stats_data,
            'filters_applied': {
                'start_date': start_date,
                'end_date': end_date,
                'attempt_type': attempt_type,
                'success': success_filter
            }
        }
        
        return Response(response_data, status=status.HTTP_200_OK)
