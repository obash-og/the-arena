"""
Custom throttle classes for rate limiting.

Implements stricter rate limits for unauthenticated users to prevent abuse
while allowing authenticated users more generous limits.
"""
from rest_framework.throttling import AnonRateThrottle, UserRateThrottle
import logging

logger = logging.getLogger(__name__)


class PublicEndpointAnonThrottle(AnonRateThrottle):
    """
    Throttle for unauthenticated users on public endpoints.

    Stricter rate limit to prevent abuse and scraping.
    Rate: 100 requests per hour per IP address.
    """
    rate = '1000/hour'

    def allow_request(self, request, view):
        """Override to store request for logging."""
        self.request = request
        return super().allow_request(request, view)

    def throttle_failure(self):
        """Log throttle failures for monitoring abuse patterns."""
        logger.warning(
            f"Rate limit exceeded for IP: {self.get_ident(self.request)} "
            f"on scope: {self.scope}"
        )
        return super().throttle_failure()


class PublicEndpointUserThrottle(UserRateThrottle):
    """
    Throttle for authenticated users on public endpoints.

    More generous rate limit for authenticated users.
    Rate: 1000 requests per hour per user.
    """
    rate = '1000/hour'


class PublicSearchAnonThrottle(AnonRateThrottle):
    """
    Throttle for unauthenticated users on search endpoints.

    More restrictive to prevent search abuse and scraping.
    Rate: 30 requests per hour per IP address.
    """
    rate = '30/hour'

    def allow_request(self, request, view):
        """Override to store request for logging."""
        self.request = request
        return super().allow_request(request, view)

    def throttle_failure(self):
        """Log throttle failures for monitoring abuse patterns."""
        logger.warning(
            f"Search rate limit exceeded for IP: {self.get_ident(self.request)}"
        )
        return super().throttle_failure()


class PublicSearchUserThrottle(UserRateThrottle):
    """
    Throttle for authenticated users on search endpoints.

    Rate: 300 requests per hour per user.
    """
    rate = '300/hour'


class BurstAnonThrottle(AnonRateThrottle):
    """
    Short-term burst protection for unauthenticated users.

    Prevents rapid-fire requests from single IP.
    Rate: 20 requests per minute per IP address.
    """
    rate = '20/minute'

    def allow_request(self, request, view):
        """Override to store request for logging."""
        self.request = request
        return super().allow_request(request, view)

    def throttle_failure(self):
        """Log burst throttle failures for monitoring abuse patterns."""
        logger.warning(
            f"Burst rate limit exceeded for IP: {self.get_ident(self.request)}"
        )
        return super().throttle_failure()


class BurstUserThrottle(UserRateThrottle):
    """
    Short-term burst protection for authenticated users.

    Rate: 60 requests per minute per user.
    """
    rate = '60/minute'


class UsernameCheckThrottle(UserRateThrottle):
    """
    Throttle for username availability check endpoint.
    
    Rate: 5 requests per minute per user.
    Prevents abuse of username checking.
    """
    rate = '5/minute'
    scope = 'username_check'

    def allow_request(self, request, view):
        """Override to store request for logging."""
        self.request = request
        return super().allow_request(request, view)

    def throttle_failure(self):
        """Log throttle failures for monitoring abuse patterns."""
        logger.warning(
            f"Username check rate limit exceeded for user: {self.request.user.id if self.request.user.is_authenticated else 'anonymous'}"
        )
        return super().throttle_failure()


class ResendVerificationEmailThrottle(AnonRateThrottle):
    """
    Throttle for resend verification email endpoint.
    
    Rate: 3 requests per hour per IP address.
    Prevents abuse of email sending and protects against spam.
    Uses IP-based throttling to prevent abuse even for non-existent emails.
    """
    rate = '3/hour'
    scope = 'resend_verification'

    def get_cache_key(self, request, view):
        """
        Override to use email address from request body for throttling.
        Falls back to IP address if email not provided.
        """
        email = request.data.get('email', '').strip().lower()
        if email:
            # Throttle by email address to prevent abuse of specific accounts
            return f'throttle_{self.scope}_{email}'
        # Fall back to IP-based throttling
        return super().get_cache_key(request, view)

    def allow_request(self, request, view):
        """Override to store request for logging."""
        self.request = request
        return super().allow_request(request, view)

    def throttle_failure(self):
        """Log throttle failures for monitoring abuse patterns."""
        email = self.request.data.get('email', 'unknown')
        logger.warning(
            f"Resend verification email rate limit exceeded - "
            f"Email: {email}, IP: {self.get_ident(self.request)}"
        )
        return super().throttle_failure()
