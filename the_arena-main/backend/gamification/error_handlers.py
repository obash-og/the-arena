"""
Standardized error handling utilities for gamification module.
Provides consistent error responses with codes, messages, and suggestions.

Task 8.1: Add standardized error responses
Requirements: 8.1, 8.2, 8.3, 8.4, 8.5
"""

from rest_framework.response import Response
from rest_framework import status
import logging

logger = logging.getLogger(__name__)


class ErrorCode:
    """Standardized error codes for gamification operations"""
    
    # Prediction errors
    PREDICTION_MISSING_GAME_WEEK = 'PREDICTION_MISSING_GAME_WEEK'
    PREDICTION_DEADLINE_PASSED = 'PREDICTION_DEADLINE_PASSED'
    PREDICTION_GAME_NOT_FOUND = 'PREDICTION_GAME_NOT_FOUND'
    PREDICTION_GAME_COMPLETED = 'PREDICTION_GAME_COMPLETED'
    PREDICTION_INVALID_VALUE = 'PREDICTION_INVALID_VALUE'
    PREDICTION_ALREADY_EXISTS = 'PREDICTION_ALREADY_EXISTS'
    PREDICTION_NOT_FOUND = 'PREDICTION_NOT_FOUND'
    PREDICTION_SUBMISSION_FAILED = 'PREDICTION_SUBMISSION_FAILED'
    PREDICTION_UPDATE_FAILED = 'PREDICTION_UPDATE_FAILED'
    
    # Game week errors
    GAMEWEEK_NOT_FOUND = 'GAMEWEEK_NOT_FOUND'
    GAMEWEEK_NOT_PUBLISHED = 'GAMEWEEK_NOT_PUBLISHED'
    GAMEWEEK_ALREADY_PUBLISHED = 'GAMEWEEK_ALREADY_PUBLISHED'
    GAMEWEEK_INVALID_GAMES_COUNT = 'GAMEWEEK_INVALID_GAMES_COUNT'
    GAMEWEEK_INVALID_LEAGUE_DISTRIBUTION = 'GAMEWEEK_INVALID_LEAGUE_DISTRIBUTION'
    GAMEWEEK_PUBLICATION_TOO_LATE = 'GAMEWEEK_PUBLICATION_TOO_LATE'
    GAMEWEEK_HAS_PREDICTIONS = 'GAMEWEEK_HAS_PREDICTIONS'
    GAMEWEEK_ALREADY_COMPLETED = 'GAMEWEEK_ALREADY_COMPLETED'
    GAMEWEEK_NOT_COMPLETED = 'GAMEWEEK_NOT_COMPLETED'
    
    # Game errors
    GAME_NOT_FOUND = 'GAME_NOT_FOUND'
    GAME_INVALID_SCORE = 'GAME_INVALID_SCORE'
    GAME_ALREADY_COMPLETED = 'GAME_ALREADY_COMPLETED'
    
    # Mini-league errors (from mini_league_errors.py)
    LEAGUE_NOT_FOUND = 'LEAGUE_NOT_FOUND'
    LEAGUE_INVALID_CODE = 'LEAGUE_INVALID_CODE'
    LEAGUE_ALREADY_MEMBER = 'LEAGUE_ALREADY_MEMBER'
    LEAGUE_MAX_MEMBERS = 'LEAGUE_MAX_MEMBERS'
    LEAGUE_NOT_MEMBER = 'LEAGUE_NOT_MEMBER'
    LEAGUE_NOT_CREATOR = 'LEAGUE_NOT_CREATOR'
    LEAGUE_CREATE_FAILED = 'LEAGUE_CREATE_FAILED'
    LEAGUE_JOIN_FAILED = 'LEAGUE_JOIN_FAILED'
    
    # General errors
    VALIDATION_ERROR = 'VALIDATION_ERROR'
    PERMISSION_DENIED = 'PERMISSION_DENIED'
    NOT_AUTHENTICATED = 'NOT_AUTHENTICATED'
    NETWORK_ERROR = 'NETWORK_ERROR'
    SERVER_ERROR = 'SERVER_ERROR'
    API_UNAVAILABLE = 'API_UNAVAILABLE'
    RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED'


