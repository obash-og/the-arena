"""
Celery tasks for notifications module.
"""
import logging
from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings
from django.template.loader import render_to_string
from users.services.email_template import EmailTemplateService

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3)
def send_email_notification(self, user_email, subject, message, html_message=None):
    """
    Send email notification to a user with retry logic for transient failures.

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
        user_email: Email address of the recipient
        subject: Email subject
        message: Plain text message
        html_message: Optional HTML message

    Returns:
        dict: Status of email sending
    """
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user_email],
            html_message=html_message,
            fail_silently=False,
        )

        # Track successful email send
        from users.utils import track_email_send
        track_email_send(
            email_type='notification',
            recipient=user_email,
            success=True
        )

        return {
            'status': 'success',
            'message': f'Email sent to {user_email}'
        }

    except Exception as e:
        # Track failed email send
        from users.utils import track_email_send
        track_email_send(
            email_type='notification',
            recipient=user_email,
            success=False
        )
        
        # Enhanced error handling for Brevo API errors
        should_retry = False
        try:
            from anymail.exceptions import AnymailAPIError
            
            if isinstance(e, AnymailAPIError):
                # Extract Brevo-specific error information
                status_code = getattr(e, 'status_code', None)
                response_data = getattr(e, 'response', None)
                
                # Safely get error message
                try:
                    error_message = e.args[0] if e.args else "Unknown Brevo API error"
                except:
                    error_message = "Unknown Brevo API error"
                
                # Log with Brevo-specific details
                logger.error(
                    f"Brevo API error sending email notification: "
                    f"Status {status_code} - {error_message}",
                    extra={
                        'user_email': user_email,
                        'status_code': status_code,
                        'error_message': error_message,
                        'has_response': response_data is not None,
                        'operation': 'send_email_notification',
                        'subject': subject,
                        'retry_count': self.request.retries
                    }
                )
                
                # Handle specific error codes
                if status_code == 401:
                    logger.critical(
                        "Brevo authentication failed - check BREVO_API_KEY configuration",
                        extra={'user_email': user_email}
                    )
                    # Don't retry on authentication errors
                    should_retry = False
                elif status_code == 429:
                    logger.warning(
                        f"Brevo rate limit exceeded for {user_email} - will retry",
                        extra={'user_email': user_email, 'retry_count': self.request.retries}
                    )
                    # Track rate limit hit
                    from users.utils import log_brevo_rate_limit
                    log_brevo_rate_limit()
                    # Retry on rate limit errors
                    should_retry = True
                elif status_code and status_code >= 500:
                    logger.error(
                        f"Brevo server error ({status_code}) for {user_email} - will retry",
                        extra={'user_email': user_email, 'status_code': status_code, 'retry_count': self.request.retries}
                    )
                    # Retry on server errors
                    should_retry = True
                elif status_code and 400 <= status_code < 500:
                    logger.error(
                        f"Brevo client error ({status_code}) for {user_email} - will not retry",
                        extra={'user_email': user_email, 'status_code': status_code}
                    )
                    # Don't retry on other 4xx client errors
                    should_retry = False
                
                # Retry if appropriate
                if should_retry:
                    # Exponential backoff: 2^retries seconds
                    countdown = 2 ** self.request.retries
                    logger.info(
                        f"Retrying email send to {user_email} in {countdown} seconds "
                        f"(attempt {self.request.retries + 1}/{self.max_retries})"
                    )
                    raise self.retry(exc=e, countdown=countdown)
            else:
                # Non-Brevo error - use standard logging
                from users.utils import log_email_send_failure
                log_email_send_failure(
                    email=user_email,
                    error=e,
                    additional_context={
                        'operation': 'send_email_notification',
                        'subject': subject
                    }
                )
        except ImportError:
            # anymail not installed - use standard logging
            from users.utils import log_email_send_failure
            log_email_send_failure(
                email=user_email,
                error=e,
                additional_context={
                    'operation': 'send_email_notification',
                    'subject': subject
                }
            )
        
        return {
            'status': 'error',
            'message': str(e)
        }


