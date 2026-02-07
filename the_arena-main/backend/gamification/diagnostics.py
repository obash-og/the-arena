"""
Diagnostic tools for prediction and mini-league issues.
Provides detailed error checking and logging for debugging.
"""

import logging
from django.utils import timezone
from .models import Game, GameWeek, Prediction, MiniLeague, MiniLeagueMembership

logger = logging.getLogger(__name__)


class PredictionDiagnostics:
    """Diagnostic tools for prediction issues"""

    @staticmethod
    def check_prediction_submission(user, game_id, prediction_value):
        """
        Comprehensive check for prediction submission.
        Returns dict with status and detailed error info.
        
        Args:
            user: User object attempting to submit prediction
            game_id: ID of the game being predicted
            prediction_value: Predicted result ('1', 'X', or '2')
            
        Returns:
            dict: {
                'can_submit': bool,
                'errors': list of error dicts,
                'warnings': list of warning dicts,
                'debug_info': dict with additional context
            }
        """
        diagnostics = {
            'can_submit': False,
            'errors': [],
            'warnings': [],
            'debug_info': {}
        }

        # Check 1: Game exists
        try:
            game = Game.objects.select_related('game_week', 'league').get(id=game_id)
            diagnostics['debug_info']['game'] = {
                'id': game.id,
                'home_team': game.home_team.name,
                'away_team': game.away_team.name,
                'kickoff_time': game.kickoff_time.isoformat(),
                'league': game.league.code,
                'is_completed': game.is_completed
            }
        except Game.DoesNotExist:
            diagnostics['errors'].append({
                'code': 'GAME_NOT_FOUND',
                'message': f'Game with ID {game_id} does not exist'
            })
            logger.error(f"Prediction submission failed: Game {game_id} not found for user {user.id}")
            return diagnostics

        # Check 2: Game week is published
        if not game.game_week.is_published:
            diagnostics['errors'].append({
                'code': 'GAMEWEEK_NOT_PUBLISHED',
                'message': f'Game week {game.game_week.week_number} is not published yet'
            })
            logger.warning(
                f"Prediction submission failed: Game week {game.game_week.id} not published "
                f"for user {user.id}, game {game_id}"
            )

        # Check 3: Deadline not passed
        now = timezone.now()
        if now > game.game_week.prediction_deadline:
            diagnostics['errors'].append({
                'code': 'DEADLINE_PASSED',
                'message': f'Prediction deadline was {game.game_week.prediction_deadline}',
                'deadline': game.game_week.prediction_deadline.isoformat(),
                'current_time': now.isoformat()
            })
            logger.warning(
                f"Prediction submission failed: Deadline passed for user {user.id}, "
                f"game {game_id}, deadline was {game.game_week.prediction_deadline}"
            )

        # Check 4: Game not completed
        if game.is_completed:
            diagnostics['errors'].append({
                'code': 'GAME_COMPLETED',
                'message': 'Cannot predict on completed games'
            })
            logger.warning(
                f"Prediction submission failed: Game {game_id} already completed for user {user.id}"
            )

        # Check 5: Valid prediction value
        if prediction_value not in ['1', 'X', '2']:
            diagnostics['errors'].append({
                'code': 'INVALID_PREDICTION',
                'message': f'Prediction must be 1, X, or 2. Got: {prediction_value}'
            })
            logger.error(
                f"Prediction submission failed: Invalid prediction value '{prediction_value}' "
                f"for user {user.id}, game {game_id}"
            )

        # Check 6: User authenticated
        if not user.is_authenticated:
            diagnostics['errors'].append({
                'code': 'NOT_AUTHENTICATED',
                'message': 'User must be authenticated to submit predictions'
            })
            logger.error(f"Prediction submission failed: User not authenticated for game {game_id}")

        # Check 7: Existing prediction
        existing = Prediction.objects.filter(user=user, game=game).first()
        if existing:
            diagnostics['warnings'].append({
                'code': 'PREDICTION_EXISTS',
                'message': 'User already has a prediction for this game',
                'existing_prediction': existing.predicted_result,
                'submitted_at': existing.submitted_at.isoformat()
            })
            diagnostics['debug_info']['existing_prediction_id'] = existing.id

        # Check 8: Game has started
        if now >= game.kickoff_time:
            diagnostics['errors'].append({
                'code': 'GAME_STARTED',
                'message': 'Cannot predict after game has started',
                'kickoff_time': game.kickoff_time.isoformat(),
                'current_time': now.isoformat()
            })
            logger.warning(
                f"Prediction submission failed: Game {game_id} already started "
                f"for user {user.id}, kickoff was {game.kickoff_time}"
            )

        # Set can_submit flag
        diagnostics['can_submit'] = len(diagnostics['errors']) == 0

        # Add user info to debug
        diagnostics['debug_info']['user'] = {
            'id': user.id,
            'username': user.username,
            'is_authenticated': user.is_authenticated
        }

        # Log successful validation
        if diagnostics['can_submit']:
            logger.info(
                f"Prediction validation passed for user {user.id}, game {game_id}, "
                f"prediction: {prediction_value}"
            )

        return diagnostics

    @staticmethod
    def check_gameweek_submission(user, game_week_id, predictions_data):
        """
        Check if user can submit predictions for an entire game week.
        
        Args:
            user: User object
            game_week_id: ID of the game week
            predictions_data: List of prediction dicts with game_id and predicted_result
            
        Returns:
            dict: Diagnostic information
        """
        diagnostics = {
            'can_submit': False,
            'errors': [],
            'warnings': [],
            'debug_info': {}
        }

        # Check game week exists
        try:
            game_week = GameWeek.objects.get(id=game_week_id)
            diagnostics['debug_info']['game_week'] = {
                'id': game_week.id,
                'week_number': game_week.week_number,
                'season': game_week.season,
                'is_published': game_week.is_published,
                'prediction_deadline': game_week.prediction_deadline.isoformat()
            }
        except GameWeek.DoesNotExist:
            diagnostics['errors'].append({
                'code': 'GAMEWEEK_NOT_FOUND',
                'message': f'Game week with ID {game_week_id} does not exist'
            })
            logger.error(f"Game week submission failed: Game week {game_week_id} not found for user {user.id}")
            return diagnostics

        # Check if game week is published
        if not game_week.is_published:
            diagnostics['errors'].append({
                'code': 'GAMEWEEK_NOT_PUBLISHED',
                'message': 'Game week is not published yet'
            })

        # Check deadline
        now = timezone.now()
        if now > game_week.prediction_deadline:
            diagnostics['errors'].append({
                'code': 'DEADLINE_PASSED',
                'message': f'Prediction deadline was {game_week.prediction_deadline}',
                'deadline': game_week.prediction_deadline.isoformat(),
                'current_time': now.isoformat()
            })

        # Check number of predictions
        expected_count = 15
        actual_count = len(predictions_data)
        if actual_count != expected_count:
            diagnostics['errors'].append({
                'code': 'INVALID_PREDICTION_COUNT',
                'message': f'Expected {expected_count} predictions, got {actual_count}'
            })

        # Check for existing predictions
        existing_count = Prediction.objects.filter(
            user=user,
            game__game_week=game_week
        ).count()
        
        if existing_count > 0:
            diagnostics['errors'].append({
                'code': 'PREDICTIONS_EXIST',
                'message': f'User already has {existing_count} predictions for this game week'
            })

        diagnostics['can_submit'] = len(diagnostics['errors']) == 0
        
        logger.info(
            f"Game week submission check for user {user.id}, game week {game_week_id}: "
            f"can_submit={diagnostics['can_submit']}, errors={len(diagnostics['errors'])}"
        )

        return diagnostics


