"""
Email Metrics and Monitoring Utilities

This module provides utilities for tracking and monitoring email sending metrics
for the Brevo email service integration. It helps administrators monitor:
- Number of emails sent via Brevo
- Email sending success/failure rates
- Brevo API quota usage
- Rate limit warnings

Follows SOLID principles:
- Single Responsibility: Handles only email metrics tracking
- Open/Closed: Easy to extend with new metric types
- DRY: Centralized metrics tracking across all email services
"""

import logging
from typing import Optional, Dict, Any
from datetime import datetime, timedelta
from django.core.cache import cache
from django.conf import settings

logger = logging.getLogger(__name__)


class EmailMetrics:
    """
    Centralized email metrics tracking for Brevo integration.
    
    Tracks email sending metrics in Redis cache for real-time monitoring
    and provides utilities for logging and alerting.
    """
    
    # Cache key prefixes
    CACHE_PREFIX = 'email_metrics'
    DAILY_SENT_KEY = f'{CACHE_PREFIX}:daily_sent'
    MONTHLY_SENT_KEY = f'{CACHE_PREFIX}:monthly_sent'
    HOURLY_SENT_KEY = f'{CACHE_PREFIX}:hourly_sent'
    FAILURE_COUNT_KEY = f'{CACHE_PREFIX}:failures'
    RATE_LIMIT_KEY = f'{CACHE_PREFIX}:rate_limit_hit'
    
    # Brevo free tier limits (can be configured)
    DAILY_LIMIT_FREE = 300
    HOURLY_LIMIT_FREE = 50  # Estimated based on daily limit
    
    # Alert thresholds (percentage of limit)
    ALERT_THRESHOLD = 0.8  # Alert at 80% of limit
    WARNING_THRESHOLD = 0.9  # Warning at 90% of limit
    
    @classmethod
    def increment_sent_count(
        cls,
        email_type: str = 'general',
        recipient: Optional[str] = None,
        success: bool = True
    ) -> Dict[str, int]:
        """
        Increment email sent counter and return current counts.
        
        Tracks emails sent at multiple time granularities:
        - Hourly (for rate limit monitoring)
        - Daily (for quota monitoring)
        - Monthly (for billing/analytics)
        
        Args:
            email_type: Type of email sent (verification, notification, etc.)
            recipient: Optional recipient email for logging
            success: Whether the email was sent successfully
        
        Returns:
            Dict with current counts: {
                'hourly': int,
                'daily': int,
                'monthly': int,
                'failures': int
            }
        """
        now = datetime.now()
        
        # Generate time-based cache keys
        hour_key = f"{cls.HOURLY_SENT_KEY}:{now.strftime('%Y%m%d%H')}"
        day_key = f"{cls.DAILY_SENT_KEY}:{now.strftime('%Y%m%d')}"
        month_key = f"{cls.MONTHLY_SENT_KEY}:{now.strftime('%Y%m')}"
        
        # Increment counters
        hourly_count = cache.get(hour_key, 0) + 1
        daily_count = cache.get(day_key, 0) + 1
        monthly_count = cache.get(month_key, 0) + 1
        
        # Set with appropriate TTLs
        cache.set(hour_key, hourly_count, timeout=3600)  # 1 hour
        cache.set(day_key, daily_count, timeout=86400)  # 24 hours
        cache.set(month_key, monthly_count, timeout=2592000)  # 30 days
        
        # Track failures separately
        failure_count = 0
        if not success:
            failure_key = f"{cls.FAILURE_COUNT_KEY}:{now.strftime('%Y%m%d')}"
            failure_count = cache.get(failure_key, 0) + 1
            cache.set(failure_key, failure_count, timeout=86400)
        
        # Log the email send
        logger.info(
            f"Email sent via Brevo: type={email_type}, success={success}",
            extra={
                'email_type': email_type,
                'recipient': recipient,
                'success': success,
                'hourly_count': hourly_count,
                'daily_count': daily_count,
                'monthly_count': monthly_count,
                'failure_count': failure_count,
                'timestamp': now.isoformat()
            }
        )
        
        # Check for quota warnings
        cls._check_quota_warnings(hourly_count, daily_count)
        
        return {
            'hourly': hourly_count,
            'daily': daily_count,
            'monthly': monthly_count,
            'failures': failure_count
        }
    
    @classmethod
    def get_current_counts(cls) -> Dict[str, int]:
        """
        Get current email sending counts for all time periods.
        
        Returns:
            Dict with current counts: {
                'hourly': int,
                'daily': int,
                'monthly': int,
                'failures': int
            }
        """
        now = datetime.now()
        
        hour_key = f"{cls.HOURLY_SENT_KEY}:{now.strftime('%Y%m%d%H')}"
        day_key = f"{cls.DAILY_SENT_KEY}:{now.strftime('%Y%m%d')}"
        month_key = f"{cls.MONTHLY_SENT_KEY}:{now.strftime('%Y%m')}"
        failure_key = f"{cls.FAILURE_COUNT_KEY}:{now.strftime('%Y%m%d')}"
        
        return {
            'hourly': cache.get(hour_key, 0),
            'daily': cache.get(day_key, 0),
            'monthly': cache.get(month_key, 0),
            'failures': cache.get(failure_key, 0)
        }
    
    @classmethod
    def _check_quota_warnings(cls, hourly_count: int, daily_count: int) -> None:
        """
        Check if email sending is approaching quota limits and log warnings.
        
        Args:
            hourly_count: Current hourly email count
            daily_count: Current daily email count
        """
        # Check daily limit
        daily_percentage = daily_count / cls.DAILY_LIMIT_FREE
        
        if daily_percentage >= cls.WARNING_THRESHOLD:
            logger.critical(
                f"CRITICAL: Brevo daily quota at {daily_percentage:.1%} "
                f"({daily_count}/{cls.DAILY_LIMIT_FREE} emails sent)",
                extra={
                    'daily_count': daily_count,
                    'daily_limit': cls.DAILY_LIMIT_FREE,
                    'percentage': daily_percentage,
                    'alert_level': 'critical'
                }
            )
        elif daily_percentage >= cls.ALERT_THRESHOLD:
            logger.warning(
                f"WARNING: Brevo daily quota at {daily_percentage:.1%} "
                f"({daily_count}/{cls.DAILY_LIMIT_FREE} emails sent)",
                extra={
                    'daily_count': daily_count,
                    'daily_limit': cls.DAILY_LIMIT_FREE,
                    'percentage': daily_percentage,
                    'alert_level': 'warning'
                }
            )
        
        # Check hourly limit
        hourly_percentage = hourly_count / cls.HOURLY_LIMIT_FREE
        
        if hourly_percentage >= cls.WARNING_THRESHOLD:
            logger.warning(
                f"WARNING: Brevo hourly rate at {hourly_percentage:.1%} "
                f"({hourly_count}/{cls.HOURLY_LIMIT_FREE} emails sent this hour)",
                extra={
                    'hourly_count': hourly_count,
                    'hourly_limit': cls.HOURLY_LIMIT_FREE,
                    'percentage': hourly_percentage,
                    'alert_level': 'warning'
                }
            )
    
    @classmethod
    def log_rate_limit_hit(cls, status_code: int = 429) -> None:
        """
        Log when Brevo rate limit is hit.
        
        Tracks rate limit hits for monitoring and alerting.
        
        Args:
            status_code: HTTP status code (typically 429)
        """
        now = datetime.now()
        rate_limit_key = f"{cls.RATE_LIMIT_KEY}:{now.strftime('%Y%m%d')}"
        
        count = cache.get(rate_limit_key, 0) + 1
        cache.set(rate_limit_key, count, timeout=86400)
        
        logger.error(
            f"Brevo rate limit hit (status {status_code}) - "
            f"Total hits today: {count}",
            extra={
                'status_code': status_code,
                'rate_limit_hits_today': count,
                'timestamp': now.isoformat()
            }
        )
    
    @classmethod
    def get_quota_status(cls) -> Dict[str, Any]:
        """
        Get current quota status with percentages and warnings.
        
        Returns:
            Dict with quota information: {
                'hourly': {
                    'count': int,
                    'limit': int,
                    'percentage': float,
                    'status': str  # 'ok', 'warning', 'critical'
                },
                'daily': {...},
                'monthly': {
                    'count': int,
                    'note': str
                },
                'failures': int,
                'rate_limit_hits': int
            }
        """
        counts = cls.get_current_counts()
        now = datetime.now()
        
        # Calculate percentages
        hourly_percentage = counts['hourly'] / cls.HOURLY_LIMIT_FREE
        daily_percentage = counts['daily'] / cls.DAILY_LIMIT_FREE
        
        # Determine status
        def get_status(percentage: float) -> str:
            if percentage >= cls.WARNING_THRESHOLD:
                return 'critical'
            elif percentage >= cls.ALERT_THRESHOLD:
                return 'warning'
            else:
                return 'ok'
        
        # Get rate limit hits
        rate_limit_key = f"{cls.RATE_LIMIT_KEY}:{now.strftime('%Y%m%d')}"
        rate_limit_hits = cache.get(rate_limit_key, 0)
        
        return {
            'hourly': {
                'count': counts['hourly'],
                'limit': cls.HOURLY_LIMIT_FREE,
                'percentage': hourly_percentage,
                'status': get_status(hourly_percentage)
            },
            'daily': {
                'count': counts['daily'],
                'limit': cls.DAILY_LIMIT_FREE,
                'percentage': daily_percentage,
                'status': get_status(daily_percentage)
            },
            'monthly': {
                'count': counts['monthly'],
                'note': 'No monthly limit on free tier, but daily limit applies'
            },
            'failures': counts['failures'],
            'rate_limit_hits': rate_limit_hits
        }


