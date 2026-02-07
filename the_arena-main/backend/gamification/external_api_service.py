"""
External API Service for fetching match results from football data providers.
Implements retry logic, rate limiting, and provider-specific adapters.
"""
import logging
import time
import requests
from abc import ABC, abstractmethod
from typing import Dict, Optional, Tuple
from django.core.cache import cache
from django.utils import timezone
from .models import Game, APIConfiguration, MatchResultFetch

logger = logging.getLogger(__name__)


class ExternalAPIService:
    """
    Base service class for fetching match results from external football data APIs.
    Handles HTTP requests, retry logic with exponential backoff, and error handling.
    """
    
    def __init__(self, provider_name: str = None):
        """
        Initialize the External API Service.
        
        Args:
            provider_name: Name of the API provider (e.g., 'api_football', 'football_data')
                          If None, uses the first active provider from configuration
        """
        self.provider_name = provider_name
        self.config = self._load_configuration()
        self.adapter = self._get_adapter()
        self.rate_limiter = APIRateLimiter()
    
    def _load_configuration(self) -> Optional[APIConfiguration]:
        """
        Load API configuration from database.
        
        Returns:
            APIConfiguration instance or None if not found
        """
        try:
            if self.provider_name:
                config = APIConfiguration.objects.get(
                    provider=self.provider_name,
                    is_active=True
                )
            else:
                # Get the first active provider
                config = APIConfiguration.objects.filter(is_active=True).first()
                if config:
                    self.provider_name = config.provider
            
            return config
        except APIConfiguration.DoesNotExist:
            logger.error(f"No active API configuration found for provider: {self.provider_name}")
            return None
    
    def _get_adapter(self) -> Optional['BaseAPIAdapter']:
        """
        Get the appropriate API adapter based on provider.
        
        Returns:
            API adapter instance or None if provider not supported
        """
        if not self.config:
            return None
        
        adapter_map = {
            'api_football': APIFootballAdapter,
            'football_data': FootballDataAdapter,
        }
        
        adapter_class = adapter_map.get(self.provider_name)
        if adapter_class:
            return adapter_class(self.config)
        
        logger.error(f"No adapter found for provider: {self.provider_name}")
        return None
    
    def fetch_match_result(self, game_id: int, max_retries: int = 3) -> Tuple[bool, Optional[Dict], Optional[str]]:
        """
        Fetch match result for a specific game with retry logic.
        
        Args:
            game_id: ID of the Game to fetch results for
            max_retries: Maximum number of retry attempts (default: 3)
        
        Returns:
            Tuple of (success: bool, result_data: dict or None, error_message: str or None)
        """
        try:
            game = Game.objects.select_related('result_fetch').get(id=game_id)
        except Game.DoesNotExist:
            error_msg = f"Game with id {game_id} does not exist"
            logger.error(error_msg)
            return False, None, error_msg
        
        # Check if we have a valid configuration and adapter
        if not self.config or not self.adapter:
            error_msg = "No active API configuration available"
            logger.error(error_msg)
            return False, None, error_msg
        
        # Get or create MatchResultFetch record
        result_fetch, created = MatchResultFetch.objects.get_or_create(
            game=game,
            defaults={'status': 'pending'}
        )
        
        # Check if already completed
        if game.is_completed or result_fetch.status in ['success', 'manual']:
            logger.info(f"Game {game_id} already has results")
            return True, None, None
        
        # Check if we can retry
        if not result_fetch.can_retry(max_attempts=max_retries):
            error_msg = f"Maximum retry attempts ({max_retries}) reached for game {game_id}"
            logger.warning(error_msg)
            return False, None, error_msg
        
        # Attempt to fetch with exponential backoff
        attempt = 0
        last_error = None
        
        while attempt < max_retries:
            attempt += 1
            
            # Mark as fetching
            result_fetch.mark_fetching()
            
            # Check rate limit
            if not self.rate_limiter.can_make_request(self.provider_name):
                wait_time = self.rate_limiter.get_wait_time(self.provider_name)
                logger.warning(f"Rate limit reached for {self.provider_name}, waiting {wait_time}s")
                time.sleep(wait_time)
            
            try:
                # Make the API request
                result_data = self._make_request(game)
                
                if result_data:
                    # Record the request for rate limiting
                    self.rate_limiter.record_request(self.provider_name)
                    
                    logger.info(f"Successfully fetched result for game {game_id} on attempt {attempt}")
                    return True, result_data, None
                else:
                    last_error = "No data returned from API"
                    logger.warning(f"No data returned for game {game_id} on attempt {attempt}")
            
            except requests.exceptions.Timeout as e:
                last_error = f"Request timeout: {str(e)}"
                logger.warning(f"Timeout fetching game {game_id} on attempt {attempt}: {e}")
            
            except requests.exceptions.ConnectionError as e:
                last_error = f"Connection error: {str(e)}"
                logger.warning(f"Connection error fetching game {game_id} on attempt {attempt}: {e}")
            
            except requests.exceptions.HTTPError as e:
                last_error = f"HTTP error: {str(e)}"
                logger.warning(f"HTTP error fetching game {game_id} on attempt {attempt}: {e}")
                
                # Don't retry on 4xx errors (client errors)
                if e.response and 400 <= e.response.status_code < 500:
                    logger.error(f"Client error (4xx) for game {game_id}, not retrying")
                    break
            
            except Exception as e:
                last_error = f"Unexpected error: {str(e)}"
                logger.error(f"Unexpected error fetching game {game_id} on attempt {attempt}: {e}")
            
            # Exponential backoff: 1s, 2s, 4s
            if attempt < max_retries:
                backoff_time = 2 ** (attempt - 1)
                logger.info(f"Waiting {backoff_time}s before retry {attempt + 1}")
                time.sleep(backoff_time)
        
        # All retries failed
        error_msg = f"Failed to fetch result after {max_retries} attempts. Last error: {last_error}"
        logger.error(f"Failed to fetch game {game_id}: {error_msg}")
        return False, None, error_msg
    
    def _make_request(self, game: Game) -> Optional[Dict]:
        """
        Make HTTP request to fetch match result.
        
        Args:
            game: Game instance to fetch results for
        
        Returns:
            Parsed result data or None if request failed
        """
        if not self.adapter:
            logger.error("No adapter available for making request")
            return None
        
        try:
            # Use adapter to build request and parse response
            url = self.adapter.build_request_url(game)
            headers = self.adapter.get_headers()
            
            logger.info(f"Fetching match result from {url}")
            
            # Make request with timeout
            response = requests.get(
                url,
                headers=headers,
                timeout=10  # 10 second timeout
            )
            
            # Raise exception for bad status codes
            response.raise_for_status()
            
            # Parse response using adapter
            result_data = self.adapter.parse_response(response.json(), game)
            
            return result_data
        
        except Exception as e:
            logger.error(f"Error making request for game {game.id}: {e}")
            raise
    
    def update_game_result(self, game_id: int, result_data: Dict) -> Tuple[bool, Optional[str]]:
        """
        Update game with fetched result data.
        Parses API response, updates Game model fields, marks game as completed,
        and updates MatchResultFetch status.
        
        Args:
            game_id: ID of the Game to update
            result_data: Dictionary containing home_score, away_score, and optionally external_api_id
        
        Returns:
            Tuple of (success: bool, error_message: str or None)
        """
        from django.db import transaction
        
        try:
            game = Game.objects.select_related('result_fetch').get(id=game_id)
        except Game.DoesNotExist:
            error_msg = f"Game with id {game_id} does not exist"
            logger.error(error_msg)
            return False, error_msg
        
        # Validate result data
        if not result_data:
            error_msg = "No result data provided"
            logger.error(error_msg)
            return False, error_msg
        
        home_score = result_data.get('home_score')
        away_score = result_data.get('away_score')
        
        if home_score is None or away_score is None:
            error_msg = "Result data missing home_score or away_score"
            logger.error(error_msg)
            return False, error_msg
        
        try:
            # Update game in a transaction
            with transaction.atomic():
                # Update game scores
                game.home_score = home_score
                game.away_score = away_score
                
                # Calculate and set result
                game.calculate_result()
                
                # Update external API ID if provided
                if 'external_api_id' in result_data:
                    game.external_api_id = str(result_data['external_api_id'])
                
                game.save()
                
                # Update MatchResultFetch status
                result_fetch, created = MatchResultFetch.objects.get_or_create(
                    game=game,
                    defaults={'status': 'pending'}
                )
                result_fetch.mark_success()
                
                logger.info(
                    f"Successfully updated game {game_id}: "
                    f"{game.home_team} {home_score}-{away_score} {game.away_team} "
                    f"(Result: {game.result})"
                )
            
            return True, None
        
        except Exception as e:
            error_msg = f"Error updating game {game_id}: {str(e)}"
            logger.error(error_msg)
            return False, error_msg
    
    def handle_fetch_error(self, game_id: int, error_message: str, send_admin_alert: bool = True) -> None:
        """
        Handle fetch errors by logging, updating MatchResultFetch, and optionally sending admin alerts.
        
        Args:
            game_id: ID of the Game that failed to fetch
            error_message: Error message describing the failure
            send_admin_alert: Whether to send alert to administrators (default: True)
        """
        try:
            game = Game.objects.select_related('result_fetch').get(id=game_id)
        except Game.DoesNotExist:
            logger.error(f"Cannot handle error for non-existent game {game_id}")
            return
        
        # Get or create MatchResultFetch record
        result_fetch, created = MatchResultFetch.objects.get_or_create(
            game=game,
            defaults={'status': 'pending'}
        )
        
        # Update fetch status with error
        result_fetch.mark_failed(error_message)
        
        # Log the error with full context
        logger.error(
            f"Match result fetch failed for game {game_id}: "
            f"{game.home_team} vs {game.away_team} "
            f"(Kickoff: {game.kickoff_time}) - "
            f"Attempt {result_fetch.attempts}/{3} - "
            f"Error: {error_message}"
        )
        
        # Send admin alert if this is a repeated failure
        if send_admin_alert and result_fetch.attempts >= 3:
            self._send_admin_alert(game, result_fetch, error_message)
    
    def _send_admin_alert(self, game: Game, result_fetch: MatchResultFetch, error_message: str) -> None:
        """
        Send alert notification to administrators about repeated fetch failures.
        
        Args:
            game: Game instance that failed
            result_fetch: MatchResultFetch instance with error details
            error_message: Error message
        """
        try:
            from notifications.utils import create_notification
            from users.models import User
            
            # Get all staff users
            admin_users = User.objects.filter(is_staff=True, is_active=True)
            
            alert_title = f"⚠️ Match Result Fetch Failed"
            alert_message = (
                f"Failed to fetch result for {game.home_team} vs {game.away_team} "
                f"after {result_fetch.attempts} attempts. "
                f"Game Week: {game.game_week.week_number}, "
                f"Kickoff: {game.kickoff_time.strftime('%Y-%m-%d %H:%M')}. "
                f"Error: {error_message[:200]}"
            )
            
            # Send notification to each admin
            for admin in admin_users:
                try:
                    create_notification(
                        user=admin,
                        notification_type='system',
                        title=alert_title,
                        message=alert_message,
                        link=f'/admin/gamification/game/{game.id}/'
                    )
                except Exception as e:
                    logger.error(f"Failed to send admin alert to user {admin.id}: {e}")
            
            logger.info(f"Sent admin alerts for failed fetch of game {game.id} to {admin_users.count()} admins")
        
        except Exception as e:
            logger.error(f"Error sending admin alerts for game {game.id}: {e}")