@shared_task(bind=True, max_retries=3)
def send_gameweek_notification(self, gameweek_id):
    """
    Send notification to all users about a new published game week with retry logic.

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
        gameweek_id: ID of the published game week

    Returns:
        dict: Summary of notifications sent
    """
    from gamification.models import GameWeek
    from users.models import User
    from notifications.utils import create_notification

    try:
        gameweek = GameWeek.objects.get(id=gameweek_id)

        if not gameweek.is_published:
            return {
                'status': 'error',
                'message': 'Game week is not published'
            }

        # Get all active users
        users = User.objects.filter(is_active=True)
        notifications_sent = 0
        email_failures = 0

        for user in users:
            # Create in-app notification
            create_notification(
                user=user,
                notification_type='gameweek',
                title='New Game Week Published!',
                message=f'Game Week {gameweek.week_number} is now available. Submit your predictions before {gameweek.prediction_deadline.strftime("%B %d, %Y at %I:%M %p")}.',
                link=f'/predictions/{gameweek.id}'
            )

            # Send email notification (optional, can be controlled by user preferences)
            try:
                context = {
                    'username': user.username,
                    'gameweek_number': gameweek.week_number,
                    'gameweek_id': gameweek.id,
                    'prediction_deadline': gameweek.prediction_deadline.strftime("%B %d, %Y at %I:%M %p"),
                }
                html_content, text_content = EmailTemplateService.render_email(
                    'gameweek_notification',
                    context
                )
                
                send_email_notification.delay(
                    user_email=user.email,
                    subject=f'The Arena Hive - Game Week {gameweek.week_number} is Live!',
                    message=text_content,
                    html_message=html_content,
                )
                
                notifications_sent += 1
                
            except Exception as e:
                # Enhanced error handling for Brevo API errors
                email_failures += 1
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
                            f"Brevo API error sending gameweek notification: "
                            f"Status {status_code} - {error_message}",
                            extra={
                                'user_id': user.id,
                                'user_email': user.email,
                                'gameweek_id': gameweek_id,
                                'status_code': status_code,
                                'operation': 'send_gameweek_notification'
                            }
                        )
                        
                        # Handle specific error codes
                        if status_code == 401:
                            logger.critical(
                                "Brevo authentication failed - check BREVO_API_KEY configuration",
                                extra={'gameweek_id': gameweek_id}
                            )
                        elif status_code == 429:
                            logger.warning(
                                f"Brevo rate limit exceeded during gameweek notification",
                                extra={'gameweek_id': gameweek_id, 'user_id': user.id}
                            )
                    else:
                        # Non-Brevo error
                        from users.utils import log_email_send_failure
                        log_email_send_failure(
                            email=user.email,
                            error=e,
                            additional_context={
                                'user_id': user.id,
                                'gameweek_id': gameweek_id,
                                'operation': 'send_gameweek_notification'
                            }
                        )
                except ImportError:
                    # anymail not installed
                    from users.utils import log_email_send_failure
                    log_email_send_failure(
                        email=user.email,
                        error=e,
                        additional_context={
                            'user_id': user.id,
                            'gameweek_id': gameweek_id,
                            'operation': 'send_gameweek_notification'
                        }
                    )

        return {
            'status': 'success',
            'gameweek_id': gameweek_id,
            'notifications_sent': notifications_sent,
            'email_failures': email_failures
        }

    except GameWeek.DoesNotExist:
        logger.error(f'Game week with id {gameweek_id} not found')
        return {
            'status': 'error',
            'message': f'Game week with id {gameweek_id} not found'
        }
    except Exception as e:
        # Enhanced error handling for Brevo API errors
        should_retry = False
        try:
            from anymail.exceptions import AnymailAPIError
            
            if isinstance(e, AnymailAPIError):
                status_code = getattr(e, 'status_code', None)
                
                logger.error(
                    f'Brevo API error sending gameweek notification: Status {status_code}',
                    extra={'gameweek_id': gameweek_id, 'retry_count': self.request.retries},
                    exc_info=True
                )
                
                # Determine if we should retry
                if status_code == 429 or (status_code and status_code >= 500):
                    should_retry = True
                    countdown = 2 ** self.request.retries
                    logger.info(
                        f"Retrying gameweek notification in {countdown} seconds "
                        f"(attempt {self.request.retries + 1}/{self.max_retries})"
                    )
                    raise self.retry(exc=e, countdown=countdown)
            else:
                logger.error(
                    f'Error sending gameweek notification: {str(e)}',
                    extra={'gameweek_id': gameweek_id},
                    exc_info=True
                )
        except ImportError:
            logger.error(
                f'Error sending gameweek notification: {str(e)}',
                extra={'gameweek_id': gameweek_id},
                exc_info=True
            )
        
        if not should_retry:
            return {
                'status': 'error',
                'message': str(e)
            }