def track_email_send(
    email_type: str = 'general',
    recipient: Optional[str] = None,
    success: bool = True
) -> Dict[str, int]:
    """
    Convenience function to track email sends.
    
    This is the primary function to call after sending an email via Brevo.
    
    Args:
        email_type: Type of email (verification, notification, password_reset, etc.)
        recipient: Optional recipient email address
        success: Whether the email was sent successfully
    
    Returns:
        Dict with current email counts
    
    Example:
        >>> # After sending an email
        >>> track_email_send('verification', 'user@example.com', success=True)
        {'hourly': 5, 'daily': 42, 'monthly': 1250, 'failures': 2}
    """
    return EmailMetrics.increment_sent_count(email_type, recipient, success)


def get_email_metrics() -> Dict[str, Any]:
    """
    Get comprehensive email metrics and quota status.
    
    Returns:
        Dict with all email metrics and quota information
    
    Example:
        >>> metrics = get_email_metrics()
        >>> print(f"Daily emails sent: {metrics['daily']['count']}/{metrics['daily']['limit']}")
    """
    return EmailMetrics.get_quota_status()


def log_brevo_rate_limit() -> None:
    """
    Log when Brevo API rate limit is hit.
    
    Call this function when receiving a 429 response from Brevo API.
    
    Example:
        >>> try:
        ...     send_email()
        ... except AnymailAPIError as e:
        ...     if e.status_code == 429:
        ...         log_brevo_rate_limit()
    """
    EmailMetrics.log_rate_limit_hit()


def get_brevo_dashboard_url() -> str:
    """
    Get the URL to access Brevo dashboard for detailed metrics.
    
    Returns:
        URL to Brevo dashboard
    """
    return "https://app.brevo.com/statistics/email"


def get_brevo_api_docs_url() -> str:
    """
    Get the URL to Brevo API documentation.
    
    Returns:
        URL to Brevo API docs
    """
    return "https://developers.brevo.com/docs"