class APIRateLimiter:
    """
    Rate limiter for external API calls using Redis.
    Tracks requests per minute per provider.
    """
    
    def __init__(self):
        """Initialize the rate limiter."""
        self.cache_prefix = 'api_rate_limit'
    
    def can_make_request(self, provider: str) -> bool:
        """
        Check if a request can be made without exceeding rate limit.
        
        Args:
            provider: API provider name
        
        Returns:
            True if request can be made, False if rate limit reached
        """
        try:
            config = APIConfiguration.objects.get(provider=provider, is_active=True)
        except APIConfiguration.DoesNotExist:
            logger.warning(f"No configuration found for provider {provider}")
            return False
        
        cache_key = f"{self.cache_prefix}:{provider}"
        current_count = cache.get(cache_key, 0)
        
        return current_count < config.rate_limit_per_minute
    
    def record_request(self, provider: str) -> None:
        """
        Record an API request for rate limiting.
        
        Args:
            provider: API provider name
        """
        cache_key = f"{self.cache_prefix}:{provider}"
        current_count = cache.get(cache_key, 0)
        
        # Increment counter with 60 second TTL (1 minute window)
        cache.set(cache_key, current_count + 1, 60)
        
        logger.debug(f"Recorded request for {provider}, count: {current_count + 1}")
    
    def get_wait_time(self, provider: str) -> int:
        """
        Get the time to wait before making another request.
        
        Args:
            provider: API provider name
        
        Returns:
            Number of seconds to wait
        """
        cache_key = f"{self.cache_prefix}:{provider}"
        
        # Try to get TTL if available (Redis backend)
        try:
            ttl = cache.ttl(cache_key)
            if ttl and ttl > 0:
                return max(ttl, 1)
        except (AttributeError, Exception):
            # TTL not available in this cache backend
            pass
        
        # Default to 60 seconds
        return 60


