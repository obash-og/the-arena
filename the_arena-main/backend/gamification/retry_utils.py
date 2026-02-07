"""
Retry utilities for handling transient failures.
Implements exponential backoff for network and database errors.

Task 8.2: Add retry logic for network errors
Requirements: 8.1
"""

import time
import logging
from functools import wraps
from django.db import OperationalError, InterfaceError
from requests.exceptions import RequestException, Timeout, ConnectionError

logger = logging.getLogger(__name__)


class RetryConfig:
    """Configuration for retry behavior"""
    
    # Default retry settings
    DEFAULT_MAX_RETRIES = 3
    DEFAULT_INITIAL_DELAY = 1.0  # seconds
    DEFAULT_MAX_DELAY = 30.0  # seconds
    DEFAULT_BACKOFF_FACTOR = 2.0
    
    # Retryable exceptions
    RETRYABLE_EXCEPTIONS = (
        RequestException,
        Timeout,
        ConnectionError,
        OperationalError,
        InterfaceError,
    )


def exponential_backoff(attempt, initial_delay=1.0, backoff_factor=2.0, max_delay=30.0):
    """
    Calculate delay for exponential backoff.
    
    Args:
        attempt: Current attempt number (0-indexed)
        initial_delay: Initial delay in seconds
        backoff_factor: Multiplier for each retry
        max_delay: Maximum delay in seconds
    
    Returns:
        Delay in seconds
    
    Example:
        attempt 0: 1.0s
        attempt 1: 2.0s
        attempt 2: 4.0s
        attempt 3: 8.0s
    """
    delay = initial_delay * (backoff_factor ** attempt)
    return min(delay, max_delay)


def retry_on_failure(
    max_retries=RetryConfig.DEFAULT_MAX_RETRIES,
    initial_delay=RetryConfig.DEFAULT_INITIAL_DELAY,
    backoff_factor=RetryConfig.DEFAULT_BACKOFF_FACTOR,
    max_delay=RetryConfig.DEFAULT_MAX_DELAY,
    retryable_exceptions=RetryConfig.RETRYABLE_EXCEPTIONS,
    log_retries=True
):
    """
    Decorator to retry a function on transient failures with exponential backoff.
    
    Args:
        max_retries: Maximum number of retry attempts
        initial_delay: Initial delay between retries in seconds
        backoff_factor: Multiplier for exponential backoff
        max_delay: Maximum delay between retries
        retryable_exceptions: Tuple of exceptions to retry on
        log_retries: Whether to log retry attempts
    
    Returns:
        Decorated function
    
    Example:
        @retry_on_failure(max_retries=3)
        def fetch_external_data():
            response = requests.get('https://api.example.com/data')
            return response.json()
    """
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            last_exception = None
            
            for attempt in range(max_retries + 1):
                try:
                    return func(*args, **kwargs)
                    
                except retryable_exceptions as e:
                    last_exception = e
                    
                    # Don't retry on last attempt
                    if attempt >= max_retries:
                        if log_retries:
                            logger.error(
                                f"Function {func.__name__} failed after {max_retries} retries. "
                                f"Error: {str(e)}"
                            )
                        raise
                    
                    # Calculate delay and wait
                    delay = exponential_backoff(
                        attempt,
                        initial_delay=initial_delay,
                        backoff_factor=backoff_factor,
                        max_delay=max_delay
                    )
                    
                    if log_retries:
                        logger.warning(
                            f"Function {func.__name__} failed on attempt {attempt + 1}/{max_retries + 1}. "
                            f"Retrying in {delay:.2f}s. Error: {str(e)}"
                        )
                    
                    time.sleep(delay)
                
                except Exception as e:
                    # Non-retryable exception, raise immediately
                    logger.error(
                        f"Function {func.__name__} failed with non-retryable error: {str(e)}"
                    )
                    raise
            
            # Should never reach here, but just in case
            if last_exception:
                raise last_exception
        
        return wrapper
    return decorator


