"""
Utility modules for users app.
"""

from .error_responses import (
    VerificationErrorCodes,
    create_error_response,
    create_success_response,
    log_email_send_failure,
    log_verification_attempt,
    get_client_ip
)

from .email_metrics import (
    track_email_send,
    get_email_metrics,
    log_brevo_rate_limit,
    get_brevo_dashboard_url,
    get_brevo_api_docs_url,
    EmailMetrics
)

__all__ = [
    'VerificationErrorCodes',
    'create_error_response',
    'create_success_response',
    'log_email_send_failure',
    'log_verification_attempt',
    'get_client_ip',
    'track_email_send',
    'get_email_metrics',
    'log_brevo_rate_limit',
    'get_brevo_dashboard_url',
    'get_brevo_api_docs_url',
    'EmailMetrics'
]
