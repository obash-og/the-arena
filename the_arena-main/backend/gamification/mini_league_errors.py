"""
Error handling utilities for mini-league operations.
Provides standardized error responses with clear messages and error codes.

Task 23: Implement error handling and validation
Requirements: All
"""

from rest_framework.response import Response
from rest_framework import status


class MiniLeagueError:
    """Standardized error codes and messages for mini-league operations"""
    
    # Join errors
    MISSING_CODE = {
        'error': 'League code is required',
        'error_code': 'MISSING_CODE',
        'message': 'Please enter a league code to join'
    }
    
    INVALID_CODE_FORMAT = {
        'error': 'Invalid league code format',
        'error_code': 'INVALID_CODE_FORMAT',
        'message': 'League code must be exactly 8 characters'
    }
    
    LEAGUE_NOT_FOUND = {
        'error': 'Invalid league code',
        'error_code': 'LEAGUE_NOT_FOUND',
        'message': 'No league found with this code. Please check the code and try again.'
    }
    
    MAX_LEAGUES_REACHED = {
        'error': 'Maximum leagues reached',
        'error_code': 'MAX_LEAGUES_REACHED',
        'message': 'You have reached the maximum of 10 mini-leagues. Please leave a league before joining a new one.'
    }
    
    ALREADY_MEMBER = {
        'error': 'Already a member',
        'error_code': 'ALREADY_MEMBER',
        'message': 'You are already a member of this league'
    }
    
    JOIN_FAILED = {
        'error': 'Failed to join league',
        'error_code': 'JOIN_FAILED',
        'message': 'An error occurred while joining the league. Please try again.'
    }
    
    # Permission errors
    NOT_CREATOR = {
        'error': 'Permission denied',
        'error_code': 'NOT_CREATOR',
        'message': 'Only the league creator can perform this action'
    }
    
    NOT_MEMBER = {
        'error': 'Not a member',
        'error_code': 'NOT_MEMBER',
        'message': 'You must be a member of this league to perform this action'
    }
    
    # Game management errors
    MISSING_GAME_ID = {
        'error': 'game_id is required',
        'error_code': 'MISSING_GAME_ID',
        'message': 'Please select a game to add'
    }
    
    GAME_NOT_FOUND = {
        'error': 'Game not found',
        'error_code': 'GAME_NOT_FOUND',
        'message': 'The specified game does not exist'
    }
    
    DUPLICATE_GAME = {
        'error': 'Game already in league',
        'error_code': 'DUPLICATE_GAME',
        'message': 'This game is already in the league'
    }
    
    MAX_GAMES_REACHED = {
        'error': 'Maximum games reached',
        'error_code': 'MAX_GAMES_REACHED',
        'message': 'League already has the maximum of 15 games'
    }
    
    MIN_GAMES_REQUIRED = {
        'error': 'Minimum games required',
        'error_code': 'MIN_GAMES_REQUIRED',
        'message': 'League must have at least 3 games'
    }
    
    GAME_NOT_IN_LEAGUE = {
        'error': 'Game not in league',
        'error_code': 'GAME_NOT_IN_LEAGUE',
        'message': 'This game is not in the league'
    }
    
    ADD_GAME_FAILED = {
        'error': 'Failed to add game',
        'error_code': 'ADD_GAME_FAILED',
        'message': 'An error occurred while adding the game. Please try again.'
    }
    
    REMOVE_GAME_FAILED = {
        'error': 'Failed to remove game',
        'error_code': 'REMOVE_GAME_FAILED',
        'message': 'An error occurred while removing the game. Please try again.'
    }
    
    # Member management errors
    USER_NOT_FOUND = {
        'error': 'User not found',
        'error_code': 'USER_NOT_FOUND',
        'message': 'The specified user does not exist'
    }
    
    CANNOT_REMOVE_CREATOR = {
        'error': 'Cannot remove creator',
        'error_code': 'CANNOT_REMOVE_CREATOR',
        'message': 'Creator cannot be removed. Delete the league instead.'
    }
    
    USER_NOT_IN_LEAGUE = {
        'error': 'User not in league',
        'error_code': 'USER_NOT_IN_LEAGUE',
        'message': 'This user is not a member of the league'
    }
    
    REMOVE_MEMBER_FAILED = {
        'error': 'Failed to remove member',
        'error_code': 'REMOVE_MEMBER_FAILED',
        'message': 'An error occurred while removing the member. Please try again.'
    }
    
    # Creation errors
    INVALID_GAME_SELECTION = {
        'error': 'Invalid game selection',
        'error_code': 'INVALID_GAME_SELECTION',
        'message': 'Please select between 3 and 15 games'
    }
    
    CREATE_FAILED = {
        'error': 'Failed to create league',
        'error_code': 'CREATE_FAILED',
        'message': 'An error occurred while creating the league. Please try again.'
    }
    
    # General errors
    LEAGUE_NOT_FOUND_GENERAL = {
        'error': 'League not found',
        'error_code': 'LEAGUE_NOT_FOUND',
        'message': 'The specified league does not exist'
    }
    
    NETWORK_ERROR = {
        'error': 'Network error',
        'error_code': 'NETWORK_ERROR',
        'message': 'Unable to connect to the server. Please check your connection and try again.'
    }


def error_response(error_dict, status_code=status.HTTP_400_BAD_REQUEST, **extra_data):
    """
    Create a standardized error response.
    
    Args:
        error_dict: Dictionary containing error, error_code, and message
        status_code: HTTP status code
        **extra_data: Additional data to include in response
    
    Returns:
        Response object with error data
    """
    response_data = error_dict.copy()
    response_data.update(extra_data)
    return Response(response_data, status=status_code)


def validation_error_response(field_errors):
    """
    Create a validation error response from field errors.
    
    Args:
        field_errors: Dictionary of field names to error messages
    
    Returns:
        Response object with validation errors
    """
    return Response(
        {
            'error': 'Validation failed',
            'error_code': 'VALIDATION_ERROR',
            'message': 'Please check your input and try again',
            'field_errors': field_errors
        },
        status=status.HTTP_400_BAD_REQUEST
    )
