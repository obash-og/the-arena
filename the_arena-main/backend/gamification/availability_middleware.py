"""
Middleware for handling API availability and maintenance mode.
Detects when API is unavailable and returns appropriate responses.

Task 8.3: Add API unavailability handling
Requirements: 8.4
"""

import logging
from django.conf import settings
from django.core.cache import cache
from django.utils import timezone
from rest_framework.response import Response
from rest_framework import status

logger = logging.getLogger(__name__)


class APIAvailabilityMiddleware:
    """
    Middleware to handle API availability checks and maintenance mode.
    
    Features:
    - Check if API is in maintenance mode
    - Track API health status
    - Return maintenance responses when unavailable
    - Log unavailability events
    """
    
    # Cache keys
    MAINTENANCE_MODE_KEY = 'api_maintenance_mode'
    API_HEALTH_KEY = 'api_health_status'
    UNAVAILABILITY_LOG_KEY = 'api_unavailability_logged'
    
    # Maintenance mode settings
    MAINTENANCE_PATHS_EXEMPT = [
        '/admin/',
        '/api/health/',
        '/api/status/',
    ]
    
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        # Check if path is exempt from maintenance mode
        if self._is_path_exempt(request.path):
            return self.get_response(request)
        
        # Check if API is in maintenance mode
        if self._is_maintenance_mode():
            return self._maintenance_response(request)
        
        # Check API health
        if not self._is_api_healthy():
            return self._unavailable_response(request)
        
        # Process request normally
        response = self.get_response(request)
        
        return response
    
    def _is_path_exempt(self, path):
        """Check if path is exempt from maintenance checks"""
        return any(path.startswith(exempt) for exempt in self.MAINTENANCE_PATHS_EXEMPT)
    
    def _is_maintenance_mode(self):
        """Check if API is in maintenance mode"""
        return cache.get(self.MAINTENANCE_MODE_KEY, False)
    
    def _is_api_healthy(self):
        """Check if API is healthy"""
        health_status = cache.get(self.API_HEALTH_KEY, 'healthy')
        return health_status == 'healthy'
    
    def _maintenance_response(self, request):
        """Return maintenance mode response"""
        self._log_unavailability('maintenance_mode', request)
        
        return Response(
            {
                'error': True,
                'error_code': 'API_MAINTENANCE',
                'message': 'The system is currently undergoing maintenance',
                'suggestion': 'Please try again later. We apologize for the inconvenience.',
                'status': 'maintenance',
                'retry_after': self._get_maintenance_end_time()
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )
    
    def _unavailable_response(self, request):
        """Return API unavailable response"""
        self._log_unavailability('unhealthy', request)
        
        return Response(
            {
                'error': True,
                'error_code': 'API_UNAVAILABLE',
                'message': 'Service temporarily unavailable',
                'suggestion': 'Please try again in a few moments.',
                'status': 'unavailable'
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )
    
    def _get_maintenance_end_time(self):
        """Get estimated maintenance end time"""
        return cache.get('maintenance_end_time', None)
    
    def _log_unavailability(self, reason, request):
        """Log API unavailability event (once per minute to avoid spam)"""
        log_key = f"{self.UNAVAILABILITY_LOG_KEY}_{reason}"
        
        if not cache.get(log_key):
            logger.warning(
                f"API unavailable - Reason: {reason}, "
                f"Path: {request.path}, "
                f"Method: {request.method}, "
                f"User: {request.user.id if request.user.is_authenticated else 'anonymous'}, "
                f"Time: {timezone.now().isoformat()}"
            )
            # Set cache to prevent log spam (expires in 1 minute)
            cache.set(log_key, True, 60)


class APIHealthChecker:
    """
    Utility class for checking and managing API health status.
    """
    
    HEALTH_CHECK_KEY = 'api_health_status'
    HEALTH_CHECK_TIMESTAMP_KEY = 'api_health_check_timestamp'
    
    @staticmethod
    def set_healthy():
        """Mark API as healthy"""
        cache.set(APIHealthChecker.HEALTH_CHECK_KEY, 'healthy', timeout=None)
        cache.set(
            APIHealthChecker.HEALTH_CHECK_TIMESTAMP_KEY,
            timezone.now().isoformat(),
            timeout=None
        )
        logger.info("API health status set to: healthy")
    
    @staticmethod
    def set_unhealthy(reason=None):
        """Mark API as unhealthy"""
        cache.set(APIHealthChecker.HEALTH_CHECK_KEY, 'unhealthy', timeout=None)
        cache.set(
            APIHealthChecker.HEALTH_CHECK_TIMESTAMP_KEY,
            timezone.now().isoformat(),
            timeout=None
        )
        logger.error(f"API health status set to: unhealthy. Reason: {reason}")
    
    @staticmethod
    def is_healthy():
        """Check if API is healthy"""
        return cache.get(APIHealthChecker.HEALTH_CHECK_KEY, 'healthy') == 'healthy'
    
    @staticmethod
    def get_status():
        """Get current health status with timestamp"""
        return {
            'status': cache.get(APIHealthChecker.HEALTH_CHECK_KEY, 'healthy'),
            'last_check': cache.get(APIHealthChecker.HEALTH_CHECK_TIMESTAMP_KEY),
        }


class MaintenanceMode:
    """
    Utility class for managing maintenance mode.
    """
    
    MAINTENANCE_MODE_KEY = 'api_maintenance_mode'
    MAINTENANCE_START_KEY = 'maintenance_start_time'
    MAINTENANCE_END_KEY = 'maintenance_end_time'
    MAINTENANCE_REASON_KEY = 'maintenance_reason'
    
    @staticmethod
    def enable(reason=None, estimated_end_time=None):
        """
        Enable maintenance mode.
        
        Args:
            reason: Reason for maintenance
            estimated_end_time: Estimated end time (datetime or ISO string)
        """
        cache.set(MaintenanceMode.MAINTENANCE_MODE_KEY, True, timeout=None)
        cache.set(
            MaintenanceMode.MAINTENANCE_START_KEY,
            timezone.now().isoformat(),
            timeout=None
        )
        
        if estimated_end_time:
            if hasattr(estimated_end_time, 'isoformat'):
                estimated_end_time = estimated_end_time.isoformat()
            cache.set(MaintenanceMode.MAINTENANCE_END_KEY, estimated_end_time, timeout=None)
        
        if reason:
            cache.set(MaintenanceMode.MAINTENANCE_REASON_KEY, reason, timeout=None)
        
        logger.warning(
            f"Maintenance mode enabled. Reason: {reason}, "
            f"Estimated end: {estimated_end_time}"
        )
    
    @staticmethod
    def disable():
        """Disable maintenance mode"""
        cache.delete(MaintenanceMode.MAINTENANCE_MODE_KEY)
        cache.delete(MaintenanceMode.MAINTENANCE_START_KEY)
        cache.delete(MaintenanceMode.MAINTENANCE_END_KEY)
        cache.delete(MaintenanceMode.MAINTENANCE_REASON_KEY)
        
        logger.info("Maintenance mode disabled")
    
    @staticmethod
    def is_enabled():
        """Check if maintenance mode is enabled"""
        return cache.get(MaintenanceMode.MAINTENANCE_MODE_KEY, False)
    
    @staticmethod
    def get_info():
        """Get maintenance mode information"""
        return {
            'enabled': MaintenanceMode.is_enabled(),
            'start_time': cache.get(MaintenanceMode.MAINTENANCE_START_KEY),
            'estimated_end_time': cache.get(MaintenanceMode.MAINTENANCE_END_KEY),
            'reason': cache.get(MaintenanceMode.MAINTENANCE_REASON_KEY),
        }


def check_api_availability():
    """
    Check if API is available for requests.
    
    Returns:
        Tuple of (is_available, reason)
    """
    if MaintenanceMode.is_enabled():
        return False, 'maintenance_mode'
    
    if not APIHealthChecker.is_healthy():
        return False, 'unhealthy'
    
    return True, None


def require_api_available(view_func):
    """
    Decorator to check API availability before processing view.
    
    Example:
        @require_api_available
        def my_view(request):
            # View logic
            pass
    """
    from functools import wraps
    
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        is_available, reason = check_api_availability()
        
        if not is_available:
            if reason == 'maintenance_mode':
                return Response(
                    {
                        'error': True,
                        'error_code': 'API_MAINTENANCE',
                        'message': 'The system is currently undergoing maintenance',
                        'suggestion': 'Please try again later.',
                    },
                    status=status.HTTP_503_SERVICE_UNAVAILABLE
                )
            else:
                return Response(
                    {
                        'error': True,
                        'error_code': 'API_UNAVAILABLE',
                        'message': 'Service temporarily unavailable',
                        'suggestion': 'Please try again in a few moments.',
                    },
                    status=status.HTTP_503_SERVICE_UNAVAILABLE
                )
        
        return view_func(request, *args, **kwargs)
    
    return wrapper
