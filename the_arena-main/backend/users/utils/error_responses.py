"""
Error Response Utilities for Email Verification

This module provides consistent error response formatting for email verification
and authentication endpoints. All error responses follow a standardized structure
with error codes, messages, and actionable next steps.

Follows SOLID principles:
- Single Responsibility: Handles only error response formatting
- Open/Closed: Easy to extend with new error types
- DRY: Eliminates duplicate error response code across views
"""

import logging
from typing import Optional, Dict, Any
from rest_framework import status
from rest_framework.response import Response

logger = logging.getLogger(__name__)


# Error code constants for email verification
class VerificationErrorCodes:
    """
    Centralized error codes for email verification system.
    
    These codes are used consistently across all verification endpoints
    to provide clear, actionable error messages to clients.
    """
    # Token validation errors
    TOKEN_INVALID = "TOKEN_INVALID"
    TOKEN_EXPIRED = "TOKEN_EXPIRED"
    TOKEN_USED = "TOKEN_USED"
    
    # Email sending errors
    EMAIL_SEND_FAILED = "EMAIL_SEND_FAILED"
    EMAIL_REQUIRED = "EMAIL_REQUIRED"
    INVALID_EMAIL = "INVALID_EMAIL"
    
    # Rate limiting errors
    RATE_LIMIT_EXCEEDED = "RATE_LIMIT_EXCEEDED"
    
    # Authentication errors
    EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED"
    ALREADY_VERIFIED = "ALREADY_VERIFIED"
    
    # Generic errors
    SERVER_ERROR = "SERVER_ERROR"
    VERIFICATION_FAILED = "VERIFICATION_FAILED"
    USER_NOT_FOUND = "USER_NOT_FOUND"


# Error message templates with next steps
ERROR_MESSAGES = {
    VerificationErrorCodes.TOKEN_INVALID: {
        'message': 'This verification link is invalid or has been tampered with.',
        'next_steps': 'Request a new verification email from the login page.',
        'http_status': status.HTTP_400_BAD_REQUEST
    },
    VerificationErrorCodes.TOKEN_EXPIRED: {
        'message': 'This verification link has expired.',
        'next_steps': 'Request a new verification email from the login page.',
        'http_status': status.HTTP_400_BAD_REQUEST,
        'details': {
            'expiration_hours': 24
        }
    },
    VerificationErrorCodes.TOKEN_USED: {
        'message': 'This verification link has already been used. Your account is already verified.',
        'next_steps': 'You can proceed to login.',
        'http_status': status.HTTP_400_BAD_REQUEST
    },
    VerificationErrorCodes.EMAIL_SEND_FAILED: {
        'message': 'We encountered an issue sending the verification email.',
        'next_steps': 'Please try again in a few minutes. If the problem persists, contact support.',
        'http_status': status.HTTP_500_INTERNAL_SERVER_ERROR
    },
    VerificationErrorCodes.EMAIL_REQUIRED: {
        'message': 'Email address is required.',
        'next_steps': 'Please provide your email address.',
        'http_status': status.HTTP_400_BAD_REQUEST
    },
    VerificationErrorCodes.INVALID_EMAIL: {
        'message': 'Please provide a valid email address.',
        'next_steps': 'Check your email address and try again.',
        'http_status': status.HTTP_400_BAD_REQUEST
    },
    VerificationErrorCodes.RATE_LIMIT_EXCEEDED: {
        'message': 'Too many verification requests. Please slow down.',
        'next_steps': 'Wait a few minutes before requesting another verification email.',
        'http_status': status.HTTP_429_TOO_MANY_REQUESTS
    },
    VerificationErrorCodes.EMAIL_NOT_VERIFIED: {
        'message': 'Please verify your email address before logging in.',
        'next_steps': 'Check your email for a verification link or request a new one from the login page.',
        'http_status': status.HTTP_403_FORBIDDEN
    },
    VerificationErrorCodes.ALREADY_VERIFIED: {
        'message': 'Your email address is already verified.',
        'next_steps': 'You can proceed to login.',
        'http_status': status.HTTP_400_BAD_REQUEST
    },
    VerificationErrorCodes.SERVER_ERROR: {
        'message': 'An unexpected error occurred while processing your request.',
        'next_steps': 'Please try again later or contact support if the problem persists.',
        'http_status': status.HTTP_500_INTERNAL_SERVER_ERROR
    },
    VerificationErrorCodes.VERIFICATION_FAILED: {
        'message': 'Email verification failed.',
        'next_steps': 'Please try again or contact support if the problem persists.',
        'http_status': status.HTTP_400_BAD_REQUEST
    },
    VerificationErrorCodes.USER_NOT_FOUND: {
        'message': 'User account not found.',
        'next_steps': 'Please register for a new account.',
        'http_status': status.HTTP_404_NOT_FOUND
    }
}