@shared_task(bind=True, max_retries=3)
def send_password_reset_email(self, user_email, reset_link, username=None):
    """
    Send password reset email to user with retry logic for transient failures.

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
        user_email: Email address of the user
        reset_link: Password reset link
        username: Username of the user (optional)

    Returns:
        dict: Status of email sending
    """
    subject = 'The Arena Hive - Password Reset Request'
    
    try:
        # Render email using template service
        context = {
            'username': username or 'User',
            'reset_link': reset_link,
        }
        html_content, text_content = EmailTemplateService.render_email(
            'password_reset',
            context
        )
        
        return send_email_notification(user_email, subject, text_content, html_content)
        
    except Exception as e:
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
                    f"Brevo API error sending password reset email: "
                    f"Status {status_code} - {error_message}",
                    extra={
                        'user_email': user_email,
                        'username': username,
                        'status_code': status_code,
                        'operation': 'send_password_reset_email',
                        'retry_count': self.request.retries
                    }
                )
                
                # Handle specific error codes
                if status_code == 401:
                    logger.critical(
                        "Brevo authentication failed - check BREVO_API_KEY configuration",
                        extra={'user_email': user_email}
                    )
                    should_retry = False
                elif status_code == 429:
                    logger.warning(
                        f"Brevo rate limit exceeded for password reset to {user_email} - will retry",
                        extra={'user_email': user_email, 'retry_count': self.request.retries}
                    )
                    should_retry = True
                elif status_code and status_code >= 500:
                    logger.error(
                        f"Brevo server error ({status_code}) for password reset - will retry",
                        extra={'user_email': user_email, 'status_code': status_code, 'retry_count': self.request.retries}
                    )
                    should_retry = True
                elif status_code and 400 <= status_code < 500:
                    logger.error(
                        f"Brevo client error ({status_code}) for password reset - will not retry",
                        extra={'user_email': user_email, 'status_code': status_code}
                    )
                    should_retry = False
                
                # Retry if appropriate
                if should_retry:
                    countdown = 2 ** self.request.retries
                    logger.info(
                        f"Retrying password reset email to {user_email} in {countdown} seconds "
                        f"(attempt {self.request.retries + 1}/{self.max_retries})"
                    )
                    raise self.retry(exc=e, countdown=countdown)
            else:
                # Non-Brevo error
                from users.utils import log_email_send_failure
                log_email_send_failure(
                    email=user_email,
                    error=e,
                    additional_context={
                        'username': username,
                        'operation': 'send_password_reset_email'
                    }
                )
        except ImportError:
            # anymail not installed
            from users.utils import log_email_send_failure
            log_email_send_failure(
                email=user_email,
                error=e,
                additional_context={
                    'username': username,
                    'operation': 'send_password_reset_email'
                }
            )
        
        return {
            'status': 'error',
            'message': str(e)
        }


@shared_task(bind=True, max_retries=3)
def send_welcome_email(self, user_email, username):
    """
    Send welcome email to newly registered user with retry logic for transient failures.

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
        user_email: Email address of the new user
        username: Username of the new user

    Returns:
        dict: Status of email sending
    """
    subject = 'Welcome to The Arena Hive!'
    
    try:
        # Render email using template service
        context = {
            'username': username,
        }
        html_content, text_content = EmailTemplateService.render_email(
            'welcome',
            context
        )
        
        return send_email_notification(user_email, subject, text_content, html_content)
        
    except Exception as e:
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
                    f"Brevo API error sending welcome email: "
                    f"Status {status_code} - {error_message}",
                    extra={
                        'user_email': user_email,
                        'username': username,
                        'status_code': status_code,
                        'operation': 'send_welcome_email',
                        'retry_count': self.request.retries
                    }
                )
                
                # Handle specific error codes
                if status_code == 401:
                    logger.critical(
                        "Brevo authentication failed - check BREVO_API_KEY configuration",
                        extra={'user_email': user_email}
                    )
                    should_retry = False
                elif status_code == 429:
                    logger.warning(
                        f"Brevo rate limit exceeded for welcome email to {user_email} - will retry",
                        extra={'user_email': user_email, 'retry_count': self.request.retries}
                    )
                    should_retry = True
                elif status_code and status_code >= 500:
                    logger.error(
                        f"Brevo server error ({status_code}) for welcome email - will retry",
                        extra={'user_email': user_email, 'status_code': status_code, 'retry_count': self.request.retries}
                    )
                    should_retry = True
                elif status_code and 400 <= status_code < 500:
                    logger.error(
                        f"Brevo client error ({status_code}) for welcome email - will not retry",
                        extra={'user_email': user_email, 'status_code': status_code}
                    )
                    should_retry = False
                
                # Retry if appropriate
                if should_retry:
                    countdown = 2 ** self.request.retries
                    logger.info(
                        f"Retrying welcome email to {user_email} in {countdown} seconds "
                        f"(attempt {self.request.retries + 1}/{self.max_retries})"
                    )
                    raise self.retry(exc=e, countdown=countdown)
            else:
                # Non-Brevo error
                from users.utils import log_email_send_failure
                log_email_send_failure(
                    email=user_email,
                    error=e,
                    additional_context={
                        'username': username,
                        'operation': 'send_welcome_email'
                    }
                )
        except ImportError:
            # anymail not installed
            from users.utils import log_email_send_failure
            log_email_send_failure(
                email=user_email,
                error=e,
                additional_context={
                    'username': username,
                    'operation': 'send_welcome_email'
                }
            )
        
        return {
            'status': 'error',
            'message': str(e)
        }


