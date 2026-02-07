"""
Email Verification Service

This service handles all email verification logic following SOLID principles.
Provides methods for token generation, validation, email sending, and token lifecycle management.

Security features:
- Cryptographically secure token generation using secrets.token_urlsafe(32)
- SHA-256 hashing for token storage
- Single-use tokens with expiration
- User binding to prevent token substitution attacks
"""

import secrets
import hashlib
from typing import Tuple, Optional
from datetime import timedelta

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.utils import timezone
from django.utils.html import strip_tags

from users.models import User, EmailVerificationToken, EmailVerificationAttempt


class EmailVerificationService:
    """
    Service class for handling email verification logic.
    Follows Single Responsibility Principle by focusing solely on email verification.
    """

    @staticmethod
    def _hash_token(token: str) -> str:
        """
        Hash a token using SHA-256.

        Args:
            token: Plain text token to hash

        Returns:
            SHA-256 hash of the token as a hexadecimal string
        """
        return hashlib.sha256(token.encode()).hexdigest()

    @staticmethod
    def generate_verification_token(user: User, ip_address: Optional[str] = None) -> str:
        """
        Generate a new verification token for a user.

        Creates a cryptographically secure token using secrets.token_urlsafe(32),
        stores its SHA-256 hash in the database, and sets expiration to 24 hours.

        Args:
            user: The user for whom to generate the token
            ip_address: Optional IP address of the request

        Returns:
            The plain text token (to be sent in email)

        Security:
            - Uses secrets.token_urlsafe(32) for cryptographic security
            - Stores only SHA-256 hash in database
            - Token expires after 24 hours
        """
        # Generate cryptographically secure token
        token = secrets.token_urlsafe(32)

        # Hash the token for storage
        token_hash = EmailVerificationService._hash_token(token)

        # Calculate expiration time (24 hours from now)
        expires_at = timezone.now() + timedelta(hours=24)

        # Create token record
        EmailVerificationToken.objects.create(
            user=user,
            token_hash=token_hash,
            expires_at=expires_at,
            ip_address=ip_address
        )

        return token

    @staticmethod
    def validate_verification_token(token: str) -> Tuple[bool, Optional[User], str]:
        """
        Validate a verification token and return the associated user if valid.

        Performs comprehensive validation:
        - Token exists in database
        - Token has not expired
        - Token has not been used
        - Returns appropriate error messages for each failure case

        Args:
            token: The plain text token to validate

        Returns:
            Tuple of (is_valid, user, error_message)
            - is_valid: True if token is valid, False otherwise
            - user: User object if valid, None otherwise
            - error_message: Empty string if valid, error description otherwise

        Error codes:
            - "TOKEN_INVALID": Token not found or invalid format
            - "TOKEN_EXPIRED": Token has expired
            - "TOKEN_USED": Token has already been used
        """
        # Hash the provided token
        token_hash = EmailVerificationService._hash_token(token)

        try:
            # Look up token by hash
            token_obj = EmailVerificationToken.objects.select_related('user').get(
                token_hash=token_hash
            )
        except EmailVerificationToken.DoesNotExist:
            return False, None, "TOKEN_INVALID"

        # Check if token has been used
        if token_obj.is_used:
            return False, None, "TOKEN_USED"

        # Check if token has expired
        if token_obj.is_expired():
            return False, None, "TOKEN_EXPIRED"

        # Token is valid
        return True, token_obj.user, ""

    @staticmethod
    def send_verification_email(user: User, token: str) -> bool:
        """
        Send verification email with magic link to user.

        Constructs a verification URL with the token and sends an HTML email
        to the user's registered email address.

        Args:
            user: The user to send the email to
            token: The plain text verification token

        Returns:
            True if email was sent successfully, False otherwise

        Note:
            Uses Django's email backend configured in settings.
            In development, may use console backend for testing.
            Includes enhanced error handling for Brevo API errors.
        """
        import logging
        logger = logging.getLogger(__name__)
        
        try:
            # Construct verification URL
            verification_url = f"{settings.WEBSITE_URL}/verify-email?token={token}"

            # Render email using template service
            subject = 'Verify your email address - The Arena Hive'

            from users.services.email_template import EmailTemplateService

            html_content, text_content = EmailTemplateService.render_email(
                'verification_email',
                {
                    'user': user,
                    'verification_url': verification_url,
                    'expiration_hours': 24,
                }
            )

            # Create email message
            email = EmailMultiAlternatives(
                subject=subject,
                body=text_content,
                from_email=settings.DEFAULT_FROM_EMAIL or 'noreply@thearenahive.com',
                to=[user.email]
            )

            # Attach HTML version
            email.attach_alternative(html_content, "text/html")

            # Get connection with timeout to prevent indefinite hanging
            connection = email.get_connection()
            if hasattr(connection, 'timeout'):
                connection.timeout = 10  # 10 second timeout

            # Send email
            email.send(fail_silently=False)

            # Track successful email send
            from users.utils import track_email_send
            track_email_send(
                email_type='verification',
                recipient=user.email,
                success=True
            )

            return True

        except Exception as e:
            # Track failed email send
            from users.utils import track_email_send
            track_email_send(
                email_type='verification',
                recipient=user.email,
                success=False
            )
            
            # Enhanced error handling for Brevo API errors
            try:
                from anymail.exceptions import AnymailAPIError
                
                if isinstance(e, AnymailAPIError):
                    # Extract Brevo-specific error information
                    status_code = getattr(e, 'status_code', None)
                    response_data = getattr(e, 'response', None)
                    
                    # Safely get error message without triggering __str__ issues
                    try:
                        error_message = e.args[0] if e.args else "Unknown Brevo API error"
                    except:
                        error_message = "Unknown Brevo API error"
                    
                    # Log with Brevo-specific details
                    logger.error(
                        f"Brevo API error sending verification email: "
                        f"Status {status_code} - {error_message}",
                        extra={
                            'user_id': user.id,
                            'user_email': user.email,
                            'status_code': status_code,
                            'error_message': error_message,
                            'has_response': response_data is not None,
                            'operation': 'send_verification_email'
                        }
                    )
                    
                    # Handle specific error codes
                    if status_code == 401:
                        logger.critical(
                            "Brevo authentication failed - check BREVO_API_KEY configuration",
                            extra={'user_id': user.id}
                        )
                    elif status_code == 429:
                        logger.warning(
                            f"Brevo rate limit exceeded for user {user.id}",
                            extra={'user_id': user.id, 'user_email': user.email}
                        )
                        # Track rate limit hit
                        from users.utils import log_brevo_rate_limit
                        log_brevo_rate_limit()
                    elif status_code and status_code >= 500:
                        logger.error(
                            f"Brevo server error ({status_code}) for user {user.id}",
                            extra={'user_id': user.id, 'status_code': status_code}
                        )
                else:
                    # Non-Brevo error - use standard logging
                    from users.utils import log_email_send_failure
                    log_email_send_failure(
                        email=user.email,
                        error=e,
                        additional_context={
                            'user_id': user.id,
                            'operation': 'send_verification_email'
                        }
                    )
            except ImportError:
                # anymail not installed - use standard logging
                from users.utils import log_email_send_failure
                log_email_send_failure(
                    email=user.email,
                    error=e,
                    additional_context={
                        'user_id': user.id,
                        'operation': 'send_verification_email'
                    }
                )
            
            return False

    @staticmethod
    def mark_token_as_used(token: str) -> bool:
        """
        Mark a verification token as used.

        Updates the token record to set is_used=True and used_at=current_timestamp.
        This prevents token reuse.

        Args:
            token: The plain text token to mark as used

        Returns:
            True if token was marked as used, False if token not found
        """
        token_hash = EmailVerificationService._hash_token(token)

        try:
            token_obj = EmailVerificationToken.objects.get(
                token_hash=token_hash)
            token_obj.is_used = True
            token_obj.used_at = timezone.now()
            token_obj.save(update_fields=['is_used', 'used_at'])
            return True
        except EmailVerificationToken.DoesNotExist:
            return False

    @staticmethod
    def invalidate_user_tokens(user: User) -> int:
        """
        Invalidate all unused verification tokens for a user.

        Marks all unused tokens for the user as used. This is typically called
        when a new verification email is requested, to ensure old tokens cannot
        be used.

        Args:
            user: The user whose tokens should be invalidated

        Returns:
            Number of tokens that were invalidated
        """
        # Get all unused, non-expired tokens for the user
        tokens = EmailVerificationToken.objects.filter(
            user=user,
            is_used=False
        )

        # Mark them all as used
        count = tokens.update(
            is_used=True,
            used_at=timezone.now()
        )

        return count

    @staticmethod
    def log_email_attempt(
        email: str,
        ip_address: str,
        attempt_type: str,
        success: bool,
        error_message: Optional[str] = None
    ) -> None:
        """
        Log an email verification attempt for monitoring and debugging.

        Creates an EmailVerificationAttempt record to track email sends
        and token validations.

        Args:
            email: Email address associated with the attempt
            ip_address: IP address of the request
            attempt_type: Type of attempt ('send' or 'verify')
            success: Whether the attempt was successful
            error_message: Optional error details if attempt failed
        """
        EmailVerificationAttempt.objects.create(
            email=email,
            ip_address=ip_address,
            attempt_type=attempt_type,
            success=success,
            error_message=error_message
        )
