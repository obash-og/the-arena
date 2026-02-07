from django.utils import timezone
from django.db.models import Q, Count, Subquery, OuterRef
from rest_framework import viewsets, status, generics
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from datetime import timedelta
import logging
import traceback

from .models import (
    GameWeek, Game, Prediction, GameWeekScore, LeagueScore,
    SeasonalAchievement, APIConfiguration, MatchResultFetch, PredictionAnalytics,
    MiniLeague, MiniLeagueMembership, MiniLeagueGame,
    MiniLeagueGameWeek, MiniLeagueGameWeekGame, MiniLeagueMemberScore,
    Team, Venue
)
from .serializers import (
    GameWeekSerializer, GameSerializer, PredictionSerializer,
    PredictionSubmitSerializer, SeasonalAchievementSerializer,
    APIConfigurationSerializer, MatchResultFetchSerializer, ManualResultEntrySerializer,
    MiniLeagueSerializer, MiniLeagueDetailSerializer, MiniLeagueLeaderboardSerializer,
    MiniLeagueCumulativeLeaderboardSerializer, MiniLeagueStatsSerializer, 
    UserBasicSerializer, GameWeekBasicSerializer,
    MiniLeagueGameWeekSerializer, GameSelectionSerializer, MiniLeagueGameWeekDetailSerializer,
    MiniLeagueHistoryResponseSerializer, TeamSerializer, VenueSerializer
)
from communities.models import League
from users.models import User
from users.permissions import IsStaff, AllowReadOnly
from users.throttles import (
    PublicEndpointAnonThrottle,
    PublicEndpointUserThrottle,
    BurstAnonThrottle,
    BurstUserThrottle
)

# Initialize logger for gamification views
logger = logging.getLogger(__name__)


class GameWeekViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing game weeks.
    Admin-only for create, update, delete operations.
    """
    queryset = GameWeek.objects.all()
    serializer_class = GameWeekSerializer

    def get_permissions(self):
        """Staff-only for create, update, delete, and admin actions"""
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'publish', 'unpublish',
                           'validation', 'statistics', 'participation', 'force_complete', 'calculate_scores']:
            return [IsStaff()]
        return [IsAuthenticated()]

    def create(self, request, *args, **kwargs):
        """Create a new game week"""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
            headers=headers
        )

    @action(detail=True, methods=['post'], permission_classes=[IsStaff])
    def publish(self, request, pk=None):
        """
        Publish a game week.
        Validates 48-hour publication rule before first match.
        """
        game_week = self.get_object()

        if game_week.is_published:
            return Response(
                {'error': 'Game week is already published.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if game week has exactly 15 games selected for predictions
        selected_games = game_week.games.filter(is_selected_for_prediction=True)
        selected_count = selected_games.count()
        if selected_count != 15:
            return Response(
                {'error': f'Game week must have exactly 15 games selected for predictions. Currently has {selected_count}.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate 3 games per league for selected games
        league_counts = selected_games.values('league__code').annotate(
            count=Count('id')
        )

        league_distribution = {item['league__code']: item['count'] for item in league_counts}

        if len(league_distribution) != 5:
            return Response(
                {'error': 'Selected games must be from all 5 leagues.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        for league_code, count in league_distribution.items():
            if count != 3:
                return Response(
                    {'error': f'League {league_code} must have exactly 3 selected games, but has {count}.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

        # Get first match kickoff time from selected games
        first_match = selected_games.order_by('kickoff_time').first()
        if not first_match:
            return Response(
                {'error': 'No games found in game week.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate 48-hour publication rule
        now = timezone.now()
        time_until_first_match = first_match.kickoff_time - now

        if time_until_first_match < timedelta(hours=48):
            hours_remaining = time_until_first_match.total_seconds() / 3600
            return Response(
                {
                    'error': f'Game week must be published at least 48 hours before first match. '
                             f'Only {hours_remaining:.1f} hours remaining.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Set prediction deadline to first match kickoff time
        game_week.prediction_deadline = first_match.kickoff_time
        game_week.is_published = True
        game_week.published_at = now
        game_week.save()

        # Send notifications to all users about new game week (async)
        from notifications.tasks import send_gameweek_notification
        send_gameweek_notification.delay(game_week.id)

        serializer = self.get_serializer(game_week)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[IsStaff])
    def unpublish(self, request, pk=None):
        """
        Unpublish a game week (staff only).
        Can only unpublish if no predictions have been submitted.
        """
        game_week = self.get_object()

        if not game_week.is_published:
            return Response(
                {'error': 'Game week is not published.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if any predictions have been submitted
        predictions_count = Prediction.objects.filter(
            game__game_week=game_week
        ).count()

        if predictions_count > 0:
            return Response(
                {
                    'error': f'Cannot unpublish game week. '
                             f'{predictions_count} predictions have been submitted.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Unpublish the game week
        game_week.is_published = False
        game_week.published_at = None
        game_week.save()

        serializer = self.get_serializer(game_week)
        return Response({
            'message': 'Game week unpublished successfully',
            'game_week': serializer.data
        })

    @action(detail=False, methods=['get'])
    def current(self, request):
        """Get the current published game week"""
        now = timezone.now()

        # Get published game week where deadline hasn't passed
        game_week = GameWeek.objects.filter(
            is_published=True,
            prediction_deadline__gte=now
        ).order_by('prediction_deadline').first()

        if not game_week:
            # If no upcoming game week, get the most recent one
            game_week = GameWeek.objects.filter(
                is_published=True
            ).order_by('-prediction_deadline').first()

        if not game_week:
            return Response(
                {'error': 'No game week available.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = self.get_serializer(game_week)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def games(self, request, pk=None):
        """Get all games for a specific game week"""
        game_week = self.get_object()
        games = game_week.games.all().select_related('league')
        serializer = GameSerializer(games, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'], permission_classes=[IsStaff], url_path='admin/validation')
    def validation(self, request, pk=None):
        """
        Get validation checklist for a game week (admin only).
        Returns validation status for all requirements:
        - 15 games total
        - 3 games per league (5 leagues)
        - 48-hour publication rule
        """
        game_week = self.get_object()

        # Initialize validation results
        validation_results = {
            'game_week_id': game_week.id,
            'week_number': game_week.week_number,
            'season': game_week.season,
            'is_published': game_week.is_published,
            'is_valid': True,
            'checks': []
        }

        # Check 1: Exactly 15 games
        games_count = game_week.games.count()
        games_check = {
            'name': 'Total Games',
            'requirement': 'Exactly 15 games',
            'status': 'pass' if games_count == 15 else 'fail',
            'current_value': games_count,
            'message': f'{games_count}/15 games' if games_count != 15 else 'All 15 games added'
        }
        validation_results['checks'].append(games_check)
        if games_check['status'] == 'fail':
            validation_results['is_valid'] = False

        # Check 2: League distribution (3 games per league)
        league_counts = game_week.games.values('league__code', 'league__name').annotate(
            count=Count('id')
        )

        league_distribution = {item['league__code']: {
            'name': item['league__name'],
            'count': item['count']
        } for item in league_counts}

        required_leagues = ['EPL', 'LAL', 'SA', 'BL', 'L1']
        league_check = {
            'name': 'League Distribution',
            'requirement': '3 games from each of 5 leagues',
            'status': 'pass',
            'leagues': []
        }

        for league_code in required_leagues:
            if league_code in league_distribution:
                count = league_distribution[league_code]['count']
                league_name = league_distribution[league_code]['name']
                league_status = 'pass' if count == 3 else 'fail'

                league_check['leagues'].append({
                    'code': league_code,
                    'name': league_name,
                    'count': count,
                    'status': league_status
                })

                if league_status == 'fail':
                    league_check['status'] = 'fail'
                    validation_results['is_valid'] = False
            else:
                league_check['leagues'].append({
                    'code': league_code,
                    'name': league_code,
                    'count': 0,
                    'status': 'fail'
                })
                league_check['status'] = 'fail'
                validation_results['is_valid'] = False

        validation_results['checks'].append(league_check)

        # Check 3: 48-hour publication rule
        if not game_week.is_published:
            first_match = game_week.games.order_by('kickoff_time').first()

            if first_match:
                now = timezone.now()
                time_until_first_match = first_match.kickoff_time - now
                hours_until_first_match = time_until_first_match.total_seconds() / 3600

                deadline_check = {
                    'name': '48-Hour Publication Rule',
                    'requirement': 'Must be published at least 48 hours before first match',
                    'status': 'pass' if hours_until_first_match >= 48 else 'fail',
                    'first_match_kickoff': first_match.kickoff_time,
                    'hours_until_first_match': round(hours_until_first_match, 1),
                    'message': f'{round(hours_until_first_match, 1)} hours until first match'
                }

                if deadline_check['status'] == 'fail':
                    validation_results['is_valid'] = False
                    deadline_check['message'] = f'Only {round(hours_until_first_match, 1)} hours remaining (need 48+)'
            else:
                deadline_check = {
                    'name': '48-Hour Publication Rule',
                    'requirement': 'Must be published at least 48 hours before first match',
                    'status': 'fail',
                    'message': 'No games added yet'
                }
                validation_results['is_valid'] = False

            validation_results['checks'].append(deadline_check)
        else:
            # Already published
            deadline_check = {
                'name': '48-Hour Publication Rule',
                'requirement': 'Must be published at least 48 hours before first match',
                'status': 'pass',
                'message': f'Published on {game_week.published_at.strftime("%Y-%m-%d %H:%M")}'
            }
            validation_results['checks'].append(deadline_check)

        # Add prediction deadline if published
        if game_week.is_published:
            validation_results['prediction_deadline'] = game_week.prediction_deadline

        return Response(validation_results)

    @action(detail=True, methods=['get'], permission_classes=[IsStaff], url_path='admin/statistics')
    def statistics(self, request, pk=None):
        """
        Get aggregate statistics for a game week (admin only).
        Returns participation rate, average score, prediction distribution, etc.
        """
        game_week = self.get_object()

        # Initialize statistics
        statistics = {
            'game_week_id': game_week.id,
            'week_number': game_week.week_number,
            'season': game_week.season,
            'is_published': game_week.is_published,
            'is_completed': game_week.is_completed
        }

        # If not published, return basic info only
        if not game_week.is_published:
            statistics['message'] = 'Game week not yet published'
            return Response(statistics)

        # Get total number of active users (users who have made at least one prediction ever)
        total_active_users = User.objects.filter(
            predictions__isnull=False
        ).distinct().count()

        # Get number of users who submitted predictions for this game week
        users_with_predictions = Prediction.objects.filter(
            game__game_week=game_week
        ).values('user').distinct().count()

        # Calculate participation rate
        participation_rate = 0
        if total_active_users > 0:
            participation_rate = round((users_with_predictions / total_active_users) * 100, 2)

        statistics['participation'] = {
            'total_active_users': total_active_users,
            'users_participated': users_with_predictions,
            'participation_rate': participation_rate
        }

        # If completed, calculate score statistics
        if game_week.is_completed:
            game_week_scores = GameWeekScore.objects.filter(game_week=game_week)

            if game_week_scores.exists():
                from django.db.models import Avg, Max, Min

                score_stats = game_week_scores.aggregate(
                    avg_score=Avg('total_points'),
                    max_score=Max('total_points'),
                    min_score=Min('total_points'),
                    avg_correct=Avg('correct_predictions')
                )

                statistics['scores'] = {
                    'average_score': round(score_stats['avg_score'], 2) if score_stats['avg_score'] else 0,
                    'highest_score': score_stats['max_score'] or 0,
                    'lowest_score': score_stats['min_score'] or 0,
                    'average_correct_predictions': round(score_stats['avg_correct'], 2) if score_stats['avg_correct'] else 0
                }

                # Get score distribution (how many users got each score)
                score_distribution = {}
                for score in game_week_scores.values_list('total_points', flat=True):
                    score_distribution[score] = score_distribution.get(score, 0) + 1

                statistics['score_distribution'] = dict(sorted(score_distribution.items()))
            else:
                statistics['scores'] = {
                    'message': 'No scores calculated yet'
                }
        else:
            statistics['scores'] = {
                'message': 'Game week not yet completed'
            }

        # Get prediction distribution for each game
        games = game_week.games.all().select_related('league')
        prediction_distribution = []

        for game in games:
            game_predictions = Prediction.objects.filter(game=game)
            total_predictions = game_predictions.count()

            if total_predictions > 0:
                home_win_count = game_predictions.filter(predicted_result='1').count()
                draw_count = game_predictions.filter(predicted_result='X').count()
                away_win_count = game_predictions.filter(predicted_result='2').count()

                game_dist = {
                    'game_id': game.id,
                    'home_team': game.home_team.name,
                    'away_team': game.away_team.name,
                    'league': game.league.code,
                    'total_predictions': total_predictions,
                    'predictions': {
                        '1': {
                            'count': home_win_count,
                            'percentage': round((home_win_count / total_predictions) * 100, 1)
                        },
                        'X': {
                            'count': draw_count,
                            'percentage': round((draw_count / total_predictions) * 100, 1)
                        },
                        '2': {
                            'count': away_win_count,
                            'percentage': round((away_win_count / total_predictions) * 100, 1)
                        }
                    }
                }

                # Add actual result if game is completed
                if game.is_completed:
                    game_dist['actual_result'] = game.result
                    game_dist['home_score'] = game.home_score
                    game_dist['away_score'] = game.away_score

                    # Calculate accuracy for this game
                    correct_predictions = game_predictions.filter(predicted_result=game.result).count()
                    game_dist['accuracy'] = round((correct_predictions / total_predictions) * 100, 1)

                prediction_distribution.append(game_dist)

        statistics['prediction_distribution'] = prediction_distribution

        # Most predicted result overall
        if game_week.is_completed:
            all_predictions = Prediction.objects.filter(game__game_week=game_week)
            total_all = all_predictions.count()

            if total_all > 0:
                home_wins = all_predictions.filter(predicted_result='1').count()
                draws = all_predictions.filter(predicted_result='X').count()
                away_wins = all_predictions.filter(predicted_result='2').count()

                most_predicted = max([
                    ('1', home_wins),
                    ('X', draws),
                    ('2', away_wins)
                ], key=lambda x: x[1])

                result_names = {'1': 'Home Win', 'X': 'Draw', '2': 'Away Win'}

                statistics['overall_prediction_trends'] = {
                    'most_predicted_result': result_names[most_predicted[0]],
                    'home_win_percentage': round((home_wins / total_all) * 100, 1),
                    'draw_percentage': round((draws / total_all) * 100, 1),
                    'away_win_percentage': round((away_wins / total_all) * 100, 1)
                }

        return Response(statistics)

    @action(detail=True, methods=['get'], permission_classes=[IsStaff], url_path='admin/participation')
    def participation(self, request, pk=None):
        """
        Get list of users who submitted predictions for this game week (admin only).
        Returns user details and submission timestamps.
        """
        game_week = self.get_object()

        # Check if game week is published
        if not game_week.is_published:
            return Response({
                'game_week_id': game_week.id,
                'week_number': game_week.week_number,
                'season': game_week.season,
                'is_published': False,
                'message': 'Game week not yet published',
                'participants': []
            })

        # Get all users who submitted predictions for this game week
        # We'll get the earliest submission time for each user
        from django.db.models import Min

        user_submissions = Prediction.objects.filter(
            game__game_week=game_week
        ).values('user').annotate(
            first_submission=Min('submitted_at')
        ).order_by('first_submission')

        # Build participant list with user details
        participants = []
        for submission in user_submissions:
            try:
                user = User.objects.get(id=submission['user'])

                # Count how many predictions this user made for this game week
                prediction_count = Prediction.objects.filter(
                    user=user,
                    game__game_week=game_week
                ).count()

                participant_data = {
                    'user_id': user.id,
                    'username': user.username,
                    'profile_picture': user.profile_picture.url if user.profile_picture else None,
                    'current_badge': user.current_badge,
                    'submission_time': submission['first_submission'],
                    'predictions_count': prediction_count,
                    'is_complete': prediction_count == 15
                }

                # If game week is completed, include score
                if game_week.is_completed:
                    try:
                        game_week_score = GameWeekScore.objects.get(
                            user=user,
                            game_week=game_week
                        )
                        participant_data['score'] = game_week_score.total_points
                        participant_data['correct_predictions'] = game_week_score.correct_predictions
                    except GameWeekScore.DoesNotExist:
                        participant_data['score'] = None
                        participant_data['correct_predictions'] = None

                participants.append(participant_data)
            except User.DoesNotExist:
                # Skip if user no longer exists
                continue

        # Calculate summary statistics
        total_participants = len(participants)
        complete_submissions = sum(1 for p in participants if p['is_complete'])

        # Get total active users for participation rate
        total_active_users = User.objects.filter(
            predictions__isnull=False
        ).distinct().count()

        participation_rate = 0
        if total_active_users > 0:
            participation_rate = round((total_participants / total_active_users) * 100, 2)

        response_data = {
            'game_week_id': game_week.id,
            'week_number': game_week.week_number,
            'season': game_week.season,
            'is_published': game_week.is_published,
            'is_completed': game_week.is_completed,
            'prediction_deadline': game_week.prediction_deadline,
            'summary': {
                'total_participants': total_participants,
                'complete_submissions': complete_submissions,
                'incomplete_submissions': total_participants - complete_submissions,
                'total_active_users': total_active_users,
                'participation_rate': participation_rate
            },
            'participants': participants
        }

        return Response(response_data)

    @action(detail=True, methods=['post'], permission_classes=[IsStaff], url_path='admin/force-complete')
    def force_complete(self, request, pk=None):
        """
        Manually mark a game week as complete and trigger score calculation (admin only).
        This endpoint allows admins to force completion even if not all games have results.
        Use with caution - typically used when external API fetching fails.
        """
        game_week = self.get_object()

        # Check if already completed
        if game_week.is_completed:
            return Response({
                'error': 'Game week is already marked as completed.',
                'game_week_id': game_week.id,
                'week_number': game_week.week_number
            }, status=status.HTTP_400_BAD_REQUEST)

        # Check if game week is published
        if not game_week.is_published:
            return Response({
                'error': 'Cannot complete an unpublished game week.',
                'game_week_id': game_week.id,
                'week_number': game_week.week_number
            }, status=status.HTTP_400_BAD_REQUEST)

        # Get games status
        total_games = game_week.games.count()
        completed_games = game_week.games.filter(is_completed=True).count()
        incomplete_games = game_week.games.filter(is_completed=False)

        # Warn if not all games are completed
        warnings = []
        if incomplete_games.exists():
            incomplete_list = [
                {
                    'id': game.id,
                    'home_team': game.home_team.name,
                    'away_team': game.away_team.name,
                    'league': game.league.code
                }
                for game in incomplete_games
            ]
            warnings.append({
                'type': 'incomplete_games',
                'message': f'{incomplete_games.count()} games do not have results yet',
                'games': incomplete_list
            })

        # Check if force parameter is provided to confirm
        force = request.data.get('force', False)

        if warnings and not force:
            return Response({
                'error': 'Cannot complete game week with incomplete games. Set "force": true to override.',
                'game_week_id': game_week.id,
                'week_number': game_week.week_number,
                'games_status': {
                    'total': total_games,
                    'completed': completed_games,
                    'incomplete': incomplete_games.count()
                },
                'warnings': warnings,
                'action_required': 'Set "force": true in request body to force completion'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Mark game week as completed
        game_week.is_completed = True
        game_week.save()

        # Trigger score calculation via Celery task
        from .tasks import calculate_gameweek_scores
        task = calculate_gameweek_scores.delay(game_week.id)

        response_data = {
            'message': 'Game week marked as completed and score calculation triggered',
            'game_week_id': game_week.id,
            'week_number': game_week.week_number,
            'season': game_week.season,
            'task_id': task.id,
            'games_status': {
                'total': total_games,
                'completed': completed_games,
                'incomplete': incomplete_games.count()
            }
        }

        if warnings:
            response_data['warnings'] = warnings
            response_data['note'] = 'Predictions for incomplete games will not earn points'

        return Response(response_data)

    @action(detail=True, methods=['post'], permission_classes=[IsStaff])
    def calculate_scores(self, request, pk=None):
        """
        Trigger score calculation for a game week.
        Staff-only endpoint to manually trigger score calculation.
        """
        game_week = self.get_object()

        # Check if all games are completed
        incomplete_games = game_week.games.filter(is_completed=False)
        if incomplete_games.exists():
            incomplete_list = [
                f"{game.home_team} vs {game.away_team}"
                for game in incomplete_games
            ]
            return Response(
                {
                    'error': 'Cannot calculate scores. Not all games are completed.',
                    'incomplete_games': incomplete_list
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Trigger Celery task for score calculation
        from .tasks import calculate_gameweek_scores
        task = calculate_gameweek_scores.delay(game_week.id)

        return Response({
            'message': 'Score calculation started.',
            'task_id': task.id,
            'game_week_id': game_week.id
        })


class GameViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing games.
    Staff-only for create, update, delete operations.
    """
    queryset = Game.objects.all()
    serializer_class = GameSerializer

    def get_permissions(self):
        """Staff-only for create, update, delete"""
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'update_result']:
            return [IsStaff()]
        return [IsAuthenticated()]

    def create(self, request, *args, **kwargs):
        """
        Create a new game and add it to a game week.
        Validates league distribution.
        """
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        game_week_id = request.data.get('game_week')
        league_id = request.data.get('league_id')

        try:
            game_week = GameWeek.objects.get(id=game_week_id)
        except GameWeek.DoesNotExist:
            return Response(
                {'error': 'Game week not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        if game_week.is_published:
            return Response(
                {'error': 'Cannot add games to a published game week.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify league exists
        try:
            league = League.objects.get(id=league_id)
        except League.DoesNotExist:
            return Response(
                {'error': 'League not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        self.perform_create(serializer)

        # Refresh from database to get the full serialized data with nested league
        game_instance = serializer.instance
        game_instance.refresh_from_db()
        response_serializer = self.get_serializer(game_instance)

        headers = self.get_success_headers(response_serializer.data)
        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED,
            headers=headers
        )

    @action(detail=True, methods=['post'], permission_classes=[IsStaff])
    def update_result(self, request, pk=None):
        """
        Update game result with scores (staff only).
        Automatically calculates result based on scores.
        """
        game = self.get_object()

        home_score = request.data.get('home_score')
        away_score = request.data.get('away_score')

        if home_score is None or away_score is None:
            return Response(
                {'error': 'Both home_score and away_score are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            home_score = int(home_score)
            away_score = int(away_score)
        except (ValueError, TypeError):
            return Response(
                {'error': 'Scores must be valid integers.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if home_score < 0 or away_score < 0:
            return Response(
                {'error': 'Scores cannot be negative.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Update scores
        game.home_score = home_score
        game.away_score = away_score

        # Calculate result
        game.calculate_result()
        game.save()

        serializer = self.get_serializer(game)
        return Response({
            'message': 'Game result updated successfully',
            'game': serializer.data
        })

    @action(detail=False, methods=['post'], permission_classes=[IsStaff], url_path='bulk-update-selection')
    def bulk_update_selection(self, request):
        """
        Bulk update game selection for predictions (staff only).
        Expects: {
            "game_week_id": int,
            "selected_game_ids": [list of game IDs to select for predictions]
        }
        Validates that exactly 15 games are selected with 3 from each league.
        """
        game_week_id = request.data.get('game_week_id')
        selected_game_ids = request.data.get('selected_game_ids', [])

        if not game_week_id:
            return Response(
                {'error': 'game_week_id is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            game_week = GameWeek.objects.get(id=game_week_id)
        except GameWeek.DoesNotExist:
            return Response(
                {'error': 'Game week not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        if game_week.is_published:
            return Response(
                {'error': 'Cannot update game selection for a published game week.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate selection count
        if len(selected_game_ids) != 15:
            return Response(
                {
                    'error': f'Exactly 15 games must be selected. {len(selected_game_ids)} provided.',
                    'selected_count': len(selected_game_ids)
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify all selected games belong to this game week
        selected_games = Game.objects.filter(
            id__in=selected_game_ids,
            game_week=game_week
        ).select_related('league')

        if selected_games.count() != 15:
            return Response(
                {
                    'error': 'All selected games must belong to the specified game week.',
                    'valid_games': selected_games.count()
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate league distribution (3 games per league)
        league_counts = {}
        for game in selected_games:
            league_code = game.league.code
            league_counts[league_code] = league_counts.get(league_code, 0) + 1

        if len(league_counts) != 5:
            return Response(
                {
                    'error': 'Selected games must be from all 5 leagues.',
                    'league_distribution': league_counts
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        for league_code, count in league_counts.items():
            if count != 3:
                return Response(
                    {
                        'error': f'Each league must have exactly 3 selected games. {league_code} has {count}.',
                        'league_distribution': league_counts
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

        # Update selections: deselect all games in this game week, then select the specified ones
        game_week.games.update(is_selected_for_prediction=False)
        Game.objects.filter(id__in=selected_game_ids).update(is_selected_for_prediction=True)

        return Response({
            'message': 'Game selection updated successfully',
            'selected_count': 15,
            'league_distribution': league_counts
        })


class TeamListView(generics.ListAPIView):
    """
    API endpoint to list all teams, optionally filtered by league.
    GET /api/gamification/teams/
    GET /api/gamification/teams/?league=<league_code>
    """
    serializer_class = TeamSerializer
    permission_classes = [IsStaff]
    
    def get_queryset(self):
        queryset = Team.objects.select_related('league', 'home_venue').all()
        
        # Filter by league if provided
        league_code = self.request.query_params.get('league', None)
        if league_code:
            queryset = queryset.filter(league__code=league_code)
        
        return queryset.order_by('name')


class VenueListView(generics.ListAPIView):
    """
    API endpoint to list all venues, optionally filtered by league.
    GET /api/gamification/venues/
    GET /api/gamification/venues/?league=<league_code>
    """
    serializer_class = VenueSerializer
    permission_classes = [IsStaff]
    
    def get_queryset(self):
        queryset = Venue.objects.select_related('league').prefetch_related('home_team').all()
        
        # Filter by league if provided
        league_code = self.request.query_params.get('league', None)
        if league_code:
            queryset = queryset.filter(league__code=league_code)
        
        return queryset.order_by('name')


class PredictionViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing user predictions.
    Users can submit, view, and update their predictions.
    """
    serializer_class = PredictionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """Return predictions for the current user"""
        return Prediction.objects.filter(user=self.request.user).select_related(
            'game', 'game__league', 'game__game_week'
        )

    def list(self, request, *args, **kwargs):
        """
        Get all predictions for the current user.
        Returns predictions with game details, deadlines, and completion status.
        """
        try:
            user_id = request.user.id
            logger.info(f"Fetching predictions list for user {user_id}")
            # Get query parameters for filtering
            game_week_id = request.query_params.get('game_week_id')
            completed_only = request.query_params.get('completed', '').lower() == 'true'
            pending_only = request.query_params.get('pending', '').lower() == 'true'

            queryset = self.get_queryset()

            # Apply filters
            if game_week_id:
                queryset = queryset.filter(game__game_week_id=game_week_id)

            if completed_only:
                queryset = queryset.filter(game__is_completed=True)
            elif pending_only:
                queryset = queryset.filter(game__is_completed=False)

            # Order by most recent first
            queryset = queryset.order_by('-submitted_at')

            serializer = self.get_serializer(queryset, many=True)

            # Add summary statistics
            total_predictions = queryset.count()
            completed_predictions = queryset.filter(game__is_completed=True).count()
            correct_predictions = queryset.filter(is_correct=True).count()
            pending_predictions = queryset.filter(game__is_completed=False).count()

            logger.info(
                f"Successfully retrieved {total_predictions} predictions for user {user_id} "
                f"(Completed: {completed_predictions}, Correct: {correct_predictions}, Pending: {pending_predictions})"
            )

            return Response({
                'count': total_predictions,
                'summary': {
                    'total': total_predictions,
                    'completed': completed_predictions,
                    'correct': correct_predictions,
                    'pending': pending_predictions,
                    'accuracy': round((correct_predictions / completed_predictions * 100), 2) if completed_predictions > 0 else 0
                },
                'predictions': serializer.data
            })
        except Exception as e:
            logger.error(
                f"Error fetching predictions for user {request.user.id}: {str(e)}\n"
                f"Traceback: {traceback.format_exc()}"
            )
            return Response(
                {
                    'error': 'Failed to fetch predictions',
                    'error_code': 'FETCH_FAILED',
                    'details': str(e) if request.user.is_staff else None
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['post'])
    def submit(self, request):
        """
        Submit predictions for all 15 games in a game week.
        Validates all 15 predictions are submitted and deadline hasn't passed.
        """
        user_id = request.user.id
        game_week_id = request.data.get('game_week_id')
        now = timezone.now()

        logger.info(
            f"Prediction submission attempt - User: {user_id}, "
            f"Game Week: {game_week_id}, Timestamp: {now}"
        )

        if not game_week_id:
            logger.warning(f"Prediction submission failed - User: {user_id}, Error: Missing game_week_id")
            return Response(
                {
                    'error': 'game_week_id is required.',
                    'error_code': 'MISSING_GAME_WEEK_ID'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate with PredictionSubmitSerializer
        serializer = PredictionSubmitSerializer(
            data=request.data,
            context={'request': request, 'game_week_id': game_week_id}
        )

        if not serializer.is_valid():
            logger.warning(
                f"Prediction submission validation failed - User: {user_id}, "
                f"Game Week: {game_week_id}, Errors: {serializer.errors}"
            )
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        validated_data = serializer.validated_data
        game_week = validated_data['game_week']
        predictions_data = validated_data['predictions']

        logger.info(
            f"Prediction submission validated - User: {user_id}, "
            f"Game Week: {game_week.id}, Predictions count: {len(predictions_data)}"
        )

        # Check if user already submitted predictions for this game week
        existing_predictions = Prediction.objects.filter(
            user=request.user,
            game__game_week=game_week
        )

        if existing_predictions.exists():
            logger.warning(
                f"Prediction submission failed - User: {user_id}, "
                f"Game Week: {game_week.id}, Error: PREDICTIONS_EXIST, "
                f"Existing count: {existing_predictions.count()}"
            )
            return Response(
                {
                    'error': 'Predictions already submitted for this game week. Use update endpoint to modify individual predictions.',
                    'error_code': 'PREDICTIONS_ALREADY_EXIST',
                    'existing_count': existing_predictions.count()
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            # Create predictions using bulk_create for better performance
            predictions_to_create = []
            # Convert game_ids to integers to ensure proper lookup
            game_ids = [int(pred_data['game_id']) for pred_data in predictions_data]

            # Fetch all games at once to avoid N+1 queries
            games_dict = {game.id: game for game in Game.objects.filter(id__in=game_ids)}

            for pred_data in predictions_data:
                game_id = int(pred_data['game_id'])
                game = games_dict.get(game_id)

                if not game:
                    logger.error(
                        f"Prediction submission error - User: {user_id}, "
                        f"Game Week: {game_week.id}, Error: Game {game_id} not found"
                    )
                    return Response(
                        {
                            'error': f'Game with ID {game_id} not found.',
                            'error_code': 'GAME_NOT_FOUND'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                predictions_to_create.append(
                    Prediction(
                        user=request.user,
                        game=game,
                        predicted_result=pred_data['predicted_result']
                    )
                )

            # Use bulk_create with ignore_conflicts to handle race conditions
            created_predictions = Prediction.objects.bulk_create(
                predictions_to_create,
                ignore_conflicts=False
            )

            logger.info(
                f"Prediction submission successful - User: {user_id}, "
                f"Game Week: {game_week.id}, Created: {len(created_predictions)} predictions"
            )

            # Fetch the created predictions with related data for response
            final_predictions = Prediction.objects.filter(
                user=request.user,
                game__game_week=game_week
            ).select_related('game', 'game__league', 'game__game_week')

            # Return created predictions
            response_serializer = PredictionSerializer(final_predictions, many=True)
            return Response(
                {
                    'message': 'Predictions submitted successfully.',
                    'count': len(final_predictions),
                    'game_week': {
                        'id': game_week.id,
                        'week_number': game_week.week_number,
                        'season': game_week.season,
                        'prediction_deadline': game_week.prediction_deadline
                    },
                    'predictions': response_serializer.data
                },
                status=status.HTTP_201_CREATED
            )
        except Exception as e:
            logger.error(
                f"Prediction submission error - User: {user_id}, "
                f"Game Week: {game_week.id}, Error: {str(e)}\n"
                f"Traceback: {traceback.format_exc()}"
            )
            return Response(
                {
                    'error': 'Failed to submit predictions. Please try again.',
                    'error_code': 'SUBMISSION_FAILED',
                    'details': str(e) if request.user.is_staff else None
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['post'])
    def bulk(self, request):
        """
        Submit or update multiple predictions at once (for mini-leagues).
        Allows submitting predictions for any set of games, not just full game weeks.
        Creates new predictions or updates existing ones.
        
        Supports mini-league filtering via mini_league_id parameter.
        When mini_league_id is provided, validates predictions against selected games.
        """
        from gamification.models import MiniLeague, MiniLeagueGameWeek, MiniLeagueGameWeekGame, MiniLeagueMembership
        
        user_id = request.user.id
        predictions_data = request.data.get('predictions', [])
        mini_league_id = request.data.get('mini_league_id')
        game_week_id = request.data.get('game_week_id')
        now = timezone.now()

        logger.info(
            f"Bulk prediction submission - User: {user_id}, "
            f"Count: {len(predictions_data)}, Mini-League: {mini_league_id}, "
            f"Game Week: {game_week_id}, Timestamp: {now}"
        )

        if not predictions_data:
            return Response(
                {
                    'error': 'predictions list is required.',
                    'error_code': 'MISSING_PREDICTIONS'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if not isinstance(predictions_data, list):
            return Response(
                {
                    'error': 'predictions must be a list.',
                    'error_code': 'INVALID_FORMAT'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate mini-league context if provided
        selected_game_ids = None
        if mini_league_id:
            try:
                mini_league = MiniLeague.objects.get(id=mini_league_id)
            except MiniLeague.DoesNotExist:
                return Response(
                    {
                        'error': 'Mini-league not found.',
                        'error_code': 'MINI_LEAGUE_NOT_FOUND'
                    },
                    status=status.HTTP_404_NOT_FOUND
                )
            
            # Check membership
            if not MiniLeagueMembership.objects.filter(user=request.user, league=mini_league).exists():
                return Response(
                    {
                        'error': 'You are not a member of this mini-league.',
                        'error_code': 'NOT_MEMBER'
                    },
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Check if game week is provided
            if not game_week_id:
                return Response(
                    {
                        'error': 'game_week_id is required for mini-league predictions.',
                        'error_code': 'MISSING_GAME_WEEK_ID'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Check if creator has selected games for this game week
            try:
                game_week_selection = MiniLeagueGameWeek.objects.get(
                    mini_league=mini_league,
                    game_week_id=game_week_id
                )
            except MiniLeagueGameWeek.DoesNotExist:
                return Response(
                    {
                        'error': 'The league creator has not selected games for this game week yet.',
                        'error_code': 'GAMES_NOT_SELECTED',
                        'message': 'Please wait for the league creator to select games for this game week.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Get selected games for validation
            selected_game_ids = set(
                MiniLeagueGameWeekGame.objects.filter(
                    mini_league_game_week=game_week_selection
                ).values_list('game_id', flat=True)
            )
            
            if not selected_game_ids:
                return Response(
                    {
                        'error': 'No games have been selected for this game week in this mini-league.',
                        'error_code': 'NO_GAMES_SELECTED'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            logger.info(
                f"Mini-league validation passed - User: {user_id}, "
                f"League: {mini_league_id}, Selected games: {len(selected_game_ids)}"
            )

        try:
            created_count = 0
            updated_count = 0
            errors = []

            for pred_data in predictions_data:
                game_id = pred_data.get('game_id')
                predicted_result = pred_data.get('predicted_result')

                # Validate data
                if not game_id or not predicted_result:
                    errors.append({
                        'game_id': game_id,
                        'error': 'Both game_id and predicted_result are required'
                    })
                    continue

                if predicted_result not in ['1', 'X', '2']:
                    errors.append({
                        'game_id': game_id,
                        'error': f"Invalid predicted_result: {predicted_result}"
                    })
                    continue
                
                # Validate game is in mini-league selection if applicable
                if selected_game_ids is not None:
                    try:
                        game_id_int = int(game_id)
                    except (ValueError, TypeError):
                        errors.append({
                            'game_id': game_id,
                            'error': 'Invalid game_id format'
                        })
                        continue
                    
                    if game_id_int not in selected_game_ids:
                        errors.append({
                            'game_id': game_id,
                            'error': 'Game is not selected for this mini-league game week'
                        })
                        continue

                try:
                    game = Game.objects.select_related('game_week').get(id=game_id)
                except Game.DoesNotExist:
                    errors.append({
                        'game_id': game_id,
                        'error': 'Game not found'
                    })
                    continue

                # Check if game has started
                if now >= game.kickoff_time:
                    errors.append({
                        'game_id': game_id,
                        'error': 'Cannot predict after kickoff'
                    })
                    continue

                # Check if game is completed
                if game.is_completed:
                    errors.append({
                        'game_id': game_id,
                        'error': 'Game is already completed'
                    })
                    continue

                # Create or update prediction
                prediction, created = Prediction.objects.update_or_create(
                    user=request.user,
                    game=game,
                    defaults={'predicted_result': predicted_result}
                )

                if created:
                    created_count += 1
                else:
                    updated_count += 1

            # Fetch all predictions for response
            game_ids = [p.get('game_id') for p in predictions_data if p.get('game_id')]
            final_predictions = Prediction.objects.filter(
                user=request.user,
                game_id__in=game_ids
            ).select_related('game', 'game__league', 'game__game_week')

            serializer = PredictionSerializer(final_predictions, many=True)

            logger.info(
                f"Bulk prediction complete - User: {user_id}, "
                f"Created: {created_count}, Updated: {updated_count}, Errors: {len(errors)}"
            )

            response_data = {
                'message': 'Predictions processed successfully',
                'created': created_count,
                'updated': updated_count,
                'total': created_count + updated_count,
                'predictions': serializer.data
            }

            if errors:
                response_data['errors'] = errors

            return Response(response_data, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(
                f"Bulk prediction error - User: {user_id}, "
                f"Error: {str(e)}\n"
                f"Traceback: {traceback.format_exc()}"
            )
            return Response(
                {
                    'error': 'Failed to process predictions',
                    'error_code': 'BULK_FAILED',
                    'details': str(e) if request.user.is_staff else None
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def update(self, request, pk=None):
        """
        Update a single prediction before the deadline.
        Supports both PUT and PATCH methods.
        """
        user_id = request.user.id
        predicted_result = request.data.get('predicted_result')
        now = timezone.now()

        logger.info(
            f"Prediction update attempt - User: {user_id}, "
            f"Prediction ID: {pk}, New value: {predicted_result}, Timestamp: {now}"
        )

        # Validate predicted_result is provided
        if not predicted_result:
            logger.warning(
                f"Prediction update failed - User: {user_id}, "
                f"Prediction ID: {pk}, Error: MISSING_PREDICTED_RESULT"
            )
            return Response(
                {
                    'error': 'predicted_result is required.',
                    'error_code': 'MISSING_PREDICTED_RESULT'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate predicted_result value
        if predicted_result not in ['1', 'X', '2']:
            logger.warning(
                f"Prediction update failed - User: {user_id}, "
                f"Prediction ID: {pk}, Error: INVALID_PREDICTION_VALUE, "
                f"Value: {predicted_result}"
            )
            return Response(
                {
                    'error': "predicted_result must be '1' (home win), 'X' (draw), or '2' (away win).",
                    'error_code': 'INVALID_PREDICTION_VALUE',
                    'provided_value': predicted_result
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            prediction = Prediction.objects.select_related(
                'game',
                'game__game_week',
                'game__league'
            ).get(pk=pk, user=request.user)
        except Prediction.DoesNotExist:
            logger.warning(
                f"Prediction update failed - User: {user_id}, "
                f"Prediction ID: {pk}, Error: PREDICTION_NOT_FOUND"
            )
            return Response(
                {
                    'error': 'Prediction not found or does not belong to you.',
                    'error_code': 'PREDICTION_NOT_FOUND'
                },
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if game is already completed
        if prediction.game.is_completed:
            logger.warning(
                f"Prediction update failed - User: {user_id}, "
                f"Prediction ID: {pk}, Error: GAME_COMPLETED, "
                f"Game: {prediction.game.id}"
            )
            return Response(
                {
                    'error': 'Cannot update prediction for a completed game.',
                    'error_code': 'GAME_COMPLETED',
                    'game': {
                        'id': prediction.game.id,
                        'home_team': prediction.game.home_team.name,
                        'away_team': prediction.game.away_team.name,
                        'result': prediction.game.result
                    }
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if deadline has passed
        deadline = prediction.game.game_week.prediction_deadline
        if now > deadline:
            time_passed = now - deadline
            hours_passed = int(time_passed.total_seconds() / 3600)
            minutes_passed = int((time_passed.total_seconds() % 3600) / 60)

            logger.warning(
                f"Prediction update failed - User: {user_id}, "
                f"Prediction ID: {pk}, Error: DEADLINE_PASSED, "
                f"Deadline: {deadline}"
            )
            return Response(
                {
                    'error': f'Prediction deadline has passed. Deadline was {deadline.strftime("%Y-%m-%d %H:%M %Z")}.',
                    'error_code': 'DEADLINE_PASSED',
                    'deadline': deadline,
                    'current_time': now,
                    'time_passed': f'{hours_passed} hours and {minutes_passed} minutes ago'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if game has started (additional safety check)
        if now >= prediction.game.kickoff_time:
            time_since_kickoff = now - prediction.game.kickoff_time
            minutes_since = int(time_since_kickoff.total_seconds() / 60)

            logger.warning(
                f"Prediction update failed - User: {user_id}, "
                f"Prediction ID: {pk}, Error: GAME_STARTED, "
                f"Kickoff: {prediction.game.kickoff_time}"
            )
            return Response(
                {
                    'error': f'Cannot update prediction after game has started. Kickoff was {prediction.game.kickoff_time.strftime("%Y-%m-%d %H:%M %Z")}.',
                    'error_code': 'GAME_STARTED',
                    'kickoff_time': prediction.game.kickoff_time,
                    'current_time': now,
                    'minutes_since_kickoff': minutes_since
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            old_value = prediction.predicted_result

            # Only update if value actually changed
            if old_value == predicted_result:
                logger.info(
                    f"Prediction update skipped - User: {user_id}, "
                    f"Prediction ID: {pk}, Value unchanged: {predicted_result}"
                )
                serializer = self.get_serializer(prediction)
                return Response({
                    'message': 'Prediction unchanged.',
                    'prediction': serializer.data
                })

            prediction.predicted_result = predicted_result
            prediction.save(update_fields=['predicted_result', 'updated_at'])

            logger.info(
                f"Prediction update successful - User: {user_id}, "
                f"Prediction ID: {pk}, Old value: {old_value}, New value: {predicted_result}, "
                f"Game: {prediction.game.id} ({prediction.game.home_team} vs {prediction.game.away_team})"
            )

            serializer = self.get_serializer(prediction)
            return Response({
                'message': 'Prediction updated successfully.',
                'old_value': old_value,
                'new_value': predicted_result,
                'prediction': serializer.data
            })
        except Exception as e:
            logger.error(
                f"Prediction update error - User: {user_id}, "
                f"Prediction ID: {pk}, Error: {str(e)}\n"
                f"Traceback: {traceback.format_exc()}"
            )
            return Response(
                {
                    'error': 'Failed to update prediction. Please try again.',
                    'error_code': 'UPDATE_FAILED',
                    'details': str(e) if request.user.is_staff else None
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def partial_update(self, request, pk=None):
        """
        Partial update (PATCH) - delegates to update method.
        """
        return self.update(request, pk)

    def retrieve(self, request, pk=None):
        """
        Get a single prediction with full details including game information.
        """
        user_id = request.user.id

        logger.info(f"Fetching prediction detail - User: {user_id}, Prediction ID: {pk}")

        try:
            prediction = Prediction.objects.select_related(
                'game',
                'game__league',
                'game__game_week'
            ).get(pk=pk, user=request.user)
        except Prediction.DoesNotExist:
            logger.warning(
                f"Prediction fetch failed - User: {user_id}, "
                f"Prediction ID: {pk}, Error: PREDICTION_NOT_FOUND"
            )
            return Response(
                {
                    'error': 'Prediction not found or does not belong to you.',
                    'error_code': 'PREDICTION_NOT_FOUND'
                },
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            now = timezone.now()
            deadline = prediction.game.game_week.prediction_deadline
            deadline_passed = now > deadline
            game_started = now >= prediction.game.kickoff_time

            serializer = self.get_serializer(prediction)

            # Add additional context
            response_data = {
                'prediction': serializer.data,
                'can_edit': not deadline_passed and not game_started and not prediction.game.is_completed,
                'deadline_info': {
                    'deadline': deadline,
                    'deadline_passed': deadline_passed,
                    'game_started': game_started
                }
            }

            logger.info(
                f"Prediction fetched successfully - User: {user_id}, "
                f"Prediction ID: {pk}, Game: {prediction.game.id}"
            )

            return Response(response_data)
        except Exception as e:
            logger.error(
                f"Prediction fetch error - User: {user_id}, "
                f"Prediction ID: {pk}, Error: {str(e)}\n"
                f"Traceback: {traceback.format_exc()}"
            )
            return Response(
                {
                    'error': 'Failed to fetch prediction',
                    'error_code': 'FETCH_FAILED',
                    'details': str(e) if request.user.is_staff else None
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'], url_path='gameweek/(?P<gameweek_id>[^/.]+)')
    def gameweek_predictions(self, request, gameweek_id=None):
        """
        Get user's predictions for a specific game week.
        Includes game details, deadline information, and completion status.
        """
        user_id = request.user.id
        now = timezone.now()

        logger.info(f"Fetching game week predictions - User: {user_id}, Game Week: {gameweek_id}")

        try:
            game_week = GameWeek.objects.get(id=gameweek_id)
        except GameWeek.DoesNotExist:
            logger.warning(
                f"Game week predictions fetch failed - User: {user_id}, "
                f"Game Week: {gameweek_id}, Error: GAMEWEEK_NOT_FOUND"
            )
            return Response(
                {
                    'error': 'Game week not found.',
                    'error_code': 'GAME_WEEK_NOT_FOUND'
                },
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            # Get all games for this game week
            all_games = game_week.games.all().select_related('league').order_by('kickoff_time')

            # Get user's predictions for this game week
            predictions = Prediction.objects.filter(
                user=request.user,
                game__game_week=game_week
            ).select_related('game', 'game__league')

            # Create a map of game_id to prediction
            predictions_map = {pred.game.id: pred for pred in predictions}

            # Build response with all games and their prediction status
            games_with_predictions = []
            for game in all_games:
                prediction = predictions_map.get(game.id)

                game_data = {
                    'game': {
                        'id': game.id,
                        'home_team': game.home_team.name,
                        'away_team': game.away_team.name,
                        'league': {
                            'id': game.league.id,
                            'code': game.league.code,
                            'name': game.league.name
                        },
                        'kickoff_time': game.kickoff_time,
                        'is_completed': game.is_completed,
                        'home_score': game.home_score if game.is_completed else None,
                        'away_score': game.away_score if game.is_completed else None,
                        'result': game.result if game.is_completed else None
                    },
                    'prediction': None,
                    'has_prediction': False
                }

                if prediction:
                    game_data['has_prediction'] = True
                    game_data['prediction'] = {
                        'id': prediction.id,
                        'predicted_result': prediction.predicted_result,
                        'points_earned': prediction.points_earned,
                        'is_correct': prediction.is_correct if game.is_completed else None,
                        'submitted_at': prediction.submitted_at,
                        'updated_at': prediction.updated_at
                    }

                games_with_predictions.append(game_data)

            # Calculate statistics
            total_games = all_games.count()
            predictions_made = len(predictions_map)
            completed_games = all_games.filter(is_completed=True).count()
            correct_predictions = predictions.filter(is_correct=True).count()

            # Check if deadline has passed
            deadline_passed = now > game_week.prediction_deadline
            time_until_deadline = None
            time_since_deadline = None

            if not deadline_passed:
                time_diff = game_week.prediction_deadline - now
                hours = int(time_diff.total_seconds() / 3600)
                minutes = int((time_diff.total_seconds() % 3600) / 60)
                time_until_deadline = f'{hours} hours and {minutes} minutes'
            else:
                time_diff = now - game_week.prediction_deadline
                hours = int(time_diff.total_seconds() / 3600)
                minutes = int((time_diff.total_seconds() % 3600) / 60)
                time_since_deadline = f'{hours} hours and {minutes} minutes ago'

            logger.info(
                f"Game week predictions fetched successfully - User: {user_id}, "
                f"Game Week: {gameweek_id}, Predictions: {predictions_made}/{total_games}"
            )

            return Response({
                'game_week': {
                    'id': game_week.id,
                    'week_number': game_week.week_number,
                    'season': game_week.season,
                    'is_published': game_week.is_published,
                    'is_completed': game_week.is_completed,
                    'prediction_deadline': game_week.prediction_deadline,
                    'deadline_passed': deadline_passed,
                    'time_until_deadline': time_until_deadline,
                    'time_since_deadline': time_since_deadline,
                    'can_submit': not deadline_passed and game_week.is_published,
                    'can_edit': not deadline_passed and game_week.is_published
                },
                'statistics': {
                    'total_games': total_games,
                    'predictions_made': predictions_made,
                    'predictions_remaining': total_games - predictions_made,
                    'completed_games': completed_games,
                    'correct_predictions': correct_predictions,
                    'accuracy': round((correct_predictions / completed_games * 100), 2) if completed_games > 0 else 0,
                    'is_complete_submission': predictions_made == total_games
                },
                'games': games_with_predictions
            })
        except Exception as e:
            logger.error(
                f"Game week predictions fetch error - User: {user_id}, "
                f"Game Week: {gameweek_id}, Error: {str(e)}\n"
                f"Traceback: {traceback.format_exc()}"
            )
            return Response(
                {'error': 'Failed to fetch predictions'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'], url_path='available-games')
    def available_games(self, request):
        """
        Get available games for prediction, optionally filtered by mini-league selection.
        
        Query Parameters:
        - game_week_id: Required - ID of the game week
        - mini_league_id: Optional - ID of mini-league to filter games
        
        Returns:
        - List of games available for prediction
        - For mini-leagues: only games selected by creator
        - For regular: all 15 selected games in game week
        """
        from gamification.models import MiniLeague, MiniLeagueGameWeek, MiniLeagueGameWeekGame, MiniLeagueMembership
        
        user_id = request.user.id
        game_week_id = request.query_params.get('game_week_id')
        mini_league_id = request.query_params.get('mini_league_id')
        
        logger.info(
            f"Available games request - User: {user_id}, "
            f"Game Week: {game_week_id}, Mini-League: {mini_league_id}"
        )
        
        if not game_week_id:
            return Response(
                {
                    'error': 'game_week_id is required.',
                    'error_code': 'MISSING_GAME_WEEK_ID'
                },
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            game_week = GameWeek.objects.get(id=game_week_id, is_published=True)
        except GameWeek.DoesNotExist:
            return Response(
                {
                    'error': 'Game week not found or not published.',
                    'error_code': 'GAME_WEEK_NOT_FOUND'
                },
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Handle mini-league filtering
        if mini_league_id:
            try:
                mini_league = MiniLeague.objects.get(id=mini_league_id)
            except MiniLeague.DoesNotExist:
                return Response(
                    {
                        'error': 'Mini-league not found.',
                        'error_code': 'MINI_LEAGUE_NOT_FOUND'
                    },
                    status=status.HTTP_404_NOT_FOUND
                )
            
            # Check membership
            if not MiniLeagueMembership.objects.filter(user=request.user, league=mini_league).exists():
                return Response(
                    {
                        'error': 'You are not a member of this mini-league.',
                        'error_code': 'NOT_MEMBER'
                    },
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Check if creator has selected games
            try:
                game_week_selection = MiniLeagueGameWeek.objects.get(
                    mini_league=mini_league,
                    game_week=game_week
                )
            except MiniLeagueGameWeek.DoesNotExist:
                return Response(
                    {
                        'error': 'The league creator has not selected games for this game week yet.',
                        'error_code': 'GAMES_NOT_SELECTED',
                        'message': 'Please wait for the league creator to select games for this game week.',
                        'games': [],
                        'count': 0
                    },
                    status=status.HTTP_200_OK
                )
            
            # Get selected game IDs
            selected_game_ids = MiniLeagueGameWeekGame.objects.filter(
                mini_league_game_week=game_week_selection
            ).values_list('game_id', flat=True)
            
            # Fetch games
            games = Game.objects.filter(
                id__in=selected_game_ids,
                game_week=game_week
            ).select_related('league', 'game_week').order_by('kickoff_time')
            
            context_info = {
                'mini_league': {
                    'id': mini_league.id,
                    'name': mini_league.name,
                    'code': mini_league.code
                },
                'selection_info': {
                    'selected_at': game_week_selection.selected_at,
                    'is_locked': game_week_selection.is_locked
                }
            }
        else:
            # Regular game week - get all selected games
            games = Game.objects.filter(
                game_week=game_week,
                is_selected_for_prediction=True
            ).select_related('league', 'game_week').order_by('kickoff_time')
            
            context_info = {}
        
        # Serialize games
        from gamification.serializers import GameSerializer
        serializer = GameSerializer(games, many=True)
        
        # Get user's existing predictions for these games
        existing_predictions = Prediction.objects.filter(
            user=request.user,
            game__in=games
        ).values_list('game_id', 'predicted_result')
        
        predictions_dict = dict(existing_predictions)
        
        # Add prediction info to each game
        games_data = serializer.data
        for game_data in games_data:
            game_id = game_data['id']
            if game_id in predictions_dict:
                game_data['user_prediction'] = predictions_dict[game_id]
                game_data['has_prediction'] = True
            else:
                game_data['user_prediction'] = None
                game_data['has_prediction'] = False
        
        logger.info(
            f"Available games retrieved - User: {user_id}, "
            f"Game Week: {game_week_id}, Mini-League: {mini_league_id}, "
            f"Count: {len(games_data)}"
        )
        
        return Response({
            'game_week': {
                'id': game_week.id,
                'week_number': game_week.week_number,
                'season': game_week.season,
                'prediction_deadline': game_week.prediction_deadline,
                'is_published': game_week.is_published
            },
            'games': games_data,
            'count': len(games_data),
            **context_info
        })


class LeaderboardViewSet(viewsets.ViewSet):
    """
    ViewSet for leaderboard endpoints.
    Provides global and league-specific leaderboards with Redis caching.
    """
    permission_classes = [AllowReadOnly]

    def get_permissions(self):
        """Allow staff to force refresh cache, allow read-only for unauthenticated"""
        if self.action in ['invalidate_cache']:
            return [IsStaff()]
        return [AllowReadOnly()]

    @action(detail=False, methods=['get'])
    def global_leaderboard(self, request):
        """
        Get global leaderboard ranked by Total Cumulative Score.
        Returns top 100 users with rank, username, profile picture, badge, and total points.
        Includes current user's rank if not in top 100 (authenticated users only).

        Query Parameters:
            - refresh: Set to 'true' to bypass cache (staff only)
            - limit: Number of users to return (default: 100)
        """
        from .services import LeaderboardService

        # Check for refresh parameter (staff only)
        refresh = request.query_params.get('refresh', 'false').lower() == 'true'
        if refresh and (not request.user.is_authenticated or not request.user.is_staff):
            return Response(
                {'error': 'Only staff can force cache refresh.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Get limit parameter
        try:
            limit = int(request.query_params.get('limit', 100))
            if limit < 1 or limit > 200:
                limit = 100
        except (ValueError, TypeError):
            limit = 100

        # Get leaderboard data using service (with or without cache)
        use_cache = not refresh
        leaderboard_data = LeaderboardService.get_global_leaderboard(
            limit=limit,
            use_cache=use_cache
        )

        response_data = {
            'leaderboard': leaderboard_data,
            'current_user_rank': None,
            'cached': use_cache
        }

        # If user is authenticated, check if they're in top results and get their rank
        if request.user.is_authenticated:
            current_user = request.user
            current_user_in_top = any(entry['user_id'] == current_user.id for entry in leaderboard_data)

            # If current user not in top results, calculate their rank
            if not current_user_in_top:
                try:
                    current_user_rank = LeaderboardService.get_user_rank(
                        user_id=current_user.id,
                        leaderboard_type='global'
                    )
                    response_data['current_user_rank'] = current_user_rank
                except Exception as e:
                    # Log error but don't fail the request
                    print(f"Error getting user rank: {e}")

        return Response(response_data)

    @action(detail=False, methods=['get'], url_path='league/(?P<league_code>[^/.]+)')
    def league_leaderboard(self, request, league_code=None):
        """
        Get league-specific leaderboard.
        Returns top 100 users ranked by points earned from that league's games.
        Includes current user's rank if not in top 100 (authenticated users only).

        Query Parameters:
            - refresh: Set to 'true' to bypass cache (staff only)
            - limit: Number of users to return (default: 100)
        """
        from .services import LeaderboardService

        # Check for refresh parameter (staff only)
        refresh = request.query_params.get('refresh', 'false').lower() == 'true'
        if refresh and (not request.user.is_authenticated or not request.user.is_staff):
            return Response(
                {'error': 'Only staff can force cache refresh.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Get limit parameter
        try:
            limit = int(request.query_params.get('limit', 100))
            if limit < 1 or limit > 200:
                limit = 100
        except (ValueError, TypeError):
            limit = 100

        # Get leaderboard data using service (with or without cache)
        use_cache = not refresh
        try:
            result = LeaderboardService.get_league_leaderboard(
                league_code=league_code,
                limit=limit,
                use_cache=use_cache
            )
        except ValueError as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_404_NOT_FOUND
            )

        leaderboard_data = result['leaderboard']
        league_info = result['league']

        response_data = {
            'league': league_info,
            'leaderboard': leaderboard_data,
            'current_user_rank': None,
            'cached': use_cache
        }

        # If user is authenticated, check if they're in top results and get their rank
        if request.user.is_authenticated:
            current_user = request.user
            current_user_in_top = any(entry['user_id'] == current_user.id for entry in leaderboard_data)

            # If current user not in top results, calculate their rank
            if not current_user_in_top:
                try:
                    current_user_rank = LeaderboardService.get_user_rank(
                        user_id=current_user.id,
                        leaderboard_type='league',
                        league_code=league_code
                    )
                    if current_user_rank:
                        response_data['current_user_rank'] = current_user_rank
                except Exception as e:
                    # Log error but don't fail the request
                    print(f"Error getting user rank: {e}")

        return Response(response_data)

    @action(detail=False, methods=['post'], permission_classes=[IsStaff])
    def invalidate_cache(self, request):
        """
        Invalidate leaderboard caches (staff only).
        Can invalidate all caches or specific league caches.

        Request Body:
            - scope: 'all', 'global', or 'league'
            - league_code: Required if scope is 'league'
        """
        from .services import LeaderboardService

        scope = request.data.get('scope', 'all')

        if scope == 'all':
            result = LeaderboardService.invalidate_leaderboard_cache()
        elif scope == 'global':
            result = LeaderboardService.invalidate_global_cache()
        elif scope == 'league':
            league_code = request.data.get('league_code')
            if not league_code:
                return Response(
                    {'error': 'league_code is required when scope is "league"'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            result = LeaderboardService.invalidate_league_cache(league_code)
        else:
            return Response(
                {'error': 'Invalid scope. Must be "all", "global", or "league"'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if result['success']:
            return Response({
                'message': 'Cache invalidated successfully',
                'invalidated_keys': result['invalidated_keys']
            })
        else:
            return Response(
                {'error': result.get('error', 'Unknown error')},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )



class UserStatsViewSet(viewsets.ViewSet):
    """
    ViewSet for user statistics.
    Provides detailed statistics for a user including scores, badges, and prediction history.
    """
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get'], url_path='(?P<user_id>[^/.]+)')
    def user_stats(self, request, user_id=None):
        """
        Get comprehensive statistics for a user.
        Returns Total Cumulative Score, current badge, badge progress,
        game week scores, and prediction history.
        """
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response(
                {'error': 'User not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Get badge progress
        from .utils import calculate_badge_progress
        badge_progress = calculate_badge_progress(user)

        # Get game week scores
        gameweek_scores = GameWeekScore.objects.filter(
            user=user
        ).select_related('game_week').order_by(
            '-game_week__season', '-game_week__week_number'
        )[:10]  # Last 10 game weeks

        gameweek_scores_data = []
        for gw_score in gameweek_scores:
            gameweek_scores_data.append({
                'game_week_id': gw_score.game_week.id,
                'week_number': gw_score.game_week.week_number,
                'season': gw_score.game_week.season,
                'total_points': gw_score.total_points,
                'correct_predictions': gw_score.correct_predictions,
                'calculated_at': gw_score.calculated_at
            })

        # Get league scores
        league_scores = LeagueScore.objects.filter(
            user=user
        ).select_related('league').order_by('-total_points')

        league_scores_data = []
        for league_score in league_scores:
            league_scores_data.append({
                'league_code': league_score.league.code,
                'league_name': league_score.league.name,
                'total_points': league_score.total_points
            })

        # Get recent predictions
        recent_predictions = Prediction.objects.filter(
            user=user
        ).select_related(
            'game', 'game__league', 'game__game_week'
        ).order_by('-submitted_at')[:20]  # Last 20 predictions

        predictions_data = []
        for prediction in recent_predictions:
            predictions_data.append({
                'id': prediction.id,
                'game': {
                    'id': prediction.game.id,
                    'home_team': prediction.game.home_team.name,
                    'away_team': prediction.game.away_team.name,
                    'league': prediction.game.league.code,
                    'kickoff_time': prediction.game.kickoff_time,
                    'result': prediction.game.result
                },
                'predicted_result': prediction.predicted_result,
                'points_earned': prediction.points_earned,
                'is_correct': prediction.is_correct,
                'submitted_at': prediction.submitted_at
            })

        # Calculate overall statistics
        total_predictions = Prediction.objects.filter(user=user).count()
        correct_predictions = Prediction.objects.filter(user=user, is_correct=True).count()
        accuracy = (correct_predictions / total_predictions * 100) if total_predictions > 0 else 0

        response_data = {
            'user': {
                'id': user.id,
                'username': user.username,
                'profile_picture': user.profile_picture.url if user.profile_picture else None
            },
            'total_cumulative_score': user.total_cumulative_score,
            'current_badge': user.current_badge,
            'badge_progress': badge_progress,
            'statistics': {
                'total_predictions': total_predictions,
                'correct_predictions': correct_predictions,
                'accuracy_percentage': round(accuracy, 2)
            },
            'gameweek_scores': gameweek_scores_data,
            'league_scores': league_scores_data,
            'recent_predictions': predictions_data
        }

        return Response(response_data)

    @action(detail=False, methods=['get'], url_path='gameweek-results/(?P<gameweek_id>[^/.]+)')
    def gameweek_results(self, request, gameweek_id=None):
        """
        Get detailed results for a specific game week for the current user.
        Returns all 15 games with predictions, results, and points earned.
        Also includes summary statistics and league breakdown.
        """
        try:
            game_week = GameWeek.objects.get(id=gameweek_id)
        except GameWeek.DoesNotExist:
            return Response(
                {'error': 'Game week not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if game week is completed
        if not game_week.is_completed:
            return Response(
                {'error': 'Game week is not yet completed.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = request.user

        # Get all games for this game week
        games = game_week.games.all().select_related('league').order_by('kickoff_time')

        # Get user's predictions for this game week
        predictions = Prediction.objects.filter(
            user=user,
            game__game_week=game_week
        ).select_related('game', 'game__league')

        # Create a mapping of game_id to prediction
        predictions_map = {pred.game.id: pred for pred in predictions}

        # Build results data
        results_data = []
        for game in games:
            prediction = predictions_map.get(game.id)

            results_data.append({
                'game_id': game.id,
                'home_team': game.home_team.name,
                'away_team': game.away_team.name,
                'league_code': game.league.code,
                'home_score': game.home_score,
                'away_score': game.away_score,
                'actual_result': game.result,
                'predicted_result': prediction.predicted_result if prediction else None,
                'is_correct': prediction.is_correct if prediction else False,
                'points_earned': prediction.points_earned if prediction else 0,
            })

        # Get game week score for summary
        gw_score = None
        try:
            gw_score = GameWeekScore.objects.get(user=user, game_week=game_week)
            total_points = gw_score.total_points
            correct_predictions = gw_score.correct_predictions
        except GameWeekScore.DoesNotExist:
            total_points = 0
            correct_predictions = 0

        # Calculate league breakdown
        league_breakdown = {}
        for result in results_data:
            league_code = result['league_code']
            if league_code not in league_breakdown:
                league_breakdown[league_code] = {
                    'league_code': league_code,
                    'points': 0,
                    'correct': 0,
                    'total': 0
                }

            league_breakdown[league_code]['total'] += 1
            league_breakdown[league_code]['points'] += result['points_earned']
            if result['is_correct']:
                league_breakdown[league_code]['correct'] += 1

        # Get user's rank for this game week
        user_rank = None
        if gw_score:
            user_rank = GameWeekScore.objects.filter(
                game_week=game_week,
                total_points__gt=gw_score.total_points
            ).count() + 1

        # Build summary
        summary = {
            'week_number': game_week.week_number,
            'season': game_week.season,
            'total_points': total_points,
            'correct_predictions': correct_predictions,
            'total_predictions': len(results_data),
            'rank': user_rank,
            'league_breakdown': list(league_breakdown.values()),
            'cumulative_score_impact': total_points  # Points added to cumulative score
        }

        response_data = {
            'game_week': {
                'id': game_week.id,
                'week_number': game_week.week_number,
                'season': game_week.season,
                'start_date': game_week.start_date,
                'end_date': game_week.end_date
            },
            'results': results_data,
            'summary': summary
        }

        return Response(response_data)

    @action(detail=False, methods=['get'], url_path='completed-gameweeks')
    def completed_gameweeks(self, request):
        """
        Get list of all completed game weeks.
        Returns basic info for navigation.
        """
        game_weeks = GameWeek.objects.filter(
            is_completed=True
        ).order_by('-season', '-week_number')

        gameweeks_data = []
        for gw in game_weeks:
            gameweeks_data.append({
                'id': gw.id,
                'week_number': gw.week_number,
                'season': gw.season,
                'start_date': gw.start_date,
                'end_date': gw.end_date,
                'is_completed': gw.is_completed
            })

        return Response(gameweeks_data)



class SeasonalAchievementViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for seasonal achievements.
    Provides endpoints for viewing game week winners and monthly top 10.
    """
    serializer_class = SeasonalAchievementSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """
        Return achievements with optional filtering.
        Supports filtering by user and achievement_type.
        """
        queryset = SeasonalAchievement.objects.select_related(
            'user', 'game_week'
        ).all()

        # Filter by user if specified
        user_id = self.request.query_params.get('user_id', None)
        if user_id:
            queryset = queryset.filter(user_id=user_id)
        else:
            # Default to current user's achievements
            queryset = queryset.filter(user=self.request.user)

        # Filter by achievement type if specified
        achievement_type = self.request.query_params.get('achievement_type', None)
        if achievement_type:
            queryset = queryset.filter(achievement_type=achievement_type)

        return queryset.order_by('-awarded_at')

    def list(self, request, *args, **kwargs):
        """
        List achievements with pagination.
        GET /api/gamification/achievements/
        Query params:
        - user_id: Filter by user (optional, defaults to current user)
        - achievement_type: Filter by type (gameweek_winner or monthly_top10)
        - page: Page number for pagination
        - page_size: Number of items per page (default 20)
        """
        queryset = self.filter_queryset(self.get_queryset())

        # Pagination
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], url_path='gameweek-winners')
    def gameweek_winners(self, request):
        """
        Get recent game week winners (last 5 game weeks).
        GET /api/gamification/achievements/gameweek-winners/
        Returns winners with user profile data.
        """
        # Get the last 5 completed game weeks
        recent_gameweeks = GameWeek.objects.filter(
            is_completed=True
        ).order_by('-season', '-week_number')[:5]

        gameweek_ids = [gw.id for gw in recent_gameweeks]

        # Get all game week winner achievements for these game weeks
        winners = SeasonalAchievement.objects.filter(
            achievement_type='gameweek_winner',
            game_week_id__in=gameweek_ids
        ).select_related('user', 'game_week').order_by(
            '-game_week__season', '-game_week__week_number'
        )

        serializer = self.get_serializer(winners, many=True)
        return Response({
            'count': winners.count(),
            'winners': serializer.data
        })

    @action(detail=False, methods=['get'], url_path='monthly-top10/(?P<year>[0-9]{4})/(?P<month>[0-9]{1,2})')
    def monthly_top10(self, request, year=None, month=None):
        """
        Get monthly top 10 users for a specific month.
        GET /api/gamification/achievements/monthly-top10/{year}/{month}/
        Returns ranked list of top 10 users with their achievements.
        """
        try:
            year = int(year)
            month = int(month)
        except (ValueError, TypeError):
            return Response(
                {'error': 'Invalid year or month format.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate month
        if month < 1 or month > 12:
            return Response(
                {'error': 'Month must be between 1 and 12.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create date for the first day of the specified month
        from datetime import date
        try:
            month_date = date(year, month, 1)
        except ValueError:
            return Response(
                {'error': 'Invalid date.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Get monthly top 10 achievements for this month
        top10_achievements = SeasonalAchievement.objects.filter(
            achievement_type='monthly_top10',
            month=month_date
        ).select_related('user').order_by('rank')

        if not top10_achievements.exists():
            return Response({
                'year': year,
                'month': month,
                'month_display': month_date.strftime('%B %Y'),
                'count': 0,
                'top10': [],
                'message': 'No monthly top 10 data available for this month.'
            })

        serializer = self.get_serializer(top10_achievements, many=True)
        return Response({
            'year': year,
            'month': month,
            'month_display': month_date.strftime('%B %Y'),
            'count': top10_achievements.count(),
            'top10': serializer.data
        })

    @action(detail=False, methods=['post'], url_path='calculate-monthly', permission_classes=[IsStaff])
    def calculate_monthly(self, request):
        """
        Trigger monthly top 10 calculation for a specific month.
        POST /api/gamification/achievements/calculate-monthly/
        Body: { "year": 2024, "month": 10 }
        Requires staff permissions.
        """
        year = request.data.get('year')
        month = request.data.get('month')

        if not year or not month:
            return Response(
                {'error': 'Both year and month are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            year = int(year)
            month = int(month)
        except (ValueError, TypeError):
            return Response(
                {'error': 'Year and month must be valid integers.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate month
        if month < 1 or month > 12:
            return Response(
                {'error': 'Month must be between 1 and 12.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate year
        if year < 2000 or year > 2100:
            return Response(
                {'error': 'Year must be between 2000 and 2100.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Trigger Celery task for monthly calculation
        try:
            from .tasks import calculate_monthly_top10
            task = calculate_monthly_top10.delay(year, month)

            return Response({
                'message': f'Monthly top 10 calculation started for {month}/{year}.',
                'task_id': task.id,
                'year': year,
                'month': month
            }, status=status.HTTP_202_ACCEPTED)
        except ImportError:
            # Task not yet implemented, return appropriate message
            return Response({
                'error': 'Monthly calculation task not yet implemented.',
                'year': year,
                'month': month
            }, status=status.HTTP_501_NOT_IMPLEMENTED)



class APIConfigurationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing external API configurations.
    Admin-only access for all operations.
    """
    queryset = APIConfiguration.objects.all()
    serializer_class = APIConfigurationSerializer
    permission_classes = [IsStaff]

    def list(self, request, *args, **kwargs):
        """
        List all API configurations.
        GET /api/gamification/api-config/
        """
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def create(self, request, *args, **kwargs):
        """
        Create or update API configuration.
        POST /api/gamification/api-config/
        """
        provider = request.data.get('provider')

        if not provider:
            return Response(
                {'error': 'Provider is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if configuration already exists for this provider
        try:
            existing_config = APIConfiguration.objects.get(provider=provider)
            # Update existing configuration
            serializer = self.get_serializer(existing_config, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()

            return Response({
                'message': f'API configuration for {provider} updated successfully.',
                'config': serializer.data
            }, status=status.HTTP_200_OK)

        except APIConfiguration.DoesNotExist:
            # Create new configuration
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            serializer.save()

            return Response({
                'message': f'API configuration for {provider} created successfully.',
                'config': serializer.data
            }, status=status.HTTP_201_CREATED)

    def retrieve(self, request, pk=None):
        """
        Get a specific API configuration.
        GET /api/gamification/api-config/{id}/
        """
        try:
            config = self.get_object()
            serializer = self.get_serializer(config)
            return Response(serializer.data)
        except APIConfiguration.DoesNotExist:
            return Response(
                {'error': 'API configuration not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

    def update(self, request, pk=None):
        """
        Update an API configuration.
        PUT /api/gamification/api-config/{id}/
        """
        try:
            config = self.get_object()
            serializer = self.get_serializer(config, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()

            return Response({
                'message': 'API configuration updated successfully.',
                'config': serializer.data
            })
        except APIConfiguration.DoesNotExist:
            return Response(
                {'error': 'API configuration not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

    def destroy(self, request, pk=None):
        """
        Delete an API configuration.
        DELETE /api/gamification/api-config/{id}/
        """
        try:
            config = self.get_object()
            provider = config.get_provider_display()
            config.delete()

            return Response({
                'message': f'API configuration for {provider} deleted successfully.'
            }, status=status.HTTP_204_NO_CONTENT)
        except APIConfiguration.DoesNotExist:
            return Response(
                {'error': 'API configuration not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

    @action(detail=True, methods=['post'])
    def test_connection(self, request, pk=None):
        """
        Test API connection for a specific configuration.
        POST /api/gamification/api-config/{id}/test-connection/
        """
        try:
            config = self.get_object()

            # Try to initialize the external API service with this config
            from .external_api_service import ExternalAPIService

            service = ExternalAPIService(provider_name=config.provider)

            if not service.config:
                return Response({
                    'success': False,
                    'message': 'Failed to load API configuration.'
                }, status=status.HTTP_400_BAD_REQUEST)

            return Response({
                'success': True,
                'message': f'API configuration for {config.get_provider_display()} is valid.',
                'provider': config.provider,
                'base_url': config.base_url,
                'rate_limit': config.rate_limit_per_minute
            })

        except Exception as e:
            return Response({
                'success': False,
                'message': f'Error testing connection: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class GameFetchStatusViewSet(viewsets.ViewSet):
    """
    ViewSet for game fetch status operations.
    Provides endpoints for checking fetch status, manual result entry, and retry.
    """
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        """Staff-only for manual result entry and retry"""
        if self.action in ['manual_result', 'retry_fetch']:
            return [IsStaff()]
        return [IsAuthenticated()]

    @action(detail=True, methods=['get'], url_path='fetch-status')
    def fetch_status(self, request, pk=None):
        """
        Get fetch status for a specific game.
        GET /api/gamification/games/{id}/fetch-status/
        """
        try:
            game = Game.objects.get(id=pk)
        except Game.DoesNotExist:
            return Response(
                {'error': 'Game not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Get or create MatchResultFetch record
        result_fetch, created = MatchResultFetch.objects.get_or_create(
            game=game,
            defaults={'status': 'pending'}
        )

        serializer = MatchResultFetchSerializer(result_fetch)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], url_path='manual-result')
    def manual_result(self, request, pk=None):
        """
        Manually enter game result (admin only).
        POST /api/gamification/games/{id}/manual-result/
        """
        try:
            game = Game.objects.get(id=pk)
        except Game.DoesNotExist:
            return Response(
                {'error': 'Game not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Validate input
        serializer = ManualResultEntrySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        home_score = serializer.validated_data['home_score']
        away_score = serializer.validated_data['away_score']

        # Update game
        from django.db import transaction

        try:
            with transaction.atomic():
                game.home_score = home_score
                game.away_score = away_score
                game.calculate_result()
                game.save()

                # Update or create MatchResultFetch record
                result_fetch, created = MatchResultFetch.objects.get_or_create(
                    game=game,
                    defaults={'status': 'manual'}
                )

                if not created:
                    result_fetch.mark_manual()

                return Response({
                    'message': 'Game result updated successfully.',
                    'game': {
                        'id': game.id,
                        'home_team': game.home_team.name,
                        'away_team': game.away_team.name,
                        'home_score': game.home_score,
                        'away_score': game.away_score,
                        'result': game.result,
                        'is_completed': game.is_completed
                    },
                    'fetch_status': {
                        'status': result_fetch.status,
                        'status_display': result_fetch.get_status_display()
                    }
                })

        except Exception as e:
            return Response(
                {'error': f'Failed to update game result: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=True, methods=['post'], url_path='retry-fetch')
    def retry_fetch(self, request, pk=None):
        """
        Retry fetching game result (admin only).
        POST /api/gamification/games/{id}/retry-fetch/
        """
        try:
            game = Game.objects.get(id=pk)
        except Game.DoesNotExist:
            return Response(
                {'error': 'Game not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if game already has results
        if game.is_completed:
            return Response(
                {'error': 'Game already has results.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Get or create MatchResultFetch record
        result_fetch, created = MatchResultFetch.objects.get_or_create(
            game=game,
            defaults={'status': 'pending'}
        )

        # Check if can retry
        if not result_fetch.can_retry(max_attempts=3):
            return Response(
                {
                    'error': f'Maximum retry attempts (3) reached for this game.',
                    'attempts': result_fetch.attempts
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Trigger fetch using external API service
        from .external_api_service import ExternalAPIService

        try:
            service = ExternalAPIService()

            if not service.config:
                return Response({
                    'error': 'No active API configuration found. Please configure an API provider first.'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Attempt to fetch result
            success, result_data, error_message = service.fetch_match_result(game.id)

            if success and result_data:
                # Update game with fetched result
                update_success, update_error = service.update_game_result(game.id, result_data)

                if update_success:
                    # Refresh game and fetch status
                    game.refresh_from_db()
                    result_fetch.refresh_from_db()

                    return Response({
                        'success': True,
                        'message': 'Game result fetched and updated successfully.',
                        'game': {
                            'id': game.id,
                            'home_team': game.home_team.name,
                            'away_team': game.away_team.name,
                            'home_score': game.home_score,
                            'away_score': game.away_score,
                            'result': game.result,
                            'is_completed': game.is_completed
                        },
                        'fetch_status': {
                            'status': result_fetch.status,
                            'attempts': result_fetch.attempts,
                            'fetched_at': result_fetch.fetched_at
                        }
                    })
                else:
                    return Response({
                        'success': False,
                        'message': f'Failed to update game: {update_error}',
                        'attempts': result_fetch.attempts
                    }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

            else:
                # Fetch failed
                service.handle_fetch_error(game.id, error_message or 'Unknown error', send_admin_alert=False)
                result_fetch.refresh_from_db()

                return Response({
                    'success': False,
                    'message': f'Failed to fetch result: {error_message}',
                    'fetch_status': {
                        'status': result_fetch.status,
                        'attempts': result_fetch.attempts,
                        'error_message': result_fetch.error_message
                    }
                }, status=status.HTTP_400_BAD_REQUEST)

        except Exception as e:
            return Response({
                'success': False,
                'message': f'Error during fetch: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)



class AnalyticsViewSet(viewsets.ViewSet):
    """
    ViewSet for prediction analytics endpoints.
    Provides user analytics, trends, and platform averages.
    """
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get'], url_path='me')
    def user_analytics(self, request):
        """
        Get current user's prediction analytics.
        GET /api/gamification/analytics/me/

        Returns comprehensive analytics including:
        - Overall accuracy
        - League-specific accuracy
        - Prediction type accuracy
        - Streaks and records
        """
        user = request.user

        # Get or calculate analytics
        from .services import AnalyticsService

        try:
            analytics = PredictionAnalytics.objects.get(user=user)
        except PredictionAnalytics.DoesNotExist:
            # Calculate analytics if not exists
            analytics = AnalyticsService.calculate_user_analytics(user.id)

        # Serialize and return
        from .serializers import PredictionAnalyticsSerializer
        serializer = PredictionAnalyticsSerializer(analytics)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], url_path='me/trend')
    def analytics_trend(self, request):
        """
        Get accuracy trend data for current user.
        GET /api/gamification/analytics/me/trend/

        Returns time-series data showing accuracy over the last 10 game weeks.
        Useful for displaying trend charts.

        Query Parameters:
        - weeks: Number of recent game weeks to include (default: 10, max: 20)
        """
        user = request.user

        # Get weeks parameter from query string
        try:
            weeks = int(request.query_params.get('weeks', 10))
            # Limit to reasonable range
            weeks = max(1, min(weeks, 20))
        except (ValueError, TypeError):
            weeks = 10

        # Calculate trend data
        from .services import AnalyticsService
        trend_data = AnalyticsService.calculate_accuracy_trend(user.id, weeks=weeks)

        return Response({
            'user_id': user.id,
            'username': user.username,
            'weeks_requested': weeks,
            'trend_data': trend_data
        })

    @action(detail=False, methods=['get'], url_path='platform-average')
    def platform_average(self, request):
        """
        Get platform-wide average prediction accuracy.
        GET /api/gamification/analytics/platform-average/

        Returns cached platform statistics including:
        - Total predictions across all users
        - Total correct predictions
        - Average accuracy percentage
        - Total number of users who have made predictions

        Results are cached for 1 hour for performance.
        """
        from .services import AnalyticsService

        # Get platform averages (cached)
        platform_stats = AnalyticsService.get_platform_average_accuracy()

        return Response(platform_stats)



# ============================================================================
# Mini-League Management Views
# ============================================================================

class MiniLeagueListCreateView(generics.ListCreateAPIView):
    """
    View for listing and creating mini-leagues.

    GET: List all leagues user is a member of
    POST: Create a new mini-league with selected games
    """
    permission_classes = [IsAuthenticated]
    serializer_class = MiniLeagueSerializer

    def get_queryset(self):
        """Return leagues user is a member of"""
        from .models import MiniLeague
        return MiniLeague.objects.filter(
            memberships__user=self.request.user
        ).distinct().order_by('-created_at')

    def create(self, request, *args, **kwargs):
        """Override create to add better error handling and validation"""
        from .models import MiniLeagueMembership
        from rest_framework.exceptions import ValidationError

        user_id = request.user.id
        league_name = request.data.get('name', 'Unknown')

        logger.info(
            f"Mini-league creation attempt - User: {user_id}, "
            f"League name: {league_name}, Timestamp: {timezone.now()}"
        )

        # Validate required fields
        if not request.data.get('name'):
            logger.warning(f"Mini-league creation failed - User: {user_id}, Error: MISSING_NAME")
            return Response(
                {
                    'error': 'League name is required',
                    'error_code': 'MISSING_NAME',
                    'message': 'Please provide a name for your mini-league'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if not request.data.get('selected_games'):
            logger.warning(f"Mini-league creation failed - User: {user_id}, Error: MISSING_GAMES")
            return Response(
                {
                    'error': 'Games selection is required',
                    'error_code': 'MISSING_GAMES',
                    'message': 'Please select at least 3 games for your mini-league'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if user has reached league creation limit (optional soft limit)
        user_league_count = MiniLeagueMembership.objects.filter(user=request.user).count()
        if user_league_count >= 10:
            logger.warning(
                f"Mini-league creation failed - User: {user_id}, "
                f"Error: MAX_LEAGUES_REACHED, Current count: {user_league_count}"
            )
            return Response(
                {
                    'error': 'Maximum leagues reached',
                    'error_code': 'MAX_LEAGUES_REACHED',
                    'message': 'You have reached the maximum of 10 mini-leagues. Please leave a league before creating a new one.',
                    'current_count': user_league_count,
                    'max_allowed': 10
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            response = super().create(request, *args, **kwargs)

            # Log success with league details
            league_data = response.data
            logger.info(
                f"Mini-league creation successful - User: {user_id}, "
                f"League name: {league_name}, League ID: {league_data.get('id')}, "
                f"Code: {league_data.get('code')}"
            )
            return response

        except ValidationError as e:
            # Handle validation errors with detailed logging
            logger.warning(
                f"Mini-league creation validation failed - User: {user_id}, "
                f"League name: {league_name}, Errors: {e.detail}"
            )
            raise

        except Exception as e:
            logger.error(
                f"Mini-league creation error - User: {user_id}, "
                f"League name: {league_name}, Error: {str(e)}\n"
                f"Traceback: {traceback.format_exc()}"
            )
            return Response(
                {
                    'error': 'Failed to create league',
                    'error_code': 'CREATION_FAILED',
                    'message': 'An unexpected error occurred. Please try again.',
                    'details': str(e) if not isinstance(e, ValidationError) else None
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def perform_create(self, serializer):
        """
        Create a new mini-league with selected games.
        - Generate unique code
        - Create MiniLeagueGame records for selected games
        - Add creator as first member
        """
        from .models import MiniLeagueGame, MiniLeagueMembership, Game
        from .utils import generate_unique_league_code
        from django.db import transaction
        from rest_framework.exceptions import ValidationError

        user_id = self.request.user.id

        # Generate unique code
        try:
            code = generate_unique_league_code()
            logger.info(f"Generated unique league code for user {user_id}: {code}")
        except Exception as e:
            logger.error(f"Error generating league code for user {user_id}: {e}")
            raise ValidationError({
                'error': 'Failed to generate unique league code',
                'error_code': 'CODE_GENERATION_FAILED',
                'message': 'Please try again in a moment'
            })

        # Extract selected games from validated data
        selected_games = serializer.validated_data.pop('selected_games')
        logger.info(f"Selected {len(selected_games)} games for league creation by user {user_id}")

        # Validate games exist and are from current/upcoming game week
        game_ids = [g.id for g in selected_games]
        valid_games = Game.objects.filter(id__in=game_ids).select_related('game_week')

        if len(valid_games) != len(selected_games):
            logger.error(
                f"Invalid games selected for league creation by user {user_id}: "
                f"Expected {len(selected_games)}, found {len(valid_games)}"
            )
            raise ValidationError({
                'error': 'One or more selected games are invalid',
                'error_code': 'INVALID_GAMES',
                'expected': len(selected_games),
                'found': len(valid_games)
            })

        # Use transaction to ensure atomicity
        try:
            with transaction.atomic():
                # Create league
                league = serializer.save(creator=self.request.user, code=code)
                logger.info(f"Created league {league.id} ({league.name}) by user {user_id}")

                # Add selected games to league
                league_games = [
                    MiniLeagueGame(league=league, game=game)
                    for game in selected_games
                ]
                MiniLeagueGame.objects.bulk_create(league_games)
                logger.info(f"Added {len(selected_games)} games to league {league.id}")

                # Add creator as first member
                MiniLeagueMembership.objects.create(user=self.request.user, league=league)
                logger.info(f"Added user {user_id} as member of league {league.id}")

        except Exception as e:
            logger.error(
                f"Error creating league for user {user_id}: {e}\n"
                f"{traceback.format_exc()}"
            )
            raise ValidationError({
                'error': 'Failed to create league',
                'error_code': 'CREATION_FAILED',
                'message': 'An error occurred while creating the league. Please try again.',
                'details': str(e) if hasattr(e, '__str__') else 'Unknown error'
            })


class MiniLeagueDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    View for retrieving, updating, and deleting a mini-league.

    GET: Return league details including selected games
    PUT/PATCH: Update league (creator only)
    DELETE: Delete league (creator only)
    """
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        """Use detailed serializer for GET to include games"""
        from .serializers import MiniLeagueDetailSerializer, MiniLeagueSerializer
        if self.request.method == 'GET':
            return MiniLeagueDetailSerializer
        return MiniLeagueSerializer

    def get_queryset(self):
        """User must be a member to view"""
        from .models import MiniLeague
        return MiniLeague.objects.filter(memberships__user=self.request.user)

    def perform_update(self, serializer):
        """
        Only creator can update league settings.
        Validates name and description before saving.
        """
        from rest_framework.exceptions import PermissionDenied, ValidationError

        user_id = self.request.user.id
        league_id = serializer.instance.id
        old_name = serializer.instance.name
        old_description = serializer.instance.description

        logger.info(
            f"Mini-league update attempt - User: {user_id}, League: {league_id}, "
            f"Old name: {old_name}"
        )

        # Verify user is creator
        if serializer.instance.creator != self.request.user:
            logger.warning(
                f"Mini-league update failed - User: {user_id}, League: {league_id}, "
                f"Error: PERMISSION_DENIED (not creator)"
            )
            raise PermissionDenied("Only the creator can update this league")

        # Validate name if being updated
        new_name = serializer.validated_data.get('name')
        if new_name:
            if not new_name.strip():
                logger.warning(
                    f"Mini-league update failed - User: {user_id}, League: {league_id}, "
                    f"Error: INVALID_NAME (empty)"
                )
                raise ValidationError({
                    'name': 'League name cannot be empty',
                    'error_code': 'INVALID_NAME'
                })

            if len(new_name) > 100:
                logger.warning(
                    f"Mini-league update failed - User: {user_id}, League: {league_id}, "
                    f"Error: NAME_TOO_LONG (length: {len(new_name)})"
                )
                raise ValidationError({
                    'name': 'League name cannot exceed 100 characters',
                    'error_code': 'NAME_TOO_LONG',
                    'max_length': 100,
                    'current_length': len(new_name)
                })

        # Validate description if being updated
        new_description = serializer.validated_data.get('description')
        if new_description and len(new_description) > 500:
            logger.warning(
                f"Mini-league update failed - User: {user_id}, League: {league_id}, "
                f"Error: DESCRIPTION_TOO_LONG (length: {len(new_description)})"
            )
            raise ValidationError({
                'description': 'League description cannot exceed 500 characters',
                'error_code': 'DESCRIPTION_TOO_LONG',
                'max_length': 500,
                'current_length': len(new_description)
            })

        try:
            # Save changes
            serializer.save()

            # Log what changed
            changes = []
            if new_name and new_name != old_name:
                changes.append(f"name: '{old_name}' -> '{new_name}'")
            if new_description is not None and new_description != old_description:
                changes.append(f"description updated")

            logger.info(
                f"Mini-league update successful - User: {user_id}, League: {league_id}, "
                f"Changes: {', '.join(changes) if changes else 'none'}"
            )

        except ValidationError:
            # Re-raise validation errors
            raise
        except Exception as e:
            logger.error(
                f"Mini-league update error - User: {user_id}, League: {league_id}, "
                f"Error: {str(e)}\n{traceback.format_exc()}"
            )
            raise ValidationError({
                'error': 'Failed to update league',
                'error_code': 'UPDATE_FAILED',
                'message': 'An error occurred while updating the league. Please try again.'
            })

    def destroy(self, request, *args, **kwargs):
        """
        Delete a mini-league (creator only).
        Requires confirmation via 'confirm' parameter.
        """
        from rest_framework.exceptions import PermissionDenied

        instance = self.get_object()
        user_id = request.user.id
        league_id = instance.id
        league_name = instance.name

        logger.info(
            f"Mini-league deletion attempt - User: {user_id}, League: {league_id}, "
            f"League name: {league_name}"
        )

        # Verify user is creator
        if instance.creator != request.user:
            logger.warning(
                f"Mini-league deletion failed - User: {user_id}, League: {league_id}, "
                f"Error: PERMISSION_DENIED (not creator)"
            )
            raise PermissionDenied("Only the creator can delete this league")

        # Require confirmation
        confirm = request.data.get('confirm', False) if request.method == 'DELETE' else \
                  request.query_params.get('confirm', 'false').lower() == 'true'

        if not confirm:
            # Get member count for confirmation message
            from .models import MiniLeagueMembership
            member_count = MiniLeagueMembership.objects.filter(league=instance).count()

            logger.info(
                f"Mini-league deletion requires confirmation - User: {user_id}, "
                f"League: {league_id}, Members: {member_count}"
            )

            return Response(
                {
                    'error': 'Confirmation required',
                    'error_code': 'CONFIRMATION_REQUIRED',
                    'message': f'Are you sure you want to delete "{league_name}"? This action cannot be undone.',
                    'league_id': league_id,
                    'league_name': league_name,
                    'member_count': member_count,
                    'action_required': 'Set "confirm": true in request body to proceed with deletion'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Proceed with deletion
        self.perform_destroy(instance)

        return Response(
            {
                'message': 'League deleted successfully',
                'league_id': league_id,
                'league_name': league_name
            },
            status=status.HTTP_200_OK
        )

    def perform_destroy(self, instance):
        """
        Only creator can delete.
        Send notifications to all members on deletion.
        Log deletion for audit purposes.
        """
        from rest_framework.exceptions import PermissionDenied

        user_id = self.request.user.id
        league_id = instance.id
        league_name = instance.name

        # Notify all members about league deletion
        from notifications.utils import create_mini_league_deleted_notification
        from .models import MiniLeagueMembership

        # Get all member users except creator (need to fetch users before deletion)
        member_users = list(
            MiniLeagueMembership.objects.filter(league=instance)
            .exclude(user=instance.creator)
            .select_related('user')
            .values_list('user', flat=True)
        )

        total_members = MiniLeagueMembership.objects.filter(league=instance).count()

        logger.info(
            f"Deleting mini-league - User: {user_id}, League: {league_id}, "
            f"League name: {league_name}, Total members: {total_members}, "
            f"Members to notify: {len(member_users)}"
        )

        # Get User objects
        from users.models import User
        members_to_notify = User.objects.filter(id__in=member_users)

        try:
            # Delete the league (this will cascade delete memberships and games)
            instance.delete()

            # Log successful deletion for audit
            logger.info(
                f"Mini-league deletion successful - User: {user_id}, League: {league_id}, "
                f"League name: {league_name}, Members removed: {total_members}, "
                f"Timestamp: {timezone.now()}"
            )

            # Invalidate leaderboard cache for this league
            from .utils import invalidate_mini_league_leaderboard_cache
            invalidate_mini_league_leaderboard_cache(league_id)
            logger.debug(f"Invalidated leaderboard cache for deleted league {league_id}")

        except Exception as e:
            logger.error(
                f"Mini-league deletion error - User: {user_id}, League: {league_id}, "
                f"Error: {str(e)}\n{traceback.format_exc()}"
            )
            raise

        # Send notifications to all members
        notification_success_count = 0
        notification_failure_count = 0

        for member in members_to_notify:
            try:
                create_mini_league_deleted_notification(
                    member=member,
                    league_name=league_name
                )
                notification_success_count += 1
            except Exception as e:
                # Log error but continue with other notifications
                notification_failure_count += 1
                logger.error(
                    f"Error sending deletion notification to user {member.id} "
                    f"({member.username}): {str(e)}"
                )

        logger.info(
            f"Mini-league deletion notifications sent - League: {league_id}, "
            f"Success: {notification_success_count}, Failed: {notification_failure_count}"
        )


class MiniLeagueJoinView(generics.CreateAPIView):
    """
    View for joining a mini-league using a code.

    POST: Join league with code
    """
    permission_classes = [IsAuthenticated]

    def create(self, request):
        """
        Join a mini-league using a code.
        - Validate league code exists
        - Check user hasn't reached 10-league limit
        - Check user isn't already a member
        - Create membership record
        - Send notification to league creator
        """
        from .models import MiniLeague, MiniLeagueMembership
        from .serializers import MiniLeagueSerializer
        from notifications.utils import create_notification

        user_id = request.user.id
        code = request.data.get('code')

        logger.info(
            f"Mini-league join attempt - User: {user_id}, Code: {code}, "
            f"Timestamp: {timezone.now()}"
        )

        # Validate code is provided
        if not code:
            logger.warning(f"Mini-league join failed - User: {user_id}, Error: MISSING_CODE")
            return Response(
                {
                    'error': 'League code is required',
                    'error_code': 'MISSING_CODE',
                    'message': 'Please enter a league code to join'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate code format (8 characters, alphanumeric)
        code = code.strip().upper()
        if len(code) != 8:
            logger.warning(
                f"Mini-league join failed - User: {user_id}, Code: {code}, "
                f"Error: INVALID_CODE_FORMAT"
            )
            return Response(
                {
                    'error': 'Invalid league code format',
                    'error_code': 'INVALID_CODE_FORMAT',
                    'message': 'League code must be exactly 8 characters'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate code exists
        try:
            league = MiniLeague.objects.get(code=code)
        except MiniLeague.DoesNotExist:
            logger.warning(
                f"Mini-league join failed - User: {user_id}, Code: {code}, "
                f"Error: LEAGUE_NOT_FOUND"
            )
            return Response(
                {
                    'error': 'Invalid league code',
                    'error_code': 'LEAGUE_NOT_FOUND',
                    'message': 'No league found with this code. Please check the code and try again.'
                },
                status=status.HTTP_404_NOT_FOUND
            )

        # Check membership limit (10 leagues)
        user_league_count = MiniLeagueMembership.objects.filter(user=request.user).count()
        if user_league_count >= 10:
            logger.warning(
                f"Mini-league join failed - User: {user_id}, League: {league.id}, "
                f"Error: MAX_LEAGUES_REACHED, Current count: {user_league_count}"
            )
            return Response(
                {
                    'error': 'Maximum leagues reached',
                    'error_code': 'MAX_LEAGUES_REACHED',
                    'message': 'You have reached the maximum of 10 mini-leagues. Please leave a league before joining a new one.',
                    'current_count': user_league_count,
                    'max_allowed': 10
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if already a member
        if MiniLeagueMembership.objects.filter(user=request.user, league=league).exists():
            logger.warning(
                f"Mini-league join failed - User: {user_id}, League: {league.id}, "
                f"Error: ALREADY_MEMBER"
            )
            return Response(
                {
                    'error': 'Already a member',
                    'error_code': 'ALREADY_MEMBER',
                    'message': f'You are already a member of "{league.name}"',
                    'league_id': league.id,
                    'league_name': league.name
                },
                status=status.HTTP_409_CONFLICT
            )

        # Add member
        try:
            MiniLeagueMembership.objects.create(user=request.user, league=league)
            logger.info(
                f"Mini-league join successful - User: {user_id}, League: {league.id}, "
                f"League name: {league.name}"
            )

            # Invalidate leaderboard cache for this league
            from .utils import invalidate_mini_league_leaderboard_cache
            invalidate_mini_league_leaderboard_cache(league.id)
            logger.debug(f"Invalidated leaderboard cache for league {league.id} after member join")

        except Exception as e:
            logger.error(
                f"Mini-league join error - User: {user_id}, League: {league.id}, "
                f"Error: {str(e)}\n{traceback.format_exc()}"
            )
            return Response(
                {
                    'error': 'Failed to join league',
                    'error_code': 'JOIN_FAILED',
                    'message': 'An error occurred while joining the league. Please try again.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        # Notify creator
        try:
            from notifications.utils import create_mini_league_member_join_notification
            create_mini_league_member_join_notification(
                league_creator=league.creator,
                new_member=request.user,
                league=league
            )
            logger.info(f"Sent join notification to league creator {league.creator.id}")
        except Exception as e:
            # Log error but don't fail the request
            logger.error(f"Error sending join notification: {e}")

        # Return league data
        serializer = MiniLeagueSerializer(league, context={'request': request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class MiniLeagueLeaveView(generics.DestroyAPIView):
    """
    View for leaving a mini-league.

    POST: Leave league
    """
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk=None):
        """
        Leave a mini-league.
        - Verify user is a member
        - Delete membership record
        - Update leaderboard (handled automatically by deletion)
        """
        from .models import MiniLeague, MiniLeagueMembership

        user_id = request.user.id

        logger.info(f"Mini-league leave attempt - User: {user_id}, League: {pk}")

        try:
            league = MiniLeague.objects.get(id=pk)
        except MiniLeague.DoesNotExist:
            logger.warning(
                f"Mini-league leave failed - User: {user_id}, League: {pk}, "
                f"Error: LEAGUE_NOT_FOUND"
            )
            return Response(
                {'error': 'League not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Verify user is a member
        try:
            membership = MiniLeagueMembership.objects.get(user=request.user, league=league)
        except MiniLeagueMembership.DoesNotExist:
            logger.warning(
                f"Mini-league leave failed - User: {user_id}, League: {pk}, "
                f"Error: NOT_A_MEMBER"
            )
            return Response(
                {'error': 'You are not a member of this league'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            # Delete membership
            membership.delete()
            logger.info(
                f"Mini-league leave successful - User: {user_id}, League: {pk}, "
                f"League name: {league.name}"
            )

            # Invalidate leaderboard cache for this league
            from .utils import invalidate_mini_league_leaderboard_cache
            invalidate_mini_league_leaderboard_cache(league.id)
            logger.debug(f"Invalidated leaderboard cache for league {league.id} after member leave")

            return Response(
                {'message': 'Successfully left the league'},
                status=status.HTTP_200_OK
            )
        except Exception as e:
            logger.error(
                f"Mini-league leave error - User: {user_id}, League: {pk}, "
                f"Error: {str(e)}\n{traceback.format_exc()}"
            )
            return Response(
                {'error': 'Failed to leave league. Please try again.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class MiniLeagueLeaderboardView(generics.ListAPIView):
    """
    View for retrieving mini-league leaderboard.

    GET: Get ranked list of members based on predictions for league's selected games
    
    Query Parameters:
    - view: 'cumulative' to get cumulative scores across all game weeks (default: current game week)

    Caching:
    - Leaderboards are cached in Redis for 5 minutes
    - Cache is invalidated when scores are updated
    - Cache key format: mini_league_leaderboard_{league_id} or mini_league_leaderboard_cumulative_{league_id}
    """
    permission_classes = [IsAuthenticated]
    serializer_class = MiniLeagueLeaderboardSerializer

    def get_serializer_class(self):
        """Return appropriate serializer based on view type"""
        from .serializers import MiniLeagueCumulativeLeaderboardSerializer
        
        view_type = self.request.query_params.get('view', 'default')
        if view_type == 'cumulative':
            return MiniLeagueCumulativeLeaderboardSerializer
        return MiniLeagueLeaderboardSerializer

    def get_queryset(self):
        """
        Calculate and return leaderboard for the specified league.
        - Verify user is a member before showing leaderboard
        - Check cache first, calculate if cache miss
        - Return serialized leaderboard data
        """
        from django.core.cache import cache
        from .models import MiniLeague, MiniLeagueMembership
        from .utils import calculate_league_leaderboard, calculate_cumulative_scores
        from rest_framework.exceptions import PermissionDenied, NotFound

        league_id = self.kwargs.get('pk')
        view_type = self.request.query_params.get('view', 'default')

        # Verify league exists
        try:
            league = MiniLeague.objects.get(id=league_id)
        except MiniLeague.DoesNotExist:
            logger.warning(f"Mini-league leaderboard request failed - League not found: {league_id}")
            raise NotFound('League not found')

        # Verify user is a member before showing leaderboard
        if not MiniLeagueMembership.objects.filter(
            user=self.request.user,
            league_id=league_id
        ).exists():
            logger.warning(
                f"Mini-league leaderboard access denied - User: {self.request.user.id}, "
                f"League: {league_id}, Reason: Not a member"
            )
            raise PermissionDenied('You must be a member to view this leaderboard')

        # Determine cache key and calculation function based on view type
        if view_type == 'cumulative':
            cache_key = f'mini_league_leaderboard_cumulative_{league_id}'
            calculate_func = calculate_cumulative_scores
        else:
            cache_key = f'mini_league_leaderboard_{league_id}'
            calculate_func = calculate_league_leaderboard

        # Try to get leaderboard from cache
        leaderboard = cache.get(cache_key)

        if leaderboard is not None:
            logger.debug(f"Mini-league leaderboard cache hit - League: {league_id}, View: {view_type}")
            return leaderboard

        # Cache miss - calculate leaderboard
        logger.debug(f"Mini-league leaderboard cache miss - League: {league_id}, View: {view_type}, calculating...")
        leaderboard = calculate_func(league_id)

        # Cache for 5 minutes (300 seconds)
        cache.set(cache_key, leaderboard, 300)
        logger.info(
            f"Mini-league leaderboard calculated and cached - League: {league_id}, "
            f"View: {view_type}, Members: {len(leaderboard)}"
        )

        return leaderboard

    def list(self, request, *args, **kwargs):
        """Override list to return the calculated leaderboard data with user's rank"""
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        
        # Find current user's rank in the leaderboard
        current_user_rank = None
        for entry in queryset:
            if entry['user'].id == request.user.id:
                current_user_rank = entry['rank']
                break
        
        return Response({
            'leaderboard': serializer.data,
            'current_user_rank': current_user_rank
        })


class MiniLeagueStatsView(generics.RetrieveAPIView):
    """
    View for retrieving mini-league statistics.

    GET: Get aggregate statistics for the league
    """
    permission_classes = [IsAuthenticated]
    serializer_class = MiniLeagueStatsSerializer

    def retrieve(self, request, pk=None):
        """
        Calculate and return statistics for the specified league.
        - Calculate total members
        - Calculate total predictions for league games
        - Calculate average accuracy across members
        - Identify most active predictor
        - Return league creation date
        """
        from .models import MiniLeague, MiniLeagueMembership, Prediction
        from django.db.models import Count, Q, Avg
        from rest_framework.exceptions import PermissionDenied, NotFound

        # Verify league exists
        try:
            league = MiniLeague.objects.get(id=pk)
        except MiniLeague.DoesNotExist:
            raise NotFound('League not found')

        # Verify user is a member
        if not MiniLeagueMembership.objects.filter(
            user=request.user,
            league_id=pk
        ).exists():
            raise PermissionDenied('You must be a member to view league statistics')

        # Get league's selected game IDs
        league_game_ids = league.league_games.values_list('game_id', flat=True)

        # Calculate total members
        total_members = league.memberships.count()

        # Calculate total predictions for league games
        total_predictions = Prediction.objects.filter(
            game_id__in=league_game_ids,
            user__in=league.memberships.values_list('user_id', flat=True)
        ).count()

        # Calculate average accuracy across members
        member_accuracies = []
        for membership in league.memberships.select_related('user'):
            user = membership.user
            user_predictions = Prediction.objects.filter(
                user=user,
                game_id__in=league_game_ids
            )

            total = user_predictions.count()
            if total > 0:
                correct = user_predictions.filter(is_correct=True).count()
                accuracy = (correct / total) * 100
                member_accuracies.append(accuracy)

        average_accuracy = sum(member_accuracies) / len(member_accuracies) if member_accuracies else 0.0

        # Identify most active predictor (user with most predictions for league games)
        most_active_user = None
        if league.memberships.exists():
            # Get prediction counts for each member
            member_prediction_counts = []
            for membership in league.memberships.select_related('user'):
                user = membership.user
                prediction_count = Prediction.objects.filter(
                    user=user,
                    game_id__in=league_game_ids
                ).count()
                member_prediction_counts.append((user, prediction_count))

            # Find user with most predictions
            if member_prediction_counts:
                most_active_user = max(member_prediction_counts, key=lambda x: x[1])[0]

        # Prepare statistics data
        stats_data = {
            'total_members': total_members,
            'total_predictions': total_predictions,
            'average_accuracy': round(average_accuracy, 2),
            'most_active_user': most_active_user,
            'created_at': league.created_at
        }

        # Serialize and return
        serializer = self.get_serializer(stats_data)
        return Response(serializer.data)


class MiniLeagueGamesView(generics.ListCreateAPIView):
    """
    Combined view for listing and adding games to a mini-league.

    GET: Return all games in the league with full details (members only)
    POST: Add a game to the league (creator only)
    """
    permission_classes = [IsAuthenticated]
    serializer_class = GameSerializer

    def get_queryset(self):
        """
        Return all games associated with the specified league.
        - Include game details (teams, league, kickoff time)
        - User must be a member to view
        """
        from .models import MiniLeague, MiniLeagueMembership
        from rest_framework.exceptions import PermissionDenied, NotFound

        league_id = self.kwargs.get('pk')

        # Verify league exists
        try:
            league = MiniLeague.objects.get(id=league_id)
        except MiniLeague.DoesNotExist:
            raise NotFound('League not found')

        # Verify user is a member
        if not MiniLeagueMembership.objects.filter(
            user=self.request.user,
            league_id=league_id
        ).exists():
            raise PermissionDenied('You must be a member to view league games')

        # Get all games for this league with related data
        league_games = league.league_games.select_related(
            'game',
            'game__league',
            'game__game_week'
        ).order_by('game__kickoff_time')

        # Extract Game objects
        games = [lg.game for lg in league_games]

        return games

    def create(self, request, pk=None):
        """
        Add a game to a mini-league.
        - Verify user is league creator
        - Check game isn't already in league
        - Enforce maximum 15 games limit
        - Create MiniLeagueGame record
        - Trigger leaderboard recalculation (automatic via cache invalidation)
        """
        from .models import MiniLeague, MiniLeagueGame, Game
        from rest_framework.exceptions import PermissionDenied, NotFound

        # Get game_id from request data
        game_id = request.data.get('game_id')

        if not game_id:
            return Response(
                {'error': 'game_id is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify league exists
        try:
            league = MiniLeague.objects.get(id=pk)
        except MiniLeague.DoesNotExist:
            raise NotFound('League not found')

        # Verify user is league creator
        if league.creator != request.user:
            raise PermissionDenied('Only the league creator can add games')

        # Verify game exists
        try:
            game = Game.objects.get(id=game_id)
        except Game.DoesNotExist:
            return Response(
                {'error': 'Game not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if game is already in league
        if MiniLeagueGame.objects.filter(league=league, game=game).exists():
            return Response(
                {'error': 'Game is already in this league'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Enforce maximum 15 games limit
        current_game_count = league.league_games.count()
        if current_game_count >= 15:
            return Response(
                {'error': 'League already has maximum of 15 games'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create MiniLeagueGame record
        MiniLeagueGame.objects.create(league=league, game=game)

        # Return success response with updated game count
        return Response(
            {
                'message': 'Game added successfully',
                'league_id': league.id,
                'game_id': game.id,
                'total_games': current_game_count + 1
            },
            status=status.HTTP_201_CREATED
        )


# Keep the old separate views for backward compatibility if needed
class MiniLeagueGamesListView(generics.ListAPIView):
    """
    View for listing all games associated with a mini-league.

    GET: Return all games in the league with full details

    DEPRECATED: Use MiniLeagueGamesView instead
    """
    permission_classes = [IsAuthenticated]
    serializer_class = GameSerializer

    def get_queryset(self):
        """
        Return all games associated with the specified league.
        - Include game details (teams, league, kickoff time)
        - User must be a member to view
        """
        from .models import MiniLeague, MiniLeagueMembership
        from rest_framework.exceptions import PermissionDenied, NotFound

        league_id = self.kwargs.get('pk')

        # Verify league exists
        try:
            league = MiniLeague.objects.get(id=league_id)
        except MiniLeague.DoesNotExist:
            raise NotFound('League not found')

        # Verify user is a member
        if not MiniLeagueMembership.objects.filter(
            user=self.request.user,
            league_id=league_id
        ).exists():
            raise PermissionDenied('You must be a member to view league games')

        # Get all games for this league with related data
        league_games = league.league_games.select_related(
            'game',
            'game__league',
            'game__game_week'
        ).order_by('game__kickoff_time')

        # Extract Game objects
        games = [lg.game for lg in league_games]

        return games


class MiniLeagueAddGameView(generics.CreateAPIView):
    """
    View for adding a game to a mini-league.

    POST: Add game to league (creator only)
    """
    permission_classes = [IsAuthenticated]

    def create(self, request, pk=None):
        """
        Add a game to a mini-league.
        - Verify user is league creator
        - Check game isn't already in league
        - Enforce maximum 15 games limit
        - Create MiniLeagueGame record
        - Trigger leaderboard recalculation (automatic via cache invalidation)
        """
        from .models import MiniLeague, MiniLeagueGame, Game
        from rest_framework.exceptions import PermissionDenied, NotFound

        # Get game_id from request data
        game_id = request.data.get('game_id')

        if not game_id:
            return Response(
                {'error': 'game_id is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify league exists
        try:
            league = MiniLeague.objects.get(id=pk)
        except MiniLeague.DoesNotExist:
            raise NotFound('League not found')

        # Verify user is league creator
        if league.creator != request.user:
            raise PermissionDenied('Only the league creator can add games')

        # Verify game exists
        try:
            game = Game.objects.get(id=game_id)
        except Game.DoesNotExist:
            return Response(
                {'error': 'Game not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if game is already in league
        if MiniLeagueGame.objects.filter(league=league, game=game).exists():
            return Response(
                {'error': 'Game is already in this league'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Enforce maximum 15 games limit
        current_game_count = league.league_games.count()
        if current_game_count >= 15:
            return Response(
                {'error': 'League already has maximum of 15 games'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create MiniLeagueGame record
        MiniLeagueGame.objects.create(league=league, game=game)

        # Return success response with updated game count
        return Response(
            {
                'message': 'Game added successfully',
                'league_id': league.id,
                'game_id': game.id,
                'total_games': current_game_count + 1
            },
            status=status.HTTP_201_CREATED
        )


class MiniLeagueRemoveGameView(generics.DestroyAPIView):
    """
    View for removing a game from a mini-league.

    DELETE: Remove game from league (creator only)
    """
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk=None, game_id=None):
        """
        Remove a game from a mini-league.
        - Verify user is league creator
        - Enforce minimum 3 games limit
        - Delete MiniLeagueGame record
        - Trigger leaderboard recalculation (automatic via cache invalidation)
        """
        from .models import MiniLeague, MiniLeagueGame
        from rest_framework.exceptions import PermissionDenied, NotFound

        # Verify league exists
        try:
            league = MiniLeague.objects.get(id=pk)
        except MiniLeague.DoesNotExist:
            raise NotFound('League not found')

        # Verify user is league creator
        if league.creator != request.user:
            raise PermissionDenied('Only the league creator can remove games')

        # Verify MiniLeagueGame record exists first (before checking minimum)
        try:
            league_game = MiniLeagueGame.objects.get(league=league, game_id=game_id)
        except MiniLeagueGame.DoesNotExist:
            return Response(
                {'error': 'Game is not in this league'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Enforce minimum 3 games limit
        current_game_count = league.league_games.count()
        if current_game_count <= 3:
            return Response(
                {'error': 'League must have at least 3 games'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Delete MiniLeagueGame record
        league_game.delete()

        # Return success response with updated game count
        return Response(
            {
                'message': 'Game removed successfully',
                'league_id': league.id,
                'game_id': game_id,
                'total_games': current_game_count - 1
            },
            status=status.HTTP_200_OK
        )


class MiniLeagueMembersListView(generics.ListAPIView):
    """
    View for listing all members of a mini-league.

    GET: List all league members with their details
    """
    permission_classes = [IsAuthenticated]
    serializer_class = UserBasicSerializer

    def get_queryset(self):
        """
        Return all members of the specified league.
        User must be a member to view the member list.
        """
        from .models import MiniLeague, MiniLeagueMembership
        from rest_framework.exceptions import PermissionDenied, NotFound

        league_id = self.kwargs.get('pk')

        # Verify league exists
        try:
            league = MiniLeague.objects.get(id=league_id)
        except MiniLeague.DoesNotExist:
            raise NotFound('League not found')

        # Verify user is a member of the league
        if not MiniLeagueMembership.objects.filter(
            user=self.request.user,
            league=league
        ).exists():
            raise PermissionDenied('You must be a member to view the member list')

        # Get all members
        memberships = MiniLeagueMembership.objects.filter(
            league=league
        ).select_related('user').order_by('joined_at')

        # Return user objects
        return [membership.user for membership in memberships]

    def list(self, request, *args, **kwargs):
        """
        List all members with additional membership information.
        """
        from .models import MiniLeague, MiniLeagueMembership
        from rest_framework.exceptions import NotFound

        league_id = self.kwargs.get('pk')

        # Get league
        try:
            league = MiniLeague.objects.get(id=league_id)
        except MiniLeague.DoesNotExist:
            raise NotFound('League not found')

        # Get queryset (this also validates membership)
        queryset = self.get_queryset()

        # Get memberships with join dates
        memberships = MiniLeagueMembership.objects.filter(
            league=league
        ).select_related('user').order_by('joined_at')

        # Build response with membership details
        members_data = []
        for membership in memberships:
            user_data = UserBasicSerializer(membership.user).data
            user_data['joined_at'] = membership.joined_at
            user_data['is_creator'] = membership.user == league.creator
            members_data.append(user_data)

        return Response({
            'league_id': league.id,
            'league_name': league.name,
            'total_members': len(members_data),
            'members': members_data
        })


class MiniLeagueRemoveMemberView(generics.DestroyAPIView):
    """
    View for removing a member from a mini-league.

    DELETE: Remove member from league (creator only)
    """
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk=None, user_id=None):
        """
        Remove a member from a mini-league.
        - Verify user is league creator
        - Verify member exists in league
        - Prevent creator from removing themselves
        - Delete membership record
        - Send notification to removed member
        - Invalidate leaderboard cache
        - Update member count correctly
        """
        from .models import MiniLeague, MiniLeagueMembership
        from rest_framework.exceptions import PermissionDenied, NotFound
        from notifications.utils import create_notification

        creator_id = request.user.id

        logger.info(
            f"Mini-league member removal attempt - Creator: {creator_id}, "
            f"League: {pk}, User to remove: {user_id}"
        )

        # Verify league exists
        try:
            league = MiniLeague.objects.get(id=pk)
        except MiniLeague.DoesNotExist:
            logger.warning(
                f"Mini-league member removal failed - Creator: {creator_id}, "
                f"League: {pk}, Error: LEAGUE_NOT_FOUND"
            )
            raise NotFound('League not found')

        # Verify user is league creator
        if league.creator != request.user:
            logger.warning(
                f"Mini-league member removal failed - User: {creator_id}, "
                f"League: {pk}, Error: PERMISSION_DENIED (not creator)"
            )
            raise PermissionDenied('Only the league creator can remove members')

        # Verify member exists
        try:
            member_to_remove = User.objects.get(id=user_id)
        except User.DoesNotExist:
            logger.warning(
                f"Mini-league member removal failed - Creator: {creator_id}, "
                f"League: {pk}, User: {user_id}, Error: USER_NOT_FOUND"
            )
            return Response(
                {
                    'error': 'User not found',
                    'error_code': 'USER_NOT_FOUND',
                    'message': 'The specified user does not exist'
                },
                status=status.HTTP_404_NOT_FOUND
            )

        # Prevent creator from removing themselves
        if member_to_remove == league.creator:
            logger.warning(
                f"Mini-league member removal failed - Creator: {creator_id}, "
                f"League: {pk}, Error: CANNOT_REMOVE_CREATOR"
            )
            return Response(
                {
                    'error': 'Creator cannot remove themselves',
                    'error_code': 'CANNOT_REMOVE_CREATOR',
                    'message': 'Creator cannot remove themselves. Delete the league instead.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify membership exists
        try:
            membership = MiniLeagueMembership.objects.get(
                user=member_to_remove,
                league=league
            )
        except MiniLeagueMembership.DoesNotExist:
            logger.warning(
                f"Mini-league member removal failed - Creator: {creator_id}, "
                f"League: {pk}, User: {user_id}, Error: NOT_A_MEMBER"
            )
            return Response(
                {
                    'error': 'User is not a member of this league',
                    'error_code': 'NOT_A_MEMBER',
                    'message': f'{member_to_remove.username} is not a member of this league'
                },
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            # Delete membership
            membership.delete()
            logger.info(
                f"Mini-league member removal successful - Creator: {creator_id}, "
                f"League: {pk}, Removed user: {user_id} ({member_to_remove.username})"
            )

            # Invalidate leaderboard cache for this league
            from .utils import invalidate_mini_league_leaderboard_cache
            invalidate_mini_league_leaderboard_cache(league.id)
            logger.debug(f"Invalidated leaderboard cache for league {league.id} after member removal")

            # Get updated member count
            updated_member_count = league.memberships.count()

            # Send notification to removed member
            from notifications.utils import create_mini_league_member_removed_notification
            try:
                create_mini_league_member_removed_notification(
                    removed_member=member_to_remove,
                    league=league
                )
                logger.info(f"Sent removal notification to user {user_id}")
            except Exception as e:
                # Log error but don't fail the request
                logger.error(
                    f"Error sending removal notification to user {user_id}: {str(e)}\n"
                    f"{traceback.format_exc()}"
                )

            # Return success response
            return Response(
                {
                    'message': 'Member removed successfully',
                    'league_id': league.id,
                    'league_name': league.name,
                    'removed_user_id': member_to_remove.id,
                    'removed_username': member_to_remove.username,
                    'total_members': updated_member_count
                },
                status=status.HTTP_200_OK
            )

        except Exception as e:
            logger.error(
                f"Mini-league member removal error - Creator: {creator_id}, "
                f"League: {pk}, User: {user_id}, Error: {str(e)}\n"
                f"{traceback.format_exc()}"
            )
            return Response(
                {
                    'error': 'Failed to remove member',
                    'error_code': 'REMOVAL_FAILED',
                    'message': 'An error occurred while removing the member. Please try again.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )



class MiniLeagueGameWeekSelectionView(generics.CreateAPIView):
    """
    View for selecting games for a mini-league's game week.
    
    POST: Select games for a specific game week (creator only)
    """
    permission_classes = [IsAuthenticated]
    serializer_class = GameSelectionSerializer
    
    def create(self, request, pk=None, gw_id=None):
        """
        Select games for a mini-league's game week.
        - Verify user is league creator
        - Validate game selection (3-15 games, all from game week)
        - Check deadline hasn't passed
        - Create or update MiniLeagueGameWeek record
        - Handle prediction preservation/deletion on modification
        """
        from .models import MiniLeague, MiniLeagueGameWeek, MiniLeagueGameWeekGame, Prediction
        from rest_framework.exceptions import PermissionDenied, NotFound
        from django.db import transaction
        
        # Verify league exists
        try:
            league = MiniLeague.objects.get(id=pk)
        except MiniLeague.DoesNotExist:
            raise NotFound('League not found')
        
        # Verify user is league creator
        if league.creator != request.user:
            raise PermissionDenied('Only the league creator can select games')
        
        # Validate request data
        serializer = self.get_serializer(
            data=request.data,
            context={
                'game_week_id': gw_id,
                'mini_league_id': pk,
                'request': request
            }
        )
        serializer.is_valid(raise_exception=True)
        
        game_week = serializer.validated_data['game_week']
        games = serializer.validated_data['games']
        
        # Use transaction to ensure atomicity
        with transaction.atomic():
            # Check if selection already exists
            selection, created = MiniLeagueGameWeek.objects.get_or_create(
                mini_league=league,
                game_week=game_week,
                defaults={'created_by': request.user}
            )
            
            if not created:
                # Modification - handle existing predictions
                # Get currently selected games
                existing_games = set(
                    selection.selected_games.values_list('game_id', flat=True)
                )
                new_games = set(g.id for g in games)
                
                # Games being removed
                removed_games = existing_games - new_games
                
                # Delete predictions for removed games (within this mini-league context)
                if removed_games:
                    # Get all members of the league
                    member_ids = league.memberships.values_list('user_id', flat=True)
                    
                    # Delete predictions for removed games by league members
                    deleted_count = Prediction.objects.filter(
                        user_id__in=member_ids,
                        game_id__in=removed_games
                    ).delete()[0]
                    
                    logger.info(
                        f"Deleted {deleted_count} predictions for removed games in league {pk}"
                    )
                
                # Remove old game selections
                selection.selected_games.all().delete()
            
            # Add new game selections
            game_selections = [
                MiniLeagueGameWeekGame(
                    mini_league_game_week=selection,
                    game=game
                )
                for game in games
            ]
            MiniLeagueGameWeekGame.objects.bulk_create(game_selections)
            
            # Invalidate leaderboard cache
            from .utils import invalidate_mini_league_leaderboard_cache
            invalidate_mini_league_leaderboard_cache(league.id)
        
        # Prepare response
        response_serializer = MiniLeagueGameWeekSerializer(selection)
        
        return Response(
            {
                'message': 'Games selected successfully' if created else 'Game selection updated',
                'selection': response_serializer.data,
                'is_new': created
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
        )


class MiniLeagueGameWeeksView(generics.ListAPIView):
    """
    View for listing game week selections for a mini-league.
    
    GET: Return current, upcoming, and past game week selections (members only)
    """
    permission_classes = [IsAuthenticated]
    
    def list(self, request, pk=None):
        """
        List all game week selections for a mini-league.
        Returns:
        - current: Current game week with selection status
        - upcoming: Future game weeks available for selection
        - past: Historical game weeks with selections
        """
        from .models import MiniLeague, MiniLeagueMembership, GameWeek, MiniLeagueGameWeek
        from rest_framework.exceptions import PermissionDenied, NotFound
        from django.utils import timezone
        
        # Verify league exists
        try:
            league = MiniLeague.objects.get(id=pk)
        except MiniLeague.DoesNotExist:
            raise NotFound('League not found')
        
        # Verify user is a member
        if not MiniLeagueMembership.objects.filter(
            user=request.user,
            league=league
        ).exists():
            raise PermissionDenied('You must be a member to view league game weeks')
        
        now = timezone.now()
        
        # Get current game week (published, deadline not passed)
        current_game_week = GameWeek.objects.filter(
            is_published=True,
            prediction_deadline__gte=now
        ).order_by('prediction_deadline').first()
        
        current_data = None
        if current_game_week:
            try:
                selection = MiniLeagueGameWeek.objects.get(
                    mini_league=league,
                    game_week=current_game_week
                )
                selected_games = [
                    sg.game for sg in selection.selected_games.select_related(
                        'game', 'game__league', 'game__game_week'
                    ).all()
                ]
                current_data = {
                    'game_week': GameWeekBasicSerializer(current_game_week).data,
                    'has_selection': True,
                    'selected_games': GameSerializer(selected_games, many=True).data,
                    'is_locked': selection.is_locked,
                    'selected_at': selection.selected_at,
                    'selected_count': len(selected_games)
                }
            except MiniLeagueGameWeek.DoesNotExist:
                current_data = {
                    'game_week': GameWeekBasicSerializer(current_game_week).data,
                    'has_selection': False,
                    'is_locked': False
                }
        
        # Get upcoming game weeks (published, future deadlines, no current)
        upcoming_game_weeks = GameWeek.objects.filter(
            is_published=True,
            prediction_deadline__gt=now
        ).exclude(
            id=current_game_week.id if current_game_week else None
        ).order_by('prediction_deadline')[:5]
        
        upcoming_data = []
        for gw in upcoming_game_weeks:
            try:
                selection = MiniLeagueGameWeek.objects.get(
                    mini_league=league,
                    game_week=gw
                )
                upcoming_data.append({
                    'game_week': GameWeekBasicSerializer(gw).data,
                    'has_selection': True,
                    'selected_count': selection.selected_games.count()
                })
            except MiniLeagueGameWeek.DoesNotExist:
                upcoming_data.append({
                    'game_week': GameWeekBasicSerializer(gw).data,
                    'has_selection': False
                })
        
        # Get past game weeks with selections (completed or deadline passed)
        past_selections = MiniLeagueGameWeek.objects.filter(
            mini_league=league,
            game_week__prediction_deadline__lt=now
        ).select_related('game_week').order_by('-game_week__week_number')[:10]
        
        past_data = []
        for selection in past_selections:
            selected_games = [
                sg.game for sg in selection.selected_games.select_related(
                    'game', 'game__league', 'game__game_week'
                ).all()
            ]
            past_data.append({
                'game_week': GameWeekBasicSerializer(selection.game_week).data,
                'selected_games': GameSerializer(selected_games, many=True).data,
                'is_locked': True,
                'selected_at': selection.selected_at,
                'selected_count': len(selected_games)
            })
        
        return Response({
            'current': current_data,
            'upcoming': upcoming_data,
            'past': past_data
        })


class MiniLeagueHistoryView(generics.ListAPIView):
    """
    View for retrieving mini-league historical data.
    
    GET: Return paginated historical game weeks with games, results, and member predictions
    
    Query Parameters:
    - page: Page number (default: 1)
    - page_size: Number of game weeks per page (default: 10, max: 100)
    
    Caching:
    - Historical data is cached in Redis for 1 hour
    - Cache is invalidated when game week is completed
    - Cache key format: mini_league_history_{league_id}_page_{page}_size_{page_size}
    
    Requirements: 3.1, 3.2, 3.3, 3.4, 9.4
    """
    permission_classes = [IsAuthenticated]
    
    def list(self, request, pk=None):
        """
        Retrieve paginated historical data for a mini-league.
        
        Returns:
        - count: Total number of historical game weeks
        - page: Current page number
        - page_size: Items per page
        - total_pages: Total number of pages
        - has_next: Boolean indicating if there's a next page
        - has_previous: Boolean indicating if there's a previous page
        - results: List of historical game week data with games and predictions
        """
        from django.core.cache import cache
        from .models import MiniLeague, MiniLeagueMembership
        from .services import MiniLeagueHistoricalDataService
        from .serializers import MiniLeagueHistoryResponseSerializer
        from rest_framework.exceptions import PermissionDenied, NotFound, ValidationError
        
        league_id = pk
        
        # Get pagination parameters
        try:
            page = int(request.query_params.get('page', 1))
            page_size = int(request.query_params.get('page_size', 10))
        except (ValueError, TypeError):
            raise ValidationError({
                'error': 'Invalid pagination parameters',
                'error_code': 'INVALID_PAGINATION'
            })
        
        # Verify league exists
        try:
            league = MiniLeague.objects.get(id=league_id)
        except MiniLeague.DoesNotExist:
            logger.warning(f"Mini-league history request failed - League not found: {league_id}")
            raise NotFound('League not found')
        
        # Verify user is a member before showing history
        if not MiniLeagueMembership.objects.filter(
            user=request.user,
            league_id=league_id
        ).exists():
            logger.warning(
                f"Mini-league history access denied - User: {request.user.id}, "
                f"League: {league_id}, Reason: Not a member"
            )
            raise PermissionDenied('You must be a member to view league history')
        
        # Generate cache key
        cache_key = f'mini_league_history_{league_id}_page_{page}_size_{page_size}'
        
        # Try to get historical data from cache
        historical_data = cache.get(cache_key)
        
        if historical_data is not None:
            logger.debug(
                f"Mini-league history cache hit - League: {league_id}, "
                f"Page: {page}, Size: {page_size}"
            )
            # Serialize and return cached data
            serializer = MiniLeagueHistoryResponseSerializer(historical_data)
            return Response(serializer.data)
        
        # Cache miss - retrieve historical data
        logger.debug(
            f"Mini-league history cache miss - League: {league_id}, "
            f"Page: {page}, Size: {page_size}, retrieving..."
        )
        
        try:
            historical_data = MiniLeagueHistoricalDataService.get_historical_gameweeks(
                mini_league_id=league_id,
                page=page,
                page_size=page_size
            )
        except ValueError as e:
            logger.error(
                f"Mini-league history retrieval failed - League: {league_id}, "
                f"Error: {str(e)}"
            )
            raise ValidationError({
                'error': str(e),
                'error_code': 'INVALID_REQUEST'
            })
        
        # Cache for 1 hour (3600 seconds)
        cache.set(cache_key, historical_data, 3600)
        logger.info(
            f"Mini-league history retrieved and cached - League: {league_id}, "
            f"Page: {page}, Size: {page_size}, Game weeks: {len(historical_data['results'])}"
        )
        
        # Serialize and return
        serializer = MiniLeagueHistoryResponseSerializer(historical_data)
        return Response(serializer.data)


class MiniLeagueMemberStatsView(generics.RetrieveAPIView):
    """
    View for retrieving member statistics in a mini-league.
    
    GET: Return comprehensive statistics for a specific member
    
    Includes:
    - Cumulative stats (total points, correct predictions, accuracy, rank)
    - Game week breakdown with all participated weeks
    - Best and worst performing weeks
    - Average points per game week
    
    Caching:
    - Statistics are cached in Redis for 10 minutes
    - Cache is invalidated when new game week is completed
    - Cache key format: mini_league_member_stats_{league_id}_{user_id}
    
    Permissions:
    - User must be a member of the mini-league
    
    Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 8.1, 8.2, 8.3, 8.4, 8.5
    """
    permission_classes = [IsAuthenticated]
    
    def retrieve(self, request, pk=None, user_id=None):
        """
        Retrieve comprehensive statistics for a member in a mini-league.
        
        Args:
            pk: Mini-league ID
            user_id: User ID to get statistics for
        
        Returns:
            - user: User information
            - cumulative_stats: Overall statistics
            - game_week_breakdown: Per-game-week statistics
            - best_week: Best performing week
            - worst_week: Worst performing week
            - average_points_per_week: Average points across participated weeks
        """
        from django.core.cache import cache
        from .models import MiniLeague, MiniLeagueMembership
        from .services import MiniLeagueMemberStatisticsService
        from .serializers import MiniLeagueMemberStatisticsSerializer
        from rest_framework.exceptions import PermissionDenied, NotFound, ValidationError
        
        league_id = pk
        
        # Verify league exists
        try:
            league = MiniLeague.objects.get(id=league_id)
        except MiniLeague.DoesNotExist:
            logger.warning(f"Mini-league member stats request failed - League not found: {league_id}")
            raise NotFound('League not found')
        
        # Verify requesting user is a member
        if not MiniLeagueMembership.objects.filter(
            user=request.user,
            league_id=league_id
        ).exists():
            logger.warning(
                f"Mini-league member stats access denied - User: {request.user.id}, "
                f"League: {league_id}, Reason: Not a member"
            )
            raise PermissionDenied('You must be a member to view member statistics')
        
        # Generate cache key
        cache_key = f'mini_league_member_stats_{league_id}_{user_id}'
        
        # Try to get statistics from cache
        stats_data = cache.get(cache_key)
        
        if stats_data is not None:
            logger.debug(
                f"Mini-league member stats cache hit - League: {league_id}, "
                f"User: {user_id}"
            )
            # Serialize and return cached data
            serializer = MiniLeagueMemberStatisticsSerializer(stats_data)
            return Response(serializer.data)
        
        # Cache miss - calculate statistics
        logger.debug(
            f"Mini-league member stats cache miss - League: {league_id}, "
            f"User: {user_id}, calculating..."
        )
        
        try:
            stats_data = MiniLeagueMemberStatisticsService.calculate_member_statistics(
                mini_league_id=league_id,
                user_id=user_id
            )
        except ValueError as e:
            logger.error(
                f"Mini-league member stats calculation failed - League: {league_id}, "
                f"User: {user_id}, Error: {str(e)}"
            )
            raise ValidationError({
                'error': str(e),
                'error_code': 'INVALID_REQUEST'
            })
        
        # Cache for 10 minutes (600 seconds)
        cache.set(cache_key, stats_data, 600)
        logger.info(
            f"Mini-league member stats calculated and cached - League: {league_id}, "
            f"User: {user_id}, Rank: {stats_data['cumulative_stats']['rank']}"
        )
        
        # Serialize and return
        serializer = MiniLeagueMemberStatisticsSerializer(stats_data)
        return Response(serializer.data)


# ============================================================================
# API Health and Status Views
# ============================================================================

@api_view(['GET'])
@permission_classes([AllowAny])
def api_health_check(request):
    """
    Health check endpoint for monitoring API availability.

    Returns:
        - 200: API is healthy and available
        - 503: API is unavailable (maintenance or unhealthy)

    Task 8.3: Add API unavailability handling
    Requirements: 8.4
    """
    from .availability_middleware import APIHealthChecker, MaintenanceMode, check_api_availability

    is_available, reason = check_api_availability()

    if not is_available:
        if reason == 'maintenance_mode':
            maintenance_info = MaintenanceMode.get_info()
            return Response(
                {
                    'status': 'maintenance',
                    'available': False,
                    'message': 'System is under maintenance',
                    'maintenance_info': maintenance_info
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
        else:
            return Response(
                {
                    'status': 'unhealthy',
                    'available': False,
                    'message': 'Service temporarily unavailable'
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

    # API is available
    health_status = APIHealthChecker.get_status()

    return Response(
        {
            'status': 'healthy',
            'available': True,
            'message': 'API is operational',
            'health_check': health_status
        },
        status=status.HTTP_200_OK
    )


@api_view(['GET'])
@permission_classes([AllowAny])
def api_status(request):
    """
    Detailed API status endpoint.

    Returns comprehensive status information including:
    - API health
    - Maintenance mode status
    - System information

    Task 8.3: Add API unavailability handling
    Requirements: 8.4
    """
    from .availability_middleware import APIHealthChecker, MaintenanceMode
    from django.db import connection

    health_status = APIHealthChecker.get_status()
    maintenance_info = MaintenanceMode.get_info()

    # Check database connectivity
    db_connected = False
    try:
        connection.ensure_connection()
        db_connected = True
    except Exception as e:
        logger.error(f"Database connection check failed: {str(e)}")

    status_data = {
        'api': {
            'status': health_status['status'],
            'last_check': health_status['last_check'],
        },
        'maintenance': maintenance_info,
        'database': {
            'connected': db_connected
        },
        'timestamp': timezone.now().isoformat()
    }

    # Determine overall status
    if maintenance_info['enabled']:
        overall_status = 'maintenance'
        http_status = status.HTTP_503_SERVICE_UNAVAILABLE
    elif not db_connected or health_status['status'] != 'healthy':
        overall_status = 'degraded'
        http_status = status.HTTP_503_SERVICE_UNAVAILABLE
    else:
        overall_status = 'operational'
        http_status = status.HTTP_200_OK

    status_data['overall_status'] = overall_status

    return Response(status_data, status=http_status)