def retry_database_operation(func):
    """
    Decorator specifically for database operations.
    Retries on database connection errors with shorter delays.
    
    Example:
        @retry_database_operation
        def save_prediction(prediction):
            prediction.save()
    """
    return retry_on_failure(
        max_retries=2,
        initial_delay=0.5,
        backoff_factor=2.0,
        max_delay=5.0,
        retryable_exceptions=(OperationalError, InterfaceError),
        log_retries=True
    )(func)


def retry_external_api_call(func):
    """
    Decorator specifically for external API calls.
    Retries on network errors with longer delays.
    
    Example:
        @retry_external_api_call
        def fetch_match_results():
            response = requests.get('https://api.football.com/results')
            return response.json()
    """
    return retry_on_failure(
        max_retries=3,
        initial_delay=2.0,
        backoff_factor=2.0,
        max_delay=30.0,
        retryable_exceptions=(RequestException, Timeout, ConnectionError),
        log_retries=True
    )(func)


class RetryableOperation:
    """
    Context manager for retryable operations.
    Useful when you need more control over retry logic.
    
    Example:
        retry_op = RetryableOperation(max_retries=3)
        for attempt in retry_op:
            try:
                result = perform_operation()
                break
            except Exception as e:
                retry_op.handle_exception(e)
        else:
            # All retries exhausted
            handle_failure()
    """
    
    def __init__(
        self,
        max_retries=RetryConfig.DEFAULT_MAX_RETRIES,
        initial_delay=RetryConfig.DEFAULT_INITIAL_DELAY,
        backoff_factor=RetryConfig.DEFAULT_BACKOFF_FACTOR,
        max_delay=RetryConfig.DEFAULT_MAX_DELAY,
        retryable_exceptions=RetryConfig.RETRYABLE_EXCEPTIONS
    ):
        self.max_retries = max_retries
        self.initial_delay = initial_delay
        self.backoff_factor = backoff_factor
        self.max_delay = max_delay
        self.retryable_exceptions = retryable_exceptions
        self.current_attempt = 0
        self.last_exception = None
    
    def __iter__(self):
        return self
    
    def __next__(self):
        if self.current_attempt > self.max_retries:
            raise StopIteration
        
        attempt = self.current_attempt
        self.current_attempt += 1
        return attempt
    
    def handle_exception(self, exception):
        """
        Handle an exception during retry attempt.
        
        Args:
            exception: The exception that occurred
        
        Raises:
            The exception if it's not retryable or max retries exceeded
        """
        self.last_exception = exception
        
        # Check if exception is retryable
        if not isinstance(exception, self.retryable_exceptions):
            logger.error(f"Non-retryable exception: {str(exception)}")
            raise exception
        
        # Check if we've exhausted retries
        if self.current_attempt > self.max_retries:
            logger.error(
                f"Max retries ({self.max_retries}) exceeded. Last error: {str(exception)}"
            )
            raise exception
        
        # Calculate and apply backoff delay
        delay = exponential_backoff(
            self.current_attempt - 1,
            initial_delay=self.initial_delay,
            backoff_factor=self.backoff_factor,
            max_delay=self.max_delay
        )
        
        logger.warning(
            f"Retry attempt {self.current_attempt}/{self.max_retries + 1}. "
            f"Waiting {delay:.2f}s. Error: {str(exception)}"
        )
        
        time.sleep(delay)


def should_retry_exception(exception):
    """
    Check if an exception should trigger a retry.
    
    Args:
        exception: The exception to check
    
    Returns:
        Boolean indicating if retry should be attempted
    """
    return isinstance(exception, RetryConfig.RETRYABLE_EXCEPTIONS)


def log_retry_attempt(operation_name, attempt, max_attempts, error):
    """
    Log a retry attempt with standardized format.
    
    Args:
        operation_name: Name of the operation being retried
        attempt: Current attempt number
        max_attempts: Maximum number of attempts
        error: The error that triggered the retry
    """
    logger.warning(
        f"Retry attempt for {operation_name}: "
        f"attempt {attempt}/{max_attempts}, "
        f"error: {str(error)}"
    )