def create_error_response(
    error_code: str,
    custom_message: Optional[str] = None,
    custom_next_steps: Optional[str] = None,
    additional_details: Optional[Dict[str, Any]] = None,
    log_error: bool = True,
    log_context: Optional[Dict[str, Any]] = None
) -> Response:
    """
    Create a standardized error response for email verification endpoints.
    
    This function ensures all error responses follow a consistent format with:
    - Error code for programmatic handling
    - Human-readable error message
    - Actionable next steps for the user
    - Optional additional details
    - Appropriate HTTP status code
    
    Args:
        error_code: Error code from VerificationErrorCodes
        custom_message: Optional custom message to override default
        custom_next_steps: Optional custom next steps to override default
        additional_details: Optional dict of additional error details
        log_error: Whether to log this error (default: True)
        log_context: Optional dict of context for logging (user_id, ip, etc.)
    
    Returns:
        Response object with standardized error format
    
    Example:
        >>> create_error_response(
        ...     VerificationErrorCodes.TOKEN_EXPIRED,
        ...     log_context={'user_id': 123, 'ip': '192.168.1.1'}
        ... )
    """
    # Get error template
    error_template = ERROR_MESSAGES.get(error_code)
    
    if not error_template:
        # Fallback to generic error if code not found
        logger.warning(f"Unknown error code: {error_code}")
        error_template = ERROR_MESSAGES[VerificationErrorCodes.SERVER_ERROR]
        error_code = VerificationErrorCodes.SERVER_ERROR
    
    # Build error response
    error_data = {
        'success': False,
        'error': {
            'code': error_code,
            'message': custom_message or error_template['message'],
            'next_steps': custom_next_steps or error_template['next_steps']
        }
    }
    
    # Add default details if present in template
    if 'details' in error_template:
        error_data['error']['details'] = error_template['details'].copy()
    
    # Add or merge additional details
    if additional_details:
        if 'details' in error_data['error']:
            error_data['error']['details'].update(additional_details)
        else:
            error_data['error']['details'] = additional_details
    
    # Log error if requested
    if log_error:
        log_message = f"Error response: {error_code} - {error_data['error']['message']}"
        
        if log_context:
            log_message += f" | Context: {log_context}"
        
        # Log at appropriate level based on HTTP status
        http_status = error_template['http_status']
        if http_status >= 500:
            logger.error(log_message)
        elif http_status >= 400:
            logger.warning(log_message)
        else:
            logger.info(log_message)
    
    return Response(error_data, status=error_template['http_status'])


def create_success_response(
    message: str,
    data: Optional[Dict[str, Any]] = None,
    http_status: int = status.HTTP_200_OK
) -> Response:
    """
    Create a standardized success response.
    
    Provides consistent success response format to match error responses.
    
    Args:
        message: Success message
        data: Optional dict of response data
        http_status: HTTP status code (default: 200)
    
    Returns:
        Response object with standardized success format
    
    Example:
        >>> create_success_response(
        ...     'Email verified successfully',
        ...     data={'user_id': 123, 'tokens': {...}}
        ... )
    """
    response_data = {
        'success': True,
        'message': message
    }
    
    if data:
        response_data.update(data)
    
    return Response(response_data, status=http_status)