@shared_task(bind=True, max_retries=3)
def send_feedback_response_email(self, user_email, username, feedback_subject, admin_response):
    """
    Send email to user when admin responds to their feedback with retry logic for transient failures.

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
        user_email: Email address of the user
        username: Username of the user
        feedback_subject: Subject of the original feedback
        admin_response: Admin's response to the feedback

    Returns:
        dict: Status of email sending
    """
    subject = f'The Arena Hive - Response to your feedback: {feedback_subject}'
    
    try:
        # Render email using template service
        context = {
            'username': username,
            'feedback_subject': feedback_subject,
            'admin_response': admin_response,
        }
        html_content, text_content = EmailTemplateService.render_email(
            'feedback_response',
            context
        )
        
        return send_email_notification(user_email, subject, text_content, html_content)
        
    except Exception as e:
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
                    f"Brevo API error sending feedback response email: "
                    f"Status {status_code} - {error_message}",
                    extra={
                        'user_email': user_email,
                        'username': username,
                        'feedback_subject': feedback_subject,
                        'status_code': status_code,
                        'operation': 'send_feedback_response_email',
                        'retry_count': self.request.retries
                    }
                )
                
                # Handle specific error codes
                if status_code == 401:
                    logger.critical(
                        "Brevo authentication failed - check BREVO_API_KEY configuration",
                        extra={'user_email': user_email}
                    )
                    should_retry = False
                elif status_code == 429:
                    logger.warning(
                        f"Brevo rate limit exceeded for feedback response to {user_email} - will retry",
                        extra={'user_email': user_email, 'retry_count': self.request.retries}
                    )
                    should_retry = True
                elif status_code and status_code >= 500:
                    logger.error(
                        f"Brevo server error ({status_code}) for feedback response - will retry",
                        extra={'user_email': user_email, 'status_code': status_code, 'retry_count': self.request.retries}
                    )
                    should_retry = True
                elif status_code and 400 <= status_code < 500:
                    logger.error(
                        f"Brevo client error ({status_code}) for feedback response - will not retry",
                        extra={'user_email': user_email, 'status_code': status_code}
                    )
                    should_retry = False
                
                # Retry if appropriate
                if should_retry:
                    countdown = 2 ** self.request.retries
                    logger.info(
                        f"Retrying feedback response email to {user_email} in {countdown} seconds "
                        f"(attempt {self.request.retries + 1}/{self.max_retries})"
                    )
                    raise self.retry(exc=e, countdown=countdown)
            else:
                # Non-Brevo error
                from users.utils import log_email_send_failure
                log_email_send_failure(
                    email=user_email,
                    error=e,
                    additional_context={
                        'username': username,
                        'feedback_subject': feedback_subject,
                        'operation': 'send_feedback_response_email'
                    }
                )
        except ImportError:
            # anymail not installed
            from users.utils import log_email_send_failure
            log_email_send_failure(
                email=user_email,
                error=e,
                additional_context={
                    'username': username,
                    'feedback_subject': feedback_subject,
                    'operation': 'send_feedback_response_email'
                }
            )
        
        return {
            'status': 'error',
            'message': str(e)
        }