class BaseAPIAdapter(ABC):
    """
    Abstract base class for API provider adapters.
    Each provider implements their own adapter for request building and response parsing.
    """
    
    def __init__(self, config: APIConfiguration):
        """
        Initialize the adapter with configuration.
        
        Args:
            config: APIConfiguration instance
        """
        self.config = config
    
    @abstractmethod
    def build_request_url(self, game: Game) -> str:
        """
        Build the API request URL for a specific game.
        
        Args:
            game: Game instance
        
        Returns:
            Complete URL for the API request
        """
        pass
    
    @abstractmethod
    def get_headers(self) -> Dict[str, str]:
        """
        Get HTTP headers for the API request.
        
        Returns:
            Dictionary of headers
        """
        pass
    
    @abstractmethod
    def parse_response(self, response_data: Dict, game: Game) -> Optional[Dict]:
        """
        Parse API response and extract match result data.
        
        Args:
            response_data: Raw JSON response from API
            game: Game instance for context
        
        Returns:
            Dictionary with parsed result data or None if parsing failed
        """
        pass


class APIFootballAdapter(BaseAPIAdapter):
    """
    Adapter for API-Football (API-SPORTS).
    Documentation: https://www.api-football.com/documentation-v3
    Supports both RapidAPI and direct API-SPORTS endpoints.
    """
    
    def build_request_url(self, game: Game) -> str:
        """
        Build API-Football request URL.
        
        Args:
            game: Game instance
        
        Returns:
            Complete URL for the API request
        """
        base_url = self.config.base_url.rstrip('/')
        
        # If game has external_api_id, use it directly
        if game.external_api_id:
            return f"{base_url}/fixtures?id={game.external_api_id}"
        
        # Otherwise, search by teams and date
        # Format: YYYY-MM-DD
        date_str = game.kickoff_time.strftime('%Y-%m-%d')
        
        # URL encode team names
        from urllib.parse import quote
        home_team = quote(game.home_team.name)
        away_team = quote(game.away_team.name)
        
        return f"{base_url}/fixtures?date={date_str}&team={home_team}"
    
    def get_headers(self) -> Dict[str, str]:
        """
        Get headers for API-Football request.
        Supports both RapidAPI and direct API-SPORTS authentication.
        
        Returns:
            Dictionary of headers
        """
        # Check if using direct API-SPORTS endpoint
        if 'api-sports.io' in self.config.base_url:
            return {
                'x-apisports-key': self.config.api_key
            }
        else:
            # RapidAPI endpoint
            return {
                'x-rapidapi-key': self.config.api_key,
                'x-rapidapi-host': 'api-football-v1.p.rapidapi.com'
            }
    
    def parse_response(self, response_data: Dict, game: Game) -> Optional[Dict]:
        """
        Parse API-Football response.
        
        Response format:
        {
            "response": [
                {
                    "fixture": {"id": 123, "status": {"short": "FT"}},
                    "teams": {"home": {"name": "..."}, "away": {"name": "..."}},
                    "goals": {"home": 2, "away": 1}
                }
            ]
        }
        
        Args:
            response_data: Raw JSON response
            game: Game instance
        
        Returns:
            Dictionary with home_score, away_score, or None if not found
        """
        try:
            fixtures = response_data.get('response', [])
            
            if not fixtures:
                logger.warning(f"No fixtures found in API-Football response for game {game.id}")
                return None
            
            # Find matching fixture
            for fixture in fixtures:
                teams = fixture.get('teams', {})
                home_name = teams.get('home', {}).get('name', '')
                away_name = teams.get('away', {}).get('name', '')
                
                # Check if teams match (case-insensitive partial match)
                if (game.home_team.name.lower() in home_name.lower() and 
                    game.away_team.name.lower() in away_name.lower()):
                    
                    # Check if match is finished
                    status = fixture.get('fixture', {}).get('status', {}).get('short', '')
                    if status not in ['FT', 'AET', 'PEN']:  # Full Time, After Extra Time, Penalties
                        logger.info(f"Match not finished yet for game {game.id}, status: {status}")
                        return None
                    
                    # Extract scores (90 minutes + injury time, not including extra time)
                    goals = fixture.get('goals', {})
                    home_score = goals.get('home')
                    away_score = goals.get('away')
                    
                    if home_score is not None and away_score is not None:
                        return {
                            'home_score': home_score,
                            'away_score': away_score,
                            'external_api_id': fixture.get('fixture', {}).get('id')
                        }
            
            logger.warning(f"No matching fixture found for game {game.id}")
            return None
        
        except Exception as e:
            logger.error(f"Error parsing API-Football response for game {game.id}: {e}")
            return None