def log_email_send_failure(
    email: str,
    error: Exception,
    ip_address: Optional[str] = None,
    additional_context: Optional[Dict[str, Any]] = None
) -> None:
    """
    Log email send failures with comprehensive context.
    
    Provides detailed logging for email send failures to aid in debugging
    and monitoring. Logs include error details, user context, and any
    additional information provided. Includes enhanced handling for
    Brevo API errors.
    
    Args:
        email: Email address that failed to receive email
        error: Exception that occurred during email send
        ip_address: Optional IP address of the request
        additional_context: Optional dict of additional context
    
    Example:
        >>> try:
        ...     send_email(user)
        ... except Exception as e:
        ...     log_email_send_failure(
        ...         user.email,
        ...         e,
        ...         ip_address='192.168.1.1',
        ...         additional_context={'user_id': user.id}
        ...     )
    """
    log_data = {
        'email': email,
        'error_type': type(error).__name__,
        'ip_address': ip_address
    }
    
    # Safely extract error message
    try:
        if hasattr(error, 'args') and error.args:
            log_data['error_message'] = str(error.args[0])
        else:
            log_data['error_message'] = type(error).__name__
    except:
        log_data['error_message'] = type(error).__name__
    
    if additional_context:
        log_data.update(additional_context)
    
    # Check if this is a Brevo API error and extract additional details
    try:
        from anymail.exceptions import AnymailAPIError
        
        if isinstance(error, AnymailAPIError):
            # Add Brevo-specific error information
            status_code = getattr(error, 'status_code', None)
            log_data['brevo_status_code'] = status_code
            log_data['backend_name'] = getattr(error, 'backend_name', 'Brevo')
            
            # Try to get response info safely
            response = getattr(error, 'response', None)
            if response:
                log_data['brevo_response_status'] = getattr(response, 'status_code', None)
                # Don't try to serialize the full response object
                log_data['has_response'] = True
            
            # Provide clear error messages for common Brevo errors
            if status_code == 401:
                log_data['error_description'] = 'Brevo authentication failed - check BREVO_API_KEY'
            elif status_code == 429:
                log_data['error_description'] = 'Brevo rate limit exceeded - retry later'
            elif status_code and status_code >= 500:
                log_data['error_description'] = f'Brevo server error ({status_code})'
            elif status_code and 400 <= status_code < 500:
                log_data['error_description'] = f'Brevo client error ({status_code}) - check request data'
    except ImportError:
        # anymail not installed, skip Brevo-specific handling
        pass
    except Exception as e:
        # If there's any error extracting Brevo info, log it but don't fail
        logger.debug(f"Error extracting Brevo error details: {e}")
    
    logger.error(
        f"Email send failure: {log_data}",
        exc_info=True,
        extra={'email_send_failure': log_data}
    )


def log_verification_attempt(
    success: bool,
    error_code: Optional[str] = None,
    user_id: Optional[int] = None,
    email: Optional[str] = None,
    ip_address: Optional[str] = None,
    additional_context: Optional[Dict[str, Any]] = None
) -> None:
    """
    Log email verification attempts for monitoring and analytics.
    
    Provides structured logging for verification attempts to track:
    - Success/failure rates
    - Common error patterns
    - Potential security issues (repeated failures from same IP)
    
    Args:
        success: Whether the verification attempt succeeded
        error_code: Optional error code if verification failed
        user_id: Optional user ID
        email: Optional email address
        ip_address: Optional IP address of the request
        additional_context: Optional dict of additional context
    
    Example:
        >>> log_verification_attempt(
        ...     success=False,
        ...     error_code=VerificationErrorCodes.TOKEN_EXPIRED,
        ...     user_id=123,
        ...     ip_address='192.168.1.1'
        ... )
    """
    log_data = {
        'success': success,
        'error_code': error_code,
        'user_id': user_id,
        'email': email,
        'ip_address': ip_address
    }
    
    if additional_context:
        log_data.update(additional_context)
    
    log_message = f"Verification attempt: {'SUCCESS' if success else 'FAILED'}"
    if error_code:
        log_message += f" ({error_code})"
    
    if success:
        logger.info(log_message, extra={'verification_attempt': log_data})
    else:
        logger.warning(log_message, extra={'verification_attempt': log_data})


def get_client_ip(request) -> str:
    """
    Extract client IP address from request.
    
    Handles both direct connections and proxied requests by checking
    X-Forwarded-For header first.
    
    Args:
        request: Django request object
    
    Returns:
        Client IP address as string
    """
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        # X-Forwarded-For can contain multiple IPs, take the first one
        ip = x_forwarded_for.split(',')[0].strip()
    else:
        ip = request.META.get('REMOTE_ADDR', 'unknown')
    return ip