class ErrorMessage:
    """Standardized error messages with helpful suggestions"""
    
    PREDICTION_ERRORS = {
        ErrorCode.PREDICTION_MISSING_GAME_WEEK: {
            'message': 'Game week ID is required to submit predictions',
            'suggestion': 'Please select a game week and try again'
        },
        ErrorCode.PREDICTION_DEADLINE_PASSED: {
            'message': 'The prediction deadline has passed',
            'suggestion': 'Predictions must be submitted before the deadline. Check the game week schedule for upcoming matches.'
        },
        ErrorCode.PREDICTION_GAME_NOT_FOUND: {
            'message': 'The specified game was not found',
            'suggestion': 'Please refresh the page and try again'
        },
        ErrorCode.PREDICTION_GAME_COMPLETED: {
            'message': 'Cannot predict on completed games',
            'suggestion': 'You can only make predictions for upcoming matches'
        },
        ErrorCode.PREDICTION_INVALID_VALUE: {
            'message': 'Invalid prediction value',
            'suggestion': 'Prediction must be "1" (home win), "X" (draw), or "2" (away win)'
        },
        ErrorCode.PREDICTION_ALREADY_EXISTS: {
            'message': 'Predictions already submitted for this game week',
            'suggestion': 'Use the edit function to modify your existing predictions'
        },
        ErrorCode.PREDICTION_NOT_FOUND: {
            'message': 'Prediction not found',
            'suggestion': 'The prediction may have been deleted or does not exist'
        },
        ErrorCode.PREDICTION_SUBMISSION_FAILED: {
            'message': 'Failed to submit predictions',
            'suggestion': 'Please check your connection and try again. If the problem persists, contact support.'
        },
        ErrorCode.PREDICTION_UPDATE_FAILED: {
            'message': 'Failed to update prediction',
            'suggestion': 'Please try again. If the problem persists, contact support.'
        },
    }
    
    GAMEWEEK_ERRORS = {
        ErrorCode.GAMEWEEK_NOT_FOUND: {
            'message': 'Game week not found',
            'suggestion': 'The game week may have been deleted or does not exist'
        },
        ErrorCode.GAMEWEEK_NOT_PUBLISHED: {
            'message': 'Game week is not published yet',
            'suggestion': 'Wait for the game week to be published before making predictions'
        },
        ErrorCode.GAMEWEEK_ALREADY_PUBLISHED: {
            'message': 'Game week is already published',
            'suggestion': 'Cannot modify a published game week'
        },
        ErrorCode.GAMEWEEK_INVALID_GAMES_COUNT: {
            'message': 'Game week must have exactly 15 games',
            'suggestion': 'Add or remove games to reach the required count'
        },
        ErrorCode.GAMEWEEK_INVALID_LEAGUE_DISTRIBUTION: {
            'message': 'Game week must have 3 games from each of the 5 leagues',
            'suggestion': 'Adjust game selection to meet league distribution requirements'
        },
        ErrorCode.GAMEWEEK_PUBLICATION_TOO_LATE: {
            'message': 'Game week must be published at least 48 hours before first match',
            'suggestion': 'Publish earlier or adjust match schedules'
        },
        ErrorCode.GAMEWEEK_HAS_PREDICTIONS: {
            'message': 'Cannot unpublish game week with existing predictions',
            'suggestion': 'Delete all predictions first or contact an administrator'
        },
        ErrorCode.GAMEWEEK_ALREADY_COMPLETED: {
            'message': 'Game week is already marked as completed',
            'suggestion': 'No further action needed'
        },
        ErrorCode.GAMEWEEK_NOT_COMPLETED: {
            'message': 'Not all games in the game week are completed',
            'suggestion': 'Wait for all games to finish or use force complete option'
        },
    }
    
    GAME_ERRORS = {
        ErrorCode.GAME_NOT_FOUND: {
            'message': 'Game not found',
            'suggestion': 'The game may have been deleted or does not exist'
        },
        ErrorCode.GAME_INVALID_SCORE: {
            'message': 'Invalid game score',
            'suggestion': 'Scores must be non-negative integers'
        },
        ErrorCode.GAME_ALREADY_COMPLETED: {
            'message': 'Game is already marked as completed',
            'suggestion': 'Use the update endpoint to modify the result'
        },
    }
    
    GENERAL_ERRORS = {
        ErrorCode.VALIDATION_ERROR: {
            'message': 'Validation failed',
            'suggestion': 'Please check your input and try again'
        },
        ErrorCode.PERMISSION_DENIED: {
            'message': 'You do not have permission to perform this action',
            'suggestion': 'Contact an administrator if you believe this is an error'
        },
        ErrorCode.NOT_AUTHENTICATED: {
            'message': 'Authentication required',
            'suggestion': 'Please log in and try again'
        },
        ErrorCode.NETWORK_ERROR: {
            'message': 'Network connection error',
            'suggestion': 'Check your internet connection and try again'
        },
        ErrorCode.SERVER_ERROR: {
            'message': 'An unexpected server error occurred',
            'suggestion': 'Please try again later. If the problem persists, contact support.'
        },
        ErrorCode.API_UNAVAILABLE: {
            'message': 'Service temporarily unavailable',
            'suggestion': 'The system is undergoing maintenance. Please try again later.'
        },
        ErrorCode.RATE_LIMIT_EXCEEDED: {
            'message': 'Too many requests',
            'suggestion': 'Please wait a moment before trying again'
        },
    }