class FootballDataAdapter(BaseAPIAdapter):
    """
    Adapter for Football-Data.org API.
    Documentation: https://www.football-data.org/documentation/quickstart
    """
    
    def build_request_url(self, game: Game) -> str:
        """
        Build Football-Data.org request URL.
        
        Args:
            game: Game instance
        
        Returns:
            Complete URL for the API request
        """
        base_url = self.config.base_url.rstrip('/')
        
        # If game has external_api_id, use it directly
        if game.external_api_id:
            return f"{base_url}/matches/{game.external_api_id}"
        
        # Otherwise, search by date
        # Format: YYYY-MM-DD
        date_str = game.kickoff_time.strftime('%Y-%m-%d')
        
        return f"{base_url}/matches?dateFrom={date_str}&dateTo={date_str}"
    
    def get_headers(self) -> Dict[str, str]:
        """
        Get headers for Football-Data.org request.
        
        Returns:
            Dictionary of headers
        """
        return {
            'X-Auth-Token': self.config.api_key
        }
    
    def parse_response(self, response_data: Dict, game: Game) -> Optional[Dict]:
        """
        Parse Football-Data.org response.
        
        Response format:
        {
            "matches": [
                {
                    "id": 123,
                    "status": "FINISHED",
                    "homeTeam": {"name": "..."},
                    "awayTeam": {"name": "..."},
                    "score": {
                        "fullTime": {"home": 2, "away": 1}
                    }
                }
            ]
        }
        
        Args:
            response_data: Raw JSON response
            game: Game instance
        
        Returns:
            Dictionary with home_score, away_score, or None if not found
        """
        try:
            matches = response_data.get('matches', [])
            
            if not matches:
                logger.warning(f"No matches found in Football-Data response for game {game.id}")
                return None
            
            # Find matching match
            for match in matches:
                home_name = match.get('homeTeam', {}).get('name', '')
                away_name = match.get('awayTeam', {}).get('name', '')
                
                # Check if teams match (case-insensitive partial match)
                if (game.home_team.name.lower() in home_name.lower() and 
                    game.away_team.name.lower() in away_name.lower()):
                    
                    # Check if match is finished
                    status = match.get('status', '')
                    if status != 'FINISHED':
                        logger.info(f"Match not finished yet for game {game.id}, status: {status}")
                        return None
                    
                    # Extract full-time scores
                    score = match.get('score', {}).get('fullTime', {})
                    home_score = score.get('home')
                    away_score = score.get('away')
                    
                    if home_score is not None and away_score is not None:
                        return {
                            'home_score': home_score,
                            'away_score': away_score,
                            'external_api_id': match.get('id')
                        }
            
            logger.warning(f"No matching match found for game {game.id}")
            return None
        
        except Exception as e:
            logger.error(f"Error parsing Football-Data response for game {game.id}: {e}")
            return None
