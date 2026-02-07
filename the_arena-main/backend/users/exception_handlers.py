"""
Custom exception handlers for API responses.
"""
from rest_framework.views import exception_handler
from rest_framework.exceptions import Throttled


def custom_exception_handler(exc, context):
    """
    Custom exception handler that provides user-friendly error messages.
    
    Specifically handles rate limiting (throttling) exceptions with clear
    messages about when the user can retry.
    """
    # Call REST framework's default exception handler first
    response = exception_handler(exc, context)
    
    # Handle throttling exceptions
    if isinstance(exc, Throttled):
        custom_response_data = {
            'error': 'rate_limit_exceeded',
            'message': 'Too many requests. Please slow down and try again later.',
            'detail': f'Request was throttled. Expected available in {exc.wait} seconds.',
            'retry_after': exc.wait
        }
        
        # Add user-friendly message based on wait time
        if exc.wait:
            if exc.wait < 60:
                custom_response_data['user_message'] = f'Please wait {int(exc.wait)} seconds before trying again.'
            elif exc.wait < 3600:
                minutes = int(exc.wait / 60)
                custom_response_data['user_message'] = f'Please wait {minutes} minute(s) before trying again.'
            else:
                hours = int(exc.wait / 3600)
                custom_response_data['user_message'] = f'Please wait {hours} hour(s) before trying again.'
        
        response.data = custom_response_data
    
    return response
