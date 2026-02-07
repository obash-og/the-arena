"""
Celery tasks for email verification.

This module contains asynchronous tasks for:
- Sending verification emails with retry logic
- Cleaning up expired verification tokens

Tasks are configured with exponential backoff retry logic to handle
transient email sending failures.
"""

from celery import shared_task
from celery.utils.log import get_task_logger
from django.utils import timezone
from datetime import timedelta

from users.models import User, EmailVerificationToken
from users.services.email_verification import EmailVerificationService

logger = get_task_logger(__name__)


@shared_task(bind=True, max_retries=3)
def send_verification_email_task(self, user_id: int, token: str) -> dict:
    """
    Send verification email asynchronously with retry logic for transient failures.

    Retries on:
    - 500 errors (server errors)
    - 429 errors (rate limit)

    Does not retry on:
    - 4xx client errors (except 429)
    - Authentication errors (401)

    Retry strategy:
    - max_retries: 3
    - Exponential backoff: 2^retries seconds (1s, 2s, 4s)

    Args:
        user_id: ID of the user to send the email to
        token: Plain text verification token to include in the email

    Returns:
        dict: Result dictionary with success status and message

    Raises:
        Exception: Re-raises exceptions to trigger Celery retry logic

    Example:
        >>> send_verification_email_task.delay(user_id=123, token='abc123...')
    """
    try:
        # Get user from database
        user = User.objects.get(id=user_id)

        logger.info(
            f"Attempting to send verification email to {user.email} "
            f"(attempt {self.request.retries + 1}/{self.max_retries + 1})"
        )

        # Send verification email using the service
        success = EmailVerificationService.send_verification_email(user, token)

        if not success:
            # If send_verification_email returns False, raise exception to trigger retry
            error_msg = f"Failed to send verification email to {user.email}"
            logger.error(error_msg)
            raise Exception(error_msg)

        logger.info(f"Successfully sent verification email to {user.email}")

        # Log successful email send
        EmailVerificationService.log_email_attempt(
            email=user.email,
            ip_address='127.0.0.1',  # Use localhost IP for Celery tasks
            attempt_type='send',
            success=True,
            error_message=None
        )

        return {
            'success': True,
            'message': f'Verification email sent to {user.email}',
            'user_id': user_id,
            'email': user.email
        }

    except User.DoesNotExist:
        # Don't retry if user doesn't exist
        error_msg = f"User with id {user_id} does not exist"
        logger.error(error_msg)

        return {
            'success': False,
            'message': error_msg,
            'user_id': user_id
        }

    except Exception as e:
        # Log the error
        logger.error(
            f"Error sending verification email (attempt {self.request.retries + 1}): {str(e)}"
        )

        # Log failed email send attempt if we have user info
        try:
            user = User.objects.get(id=user_id)
            EmailVerificationService.log_email_attempt(
                email=user.email,
                ip_address='127.0.0.1',  # Use localhost IP for Celery tasks
                attempt_type='send',
                success=False,
                error_message=str(e)
            )
        except User.DoesNotExist:
            pass

        # Enhanced error handling for Brevo API errors
        should_retry = False
        try:
            from anymail.exceptions import AnymailAPIError

            if isinstance(e, AnymailAPIError):
                status_code = getattr(e, 'status_code', None)

                # Safely get error message
                try:
                    error_message = e.args[0] if e.args else "Unknown Brevo API error"
                except:
                    error_message = "Unknown Brevo API error"

                logger.error(
                    f"Brevo API error sending verification email: "
                    f"Status {status_code} - {error_message}",
                    extra={
                        'user_id': user_id,
                        'status_code': status_code,
                        'operation': 'send_verification_email_task',
                        'retry_count': self.request.retries
                    }
                )

                # Handle specific error codes
                if status_code == 401:
                    logger.critical(
                        "Brevo authentication failed - check BREVO_API_KEY configuration",
                        extra={'user_id': user_id}
                    )
                    should_retry = False
                elif status_code == 429:
                    logger.warning(
                        f"Brevo rate limit exceeded for verification email - will retry",
                        extra={'user_id': user_id,
                               'retry_count': self.request.retries}
                    )
                    should_retry = True
                elif status_code and status_code >= 500:
                    logger.error(
                        f"Brevo server error ({status_code}) for verification email - will retry",
                        extra={'user_id': user_id, 'status_code': status_code,
                               'retry_count': self.request.retries}
                    )
                    should_retry = True
                elif status_code and 400 <= status_code < 500:
                    logger.error(
                        f"Brevo client error ({status_code}) for verification email - will not retry",
                        extra={'user_id': user_id, 'status_code': status_code}
                    )
                    should_retry = False

                # Retry if appropriate
                if should_retry:
                    countdown = 2 ** self.request.retries
                    logger.info(
                        f"Retrying verification email in {countdown} seconds "
                        f"(attempt {self.request.retries + 1}/{self.max_retries})"
                    )
                    raise self.retry(exc=e, countdown=countdown)
            else:
                # For non-Brevo errors, use generic retry logic
                # This maintains backward compatibility with existing error handling
                logger.warning(
                    f"Non-Brevo error sending verification email - will retry",
                    extra={'user_id': user_id,
                           'retry_count': self.request.retries}
                )
                should_retry = True
                countdown = 2 ** self.request.retries
                raise self.retry(exc=e, countdown=countdown)

        except ImportError:
            # anymail not installed - use generic retry logic
            logger.warning(
                f"Error sending verification email - will retry",
                extra={'user_id': user_id, 'retry_count': self.request.retries}
            )
            countdown = 2 ** self.request.retries
            raise self.retry(exc=e, countdown=countdown)


@shared_task
def cleanup_expired_tokens_task() -> dict:
    """
    Clean up expired verification tokens from the database.

    This task runs daily to delete verification tokens that:
    - Have expired (expires_at < now)
    - Are older than 30 days

    This helps maintain database performance and removes stale data.

    Returns:
        dict: Result dictionary with count of deleted tokens

    Example:
        >>> cleanup_expired_tokens_task.delay()
    """
    try:
        logger.info("Starting cleanup of expired verification tokens")

        # Calculate cutoff date (30 days ago)
        cutoff_date = timezone.now() - timedelta(days=30)

        # Find expired tokens older than 30 days
        expired_tokens = EmailVerificationToken.objects.filter(
            expires_at__lt=timezone.now(),
            created_at__lt=cutoff_date
        )

        # Count before deletion
        count = expired_tokens.count()

        # Delete expired tokens
        expired_tokens.delete()

        logger.info(
            f"Successfully deleted {count} expired verification tokens")

        return {
            'success': True,
            'message': f'Deleted {count} expired tokens',
            'deleted_count': count,
            'cutoff_date': cutoff_date.isoformat()
        }

    except Exception as e:
        error_msg = f"Error during token cleanup: {str(e)}"
        logger.error(error_msg)

        return {
            'success': False,
            'message': error_msg,
            'deleted_count': 0
        }
