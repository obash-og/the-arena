"""
Utility functions for FanCam availability window calculations.

This module provides functions to determine whether a game is within its
FanCam availability window (24 hours before to 24 hours after kickoff).
"""

from django.conf import settings
from django.utils import timezone
from datetime import timedelta


def get_availability_window(game):
    """
    Calculate the availability window for a game.
    
    The availability window is defined by configurable pre-game and post-game
    durations (default: 24 hours before and 24 hours after kickoff).
    
    Args:
        game: A Game model instance with a kickoff_time field
        
    Returns:
        tuple: (window_start, window_end) as timezone-aware datetime objects
        
    Example:
        >>> game = Game.objects.get(id=1)
        >>> start, end = get_availability_window(game)
        >>> print(f"Window: {start} to {end}")
    """
    # Get configurable window durations from settings (default: 24 hours each)
    pre_window_hours = getattr(settings, 'FANCAM_PRE_GAME_WINDOW_HOURS', 24)
    post_window_hours = getattr(settings, 'FANCAM_POST_GAME_WINDOW_HOURS', 24)
    
    # Calculate window boundaries
    window_start = game.kickoff_time - timedelta(hours=pre_window_hours)
    window_end = game.kickoff_time + timedelta(hours=post_window_hours)
    
    return window_start, window_end


def is_game_available_for_fancam(game):
    """
    Check if a game is currently within its FanCam availability window.
    
    This function determines whether users can upload FanCam content for
    the specified game based on the current time and the game's availability window.
    
    Args:
        game: A Game model instance with a kickoff_time field
        
    Returns:
        bool: True if the game is within its availability window, False otherwise
        
    Example:
        >>> game = Game.objects.get(id=1)
        >>> if is_game_available_for_fancam(game):
        ...     print("FanCam uploads are allowed")
        ... else:
        ...     print("FanCam uploads are not allowed")
    """
    window_start, window_end = get_availability_window(game)
    now = timezone.now()
    
    return window_start <= now <= window_end


def get_availability_status(game):
    """
    Get detailed availability status for a game.
    
    This function provides comprehensive information about a game's FanCam
    availability, including the current status, window boundaries, and
    user-friendly messages.
    
    Args:
        game: A Game model instance with a kickoff_time field
        
    Returns:
        dict: A dictionary containing:
            - available (bool): Whether FanCam is currently available
            - status (str): One of 'upcoming', 'active', or 'closed'
            - window_start (datetime): When the availability window opens
            - window_end (datetime): When the availability window closes
            - message (str): User-friendly message about availability
            
    Example:
        >>> game = Game.objects.get(id=1)
        >>> status = get_availability_status(game)
        >>> print(status['message'])
        'Fan Cam opens November 10 at 02:00 PM'
    """
    window_start, window_end = get_availability_window(game)
    now = timezone.now()
    
    if now < window_start:
        # Game window hasn't opened yet
        return {
            'available': False,
            'status': 'upcoming',
            'window_start': window_start,
            'window_end': window_end,
            'message': f'Fan Cam opens {window_start.strftime("%B %d at %I:%M %p")}'
        }
    elif now > window_end:
        # Game window has closed
        return {
            'available': False,
            'status': 'closed',
            'window_start': window_start,
            'window_end': window_end,
            'message': 'Fan Cam window has closed for this match'
        }
    else:
        # Game is currently within the availability window
        return {
            'available': True,
            'status': 'active',
            'window_start': window_start,
            'window_end': window_end,
            'message': f'Fan Cam closes {window_end.strftime("%B %d at %I:%M %p")}'
        }
