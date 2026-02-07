"""
Analytics Middleware for automatic event tracking.

Tracks API requests and user actions automatically.
Follows Single Responsibility Principle - handles only analytics tracking.
"""

import logging
from django.utils.deprecation import MiddlewareMixin
from core.services import AnalyticsService

logger = logging.getLogger(__name__)


class AnalyticsMiddleware(MiddlewareMixin):
    """
    Middleware to automatically track API requests and user actions.
    
    Captures relevant events for authenticated users without requiring
    manual tracking in each view.
    """
    
    # Paths to exclude from automatic tracking
    EXCLUDED_PATHS = [
        '/admin/',
        '/static/',
        '/media/',
        '/api/auth/token/refresh/',
    ]
    
    def process_response(self, request, response):
        """
        Process response and track relevant events.
        
        Args:
            request: Django request object
            response: Django response object
            
        Returns:
            Response object unchanged
        """
        # Skip if analytics is not enabled
        if not AnalyticsService.is_enabled():
            return response
        
        # Skip excluded paths
        if any(request.path.startswith(path) for path in self.EXCLUDED_PATHS):
            return response
        
        # Only track successful requests (2xx status codes)
        if not (200 <= response.status_code < 300):
            return response
        
        # Track for authenticated users
        if hasattr(request, 'user') and request.user.is_authenticated:
            try:
                self._track_request(request, response)
            except Exception as e:
                logger.error(f"Analytics tracking error: {str(e)}")
        
        return response
    
    def _track_request(self, request, response):
        """
        Track the request as an analytics event.
        
        Args:
            request: Django request object
            response: Django response object
        """
        user_id = str(request.user.id)
        
        # Build event properties
        properties = {
            'path': request.path,
            'method': request.method,
            'status_code': response.status_code,
            'user_agent': request.META.get('HTTP_USER_AGENT', ''),
            'referer': request.META.get('HTTP_REFERER', ''),
        }
        
        # Determine event name based on path and method
        event_name = self._get_event_name(request)
        
        # Capture the event
        AnalyticsService.capture(
            user_id=user_id,
            event=event_name,
            properties=properties
        )
    
    def _get_event_name(self, request):
        """
        Generate a meaningful event name from the request.
        
        Args:
            request: Django request object
            
        Returns:
            String event name
        """
        path = request.path.strip('/')
        method = request.method.lower()
        
        # Map common API patterns to event names
        if 'api' in path:
            # Remove 'api' prefix and format
            path_parts = [p for p in path.split('/') if p and p != 'api']
            if path_parts:
                resource = path_parts[0]
                return f"api_{resource}_{method}"
        
        return f"request_{method}"