class MiniLeagueDiagnostics:
    """Diagnostic tools for mini-league issues"""

    @staticmethod
    def check_league_creation(user, name, description, game_ids):
        """
        Check if user can create a mini-league.
        
        Args:
            user: User object
            name: League name
            description: League description
            game_ids: List of game IDs to include
            
        Returns:
            dict: Diagnostic information
        """
        diagnostics = {
            'can_create': False,
            'errors': [],
            'warnings': [],
            'debug_info': {}
        }

        # Check user authentication
        if not user.is_authenticated:
            diagnostics['errors'].append({
                'code': 'NOT_AUTHENTICATED',
                'message': 'User must be authenticated to create mini-league'
            })
            return diagnostics

        # Check name
        if not name or len(name.strip()) == 0:
            diagnostics['errors'].append({
                'code': 'INVALID_NAME',
                'message': 'League name is required'
            })
        elif len(name) > 50:
            diagnostics['errors'].append({
                'code': 'NAME_TOO_LONG',
                'message': f'League name must be 50 characters or less, got {len(name)}'
            })

        # Check description length
        if description and len(description) > 200:
            diagnostics['errors'].append({
                'code': 'DESCRIPTION_TOO_LONG',
                'message': f'Description must be 200 characters or less, got {len(description)}'
            })

        # Check game count
        if not game_ids or len(game_ids) < 3:
            diagnostics['errors'].append({
                'code': 'TOO_FEW_GAMES',
                'message': f'Mini-league must have at least 3 games, got {len(game_ids) if game_ids else 0}'
            })
        elif len(game_ids) > 15:
            diagnostics['errors'].append({
                'code': 'TOO_MANY_GAMES',
                'message': f'Mini-league can have at most 15 games, got {len(game_ids)}'
            })

        # Check user's league count
        user_league_count = MiniLeagueMembership.objects.filter(user=user).count()
        if user_league_count >= 10:
            diagnostics['warnings'].append({
                'code': 'LEAGUE_LIMIT_REACHED',
                'message': f'User is already in {user_league_count} leagues (limit: 10)'
            })

        diagnostics['can_create'] = len(diagnostics['errors']) == 0
        diagnostics['debug_info']['user_league_count'] = user_league_count

        logger.info(
            f"Mini-league creation check for user {user.id}: "
            f"can_create={diagnostics['can_create']}, errors={len(diagnostics['errors'])}"
        )

        return diagnostics

    @staticmethod
    def check_league_join(user, join_code):
        """
        Check if user can join a mini-league.
        
        Args:
            user: User object
            join_code: League join code
            
        Returns:
            dict: Diagnostic information
        """
        diagnostics = {
            'can_join': False,
            'errors': [],
            'warnings': [],
            'debug_info': {}
        }

        # Check user authentication
        if not user.is_authenticated:
            diagnostics['errors'].append({
                'code': 'NOT_AUTHENTICATED',
                'message': 'User must be authenticated to join mini-league'
            })
            return diagnostics

        # Check join code format
        if not join_code or len(join_code) != 8:
            diagnostics['errors'].append({
                'code': 'INVALID_CODE_FORMAT',
                'message': 'Join code must be 8 characters'
            })
            logger.warning(f"Invalid join code format for user {user.id}: '{join_code}'")
            return diagnostics

        # Check if league exists
        try:
            league = MiniLeague.objects.get(code=join_code)
            diagnostics['debug_info']['league'] = {
                'id': league.id,
                'name': league.name,
                'creator_id': league.creator.id,
                'creator_username': league.creator.username
            }
        except MiniLeague.DoesNotExist:
            diagnostics['errors'].append({
                'code': 'LEAGUE_NOT_FOUND',
                'message': f'No league found with code: {join_code}'
            })
            logger.warning(f"League not found for code '{join_code}', user {user.id}")
            return diagnostics

        # Check if already a member
        if MiniLeagueMembership.objects.filter(user=user, league=league).exists():
            diagnostics['errors'].append({
                'code': 'ALREADY_MEMBER',
                'message': 'User is already a member of this league'
            })
            logger.info(f"User {user.id} already member of league {league.id}")

        # Check user's league count
        user_league_count = MiniLeagueMembership.objects.filter(user=user).count()
        if user_league_count >= 10:
            diagnostics['errors'].append({
                'code': 'LEAGUE_LIMIT_REACHED',
                'message': f'User is already in {user_league_count} leagues (limit: 10)'
            })

        diagnostics['can_join'] = len(diagnostics['errors']) == 0
        diagnostics['debug_info']['user_league_count'] = user_league_count

        logger.info(
            f"Mini-league join check for user {user.id}, code '{join_code}': "
            f"can_join={diagnostics['can_join']}, errors={len(diagnostics['errors'])}"
        )

        return diagnostics
