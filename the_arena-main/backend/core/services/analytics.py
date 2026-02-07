"""
PostHog Analytics Service

This module provides a centralized interface for analytics tracking using PostHog.
Follows Single Responsibility Principle - handles only analytics operations.
"""

import logging
from typing import Dict, Any, Optional
from django.conf import settings
import posthog

logger = logging.getLogger(__name__)


class AnalyticsService:
    """
    Service class for PostHog analytics integration.
    
    Provides methods for tracking events, identifying users, and managing
    analytics operations across the Django application.
    """
    
    _initialized = False
    
    @classmethod
    def initialize(cls) -> None:
        """
        Initialize PostHog client with configuration from settings.
        Should be called once during application startup.
        """
        if cls._initialized:
            return
            
        api_key = getattr(settings, 'POSTHOG_API_KEY', None)
        host = getattr(settings, 'POSTHOG_HOST', 'https://us.i.posthog.com')
        
        if api_key:
            posthog.api_key = api_key
            posthog.host = host
            cls._initialized = True
            logger.info("PostHog analytics initialized successfully")
        else:
            logger.warning("PostHog API key not configured - analytics disabled")
    
    @classmethod
    def is_enabled(cls) -> bool:
        """Check if PostHog analytics is enabled."""
        return cls._initialized and hasattr(settings, 'POSTHOG_API_KEY')
    
    @classmethod
    def identify(cls, user_id: str, properties: Optional[Dict[str, Any]] = None) -> None:
        """
        Identify a user with PostHog.
        
        Args:
            user_id: Unique identifier for the user
            properties: Optional dictionary of user properties
        """
        if not cls.is_enabled():
            return
            
        try:
            posthog.identify(
                distinct_id=str(user_id),
                properties=properties or {}
            )
            logger.debug(f"User identified: {user_id}")
        except Exception as e:
            logger.error(f"Failed to identify user {user_id}: {str(e)}")
    
    @classmethod
    def capture(
        cls,
        user_id: str,
        event: str,
        properties: Optional[Dict[str, Any]] = None
    ) -> None:
        """
        Capture an analytics event.
        
        Args:
            user_id: Unique identifier for the user
            event: Name of the event to track
            properties: Optional dictionary of event properties
        """
        if not cls.is_enabled():
            return
            
        try:
            posthog.capture(
                distinct_id=str(user_id),
                event=event,
                properties=properties or {}
            )
            logger.debug(f"Event captured: {event} for user {user_id}")
        except Exception as e:
            logger.error(f"Failed to capture event {event}: {str(e)}")
    
    @classmethod
    def alias(cls, previous_id: str, new_id: str) -> None:
        """
        Create an alias between two user identifiers.
        
        Args:
            previous_id: Previous user identifier
            new_id: New user identifier
        """
        if not cls.is_enabled():
            return
            
        try:
            posthog.alias(
                previous_id=str(previous_id),
                distinct_id=str(new_id)
            )
            logger.debug(f"Alias created: {previous_id} -> {new_id}")
        except Exception as e:
            logger.error(f"Failed to create alias: {str(e)}")
    
    @classmethod
    def group_identify(
        cls,
        group_type: str,
        group_key: str,
        properties: Optional[Dict[str, Any]] = None
    ) -> None:
        """
        Identify a group (e.g., community, mini-league).
        
        Args:
            group_type: Type of group (e.g., 'community', 'mini_league')
            group_key: Unique identifier for the group
            properties: Optional dictionary of group properties
        """
        if not cls.is_enabled():
            return
            
        try:
            posthog.group_identify(
                group_type=group_type,
                group_key=str(group_key),
                properties=properties or {}
            )
            logger.debug(f"Group identified: {group_type}:{group_key}")
        except Exception as e:
            logger.error(f"Failed to identify group: {str(e)}")
    
    @classmethod
    def set_person_properties(
        cls,
        user_id: str,
        properties: Dict[str, Any]
    ) -> None:
        """
        Set or update properties for a user.
        
        Args:
            user_id: Unique identifier for the user
            properties: Dictionary of properties to set
        """
        if not cls.is_enabled():
            return
            
        try:
            posthog.set(
                distinct_id=str(user_id),
                properties=properties
            )
            logger.debug(f"Person properties set for user {user_id}")
        except Exception as e:
            logger.error(f"Failed to set person properties: {str(e)}")
    
    @classmethod
    def shutdown(cls) -> None:
        """
        Shutdown PostHog client and flush any pending events.
        Should be called during application shutdown.
        """
        if not cls.is_enabled():
            return
            
        try:
            posthog.shutdown()
            logger.info("PostHog analytics shutdown successfully")
        except Exception as e:
            logger.error(f"Failed to shutdown PostHog: {str(e)}")