def create_error_response(
    error_code,
    status_code=status.HTTP_400_BAD_REQUEST,
    custom_message=None,
    custom_suggestion=None,
    **extra_data
):
    """
    Create a standardized error response.
    
    Args:
        error_code: Error code from ErrorCode class
        status_code: HTTP status code (default: 400)
        custom_message: Override default message
        custom_suggestion: Override default suggestion
        **extra_data: Additional data to include in response
    
    Returns:
        Response object with standardized error format
    
    Example:
        return create_error_response(
            ErrorCode.PREDICTION_DEADLINE_PASSED,
            status_code=status.HTTP_403_FORBIDDEN,
            deadline='2024-01-15T18:00:00Z'
        )
    """
    # Find error details from all error message dictionaries
    error_details = None
    for error_dict in [
        ErrorMessage.PREDICTION_ERRORS,
        ErrorMessage.GAMEWEEK_ERRORS,
        ErrorMessage.GAME_ERRORS,
        ErrorMessage.GENERAL_ERRORS
    ]:
        if error_code in error_dict:
            error_details = error_dict[error_code]
            break
    
    # Use defaults if error code not found
    if not error_details:
        error_details = {
            'message': 'An error occurred',
            'suggestion': 'Please try again'
        }
        logger.warning(f"Unknown error code used: {error_code}")
    
    response_data = {
        'error': True,
        'error_code': error_code,
        'message': custom_message or error_details['message'],
        'suggestion': custom_suggestion or error_details['suggestion'],
    }
    
    # Add any extra data
    response_data.update(extra_data)
    
    return Response(response_data, status=status_code)


def create_validation_error_response(field_errors, custom_message=None):
    """
    Create a validation error response with field-specific errors.
    
    Args:
        field_errors: Dictionary of field names to error messages
        custom_message: Override default message
    
    Returns:
        Response object with validation errors
    
    Example:
        return create_validation_error_response({
            'predicted_result': 'This field is required',
            'game': 'Invalid game ID'
        })
    """
    return Response(
        {
            'error': True,
            'error_code': ErrorCode.VALIDATION_ERROR,
            'message': custom_message or 'Validation failed',
            'suggestion': 'Please check your input and try again',
            'field_errors': field_errors
        },
        status=status.HTTP_400_BAD_REQUEST
    )


def create_success_response(message, data=None, status_code=status.HTTP_200_OK):
    """
    Create a standardized success response.
    
    Args:
        message: Success message
        data: Response data (optional)
        status_code: HTTP status code (default: 200)
    
    Returns:
        Response object with standardized success format
    
    Example:
        return create_success_response(
            'Prediction submitted successfully',
            data={'prediction': serializer.data}
        )
    """
    response_data = {
        'success': True,
        'message': message
    }
    
    if data is not None:
        response_data['data'] = data
    
    return Response(response_data, status=status_code)


def log_error(error_code, user=None, context=None, exception=None):
    """
    Log error with standardized format.
    
    Args:
        error_code: Error code from ErrorCode class
        user: User object (optional)
        context: Additional context dictionary (optional)
        exception: Exception object (optional)
    """
    log_data = {
        'error_code': error_code,
        'user_id': user.id if user else None,
        'username': user.username if user else None,
    }
    
    if context:
        log_data.update(context)
    
    if exception:
        log_data['exception'] = str(exception)
        log_data['exception_type'] = type(exception).__name__
    
    logger.error(f"Error occurred: {log_data}")
