"""
Service classes for gamification module.
Handles seasonal rewards, achievements, and related business logic.
"""
from django.db import transaction
from django.db.models import Max, Count, Q, Avg, Subquery, OuterRef
from django.core.cache import cache
from decimal import Decimal
from .models import GameWeek, GameWeekScore, SeasonalAchievement, Prediction, PredictionAnalytics, Game, LeagueScore
from users.models import User
from communities.models import League


class SeasonalRewardsService:
    """
    Service for managing seasonal rewards and achievements.
    Handles game week winner identification and monthly top 10 calculations.
    """

    @staticmethod
    def identify_gameweek_winners(game_week_id):
        """
        Identify the user(s) with the highest score for a game week.
        Handles tie scenarios where multiple users have the same highest score.

        Args:
            game_week_id: ID of the GameWeek to identify winners for

        Returns:
            dict with:
                - game_week: GameWeek instance
                - winners: List of User instances who won
                - winning_score: The highest score achieved
                - is_tie: Boolean indicating if there was a tie
        """
        try:
            game_week = GameWeek.objects.get(id=game_week_id)
        except GameWeek.DoesNotExist:
            raise ValueError(f"GameWeek with id {game_week_id} does not exist")

        # Get the highest score for this game week
        highest_score_data = GameWeekScore.objects.filter(
            game_week=game_week
        ).aggregate(Max('total_points'))

        highest_score = highest_score_data['total_points__max']

        if highest_score is None or highest_score == 0:
            # No scores recorded or all scores are 0
            return {
                'game_week': game_week,
                'winners': [],
                'winning_score': 0,
                'is_tie': False
            }

        # Get all users with the highest score (handles ties)
        winning_scores = GameWeekScore.objects.filter(
            game_week=game_week,
            total_points=highest_score
        ).select_related('user')

        winners = [score.user for score in winning_scores]
        is_tie = len(winners) > 1

        return {
            'game_week': game_week,
            'winners': winners,
            'winning_score': highest_score,
            'is_tie': is_tie
        }

    @staticmethod
    def award_gameweek_achievement(user_ids, game_week_id):
        """
        Award game week winner achievement to specified users.
        Creates SeasonalAchievement records and triggers winner notifications.

        Args:
            user_ids: List of user IDs who won the game week
            game_week_id: ID of the GameWeek that was won

        Returns:
            dict with:
                - achievements_created: Number of achievements created
                - achievements: List of created SeasonalAchievement instances
                - notifications_sent: Number of notifications sent
        """
        if not user_ids:
            return {
                'achievements_created': 0,
                'achievements': [],
                'notifications_sent': 0
            }

        try:
            game_week = GameWeek.objects.get(id=game_week_id)
        except GameWeek.DoesNotExist:
            raise ValueError(f"GameWeek with id {game_week_id} does not exist")

        # Get the winning score for this game week
        winning_scores = GameWeekScore.objects.filter(
            game_week=game_week,
            user_id__in=user_ids
        )

        # Create achievements in bulk
        achievements_to_create = []
        for score in winning_scores:
            # Check if achievement already exists to avoid duplicates
            existing = SeasonalAchievement.objects.filter(
                user=score.user,
                achievement_type='gameweek_winner',
                game_week=game_week
            ).exists()

            if not existing:
                achievements_to_create.append(
                    SeasonalAchievement(
                        user=score.user,
                        achievement_type='gameweek_winner',
                        game_week=game_week,
                        points_earned=score.total_points
                    )
                )

        # Bulk create achievements
        with transaction.atomic():
            created_achievements = SeasonalAchievement.objects.bulk_create(
                achievements_to_create
            )

        # Trigger notifications for each winner
        notifications_sent = 0
        for achievement in created_achievements:
            try:
                from notifications.utils import create_notification
                create_notification(
                    user=achievement.user,
                    notification_type='gameweek',
                    title='🏆 Game Week Winner!',
                    message=f'Congratulations! You won Game Week {game_week.week_number} with {achievement.points_earned} points!',
                    link=f'/profile/{achievement.user.id}'
                )
                notifications_sent += 1
            except Exception as e:
                # Log error but don't fail the entire operation
                print(f"Error sending notification to user {achievement.user.id}: {e}")

        return {
            'achievements_created': len(created_achievements),
            'achievements': created_achievements,
            'notifications_sent': notifications_sent
        }

    @staticmethod
    def calculate_monthly_top10(year, month):
        """
        Calculate the top 10 users by cumulative points earned during a specific month.
        Aggregates points from all game weeks that were calculated in that month.

        Args:
            year: Year (e.g., 2024)
            month: Month (1-12)

        Returns:
            dict with:
                - year: Year
                - month: Month
                - top_users: List of dicts with user, total_points, and rank (1-10)
        """
        from django.db.models import Sum
        from datetime import date

        # Validate month
        if not (1 <= month <= 12):
            raise ValueError(f"Month must be between 1 and 12, got {month}")

        # Get the first and last day of the month
        first_day = date(year, month, 1)
        if month == 12:
            last_day = date(year + 1, 1, 1)
        else:
            last_day = date(year, month + 1, 1)

        # Get all GameWeekScores calculated during this month
        # We use calculated_at to determine which month the points were earned
        monthly_scores = GameWeekScore.objects.filter(
            calculated_at__gte=first_day,
            calculated_at__lt=last_day
        ).values('user').annotate(
            total_monthly_points=Sum('total_points')
        ).order_by('-total_monthly_points')[:10]

        # Build the result with user details and rankings
        top_users = []
        for rank, score_data in enumerate(monthly_scores, start=1):
            try:
                user = User.objects.get(id=score_data['user'])
                top_users.append({
                    'user': user,
                    'total_points': score_data['total_monthly_points'],
                    'rank': rank
                })
            except User.DoesNotExist:
                # Skip if user no longer exists
                continue

        return {
            'year': year,
            'month': month,
            'top_users': top_users
        }

    @staticmethod
    def award_monthly_achievements(user_rankings, year, month):
        """
        Award monthly top 10 achievements to users.
        Creates SeasonalAchievement records with rank information (1-10).

        Args:
            user_rankings: List of dicts with 'user', 'total_points', and 'rank' keys
            year: Year of the achievement
            month: Month of the achievement (1-12)

        Returns:
            dict with:
                - achievements_created: Number of achievements created
                - achievements: List of created SeasonalAchievement instances
                - notifications_sent: Number of notifications sent
        """
        from datetime import date

        if not user_rankings:
            return {
                'achievements_created': 0,
                'achievements': [],
                'notifications_sent': 0
            }

        # Validate month
        if not (1 <= month <= 12):
            raise ValueError(f"Month must be between 1 and 12, got {month}")

        # Create date for the first day of the month (for storage)
        month_date = date(year, month, 1)

        # Create achievements in bulk
        achievements_to_create = []
        for ranking in user_rankings:
            user = ranking['user']
            rank = ranking['rank']
            points = ranking['total_points']

            # Check if achievement already exists to avoid duplicates
            existing = SeasonalAchievement.objects.filter(
                user=user,
                achievement_type='monthly_top10',
                month=month_date
            ).exists()

            if not existing:
                achievements_to_create.append(
                    SeasonalAchievement(
                        user=user,
                        achievement_type='monthly_top10',
                        month=month_date,
                        rank=rank,
                        points_earned=points
                    )
                )

        # Bulk create achievements
        with transaction.atomic():
            created_achievements = SeasonalAchievement.objects.bulk_create(
                achievements_to_create
            )

        # Trigger notifications for each top 10 user
        notifications_sent = 0
        month_name = month_date.strftime('%B %Y')

        for achievement in created_achievements:
            try:
                from notifications.utils import create_notification

                # Create personalized message based on rank
                if achievement.rank == 1:
                    title = '🥇 Monthly Champion!'
                    message = f'Congratulations! You ranked #1 in {month_name} with {achievement.points_earned} points!'
                elif achievement.rank == 2:
                    title = '🥈 Monthly Runner-Up!'
                    message = f'Amazing! You ranked #2 in {month_name} with {achievement.points_earned} points!'
                elif achievement.rank == 3:
                    title = '🥉 Monthly Top 3!'
                    message = f'Excellent! You ranked #3 in {month_name} with {achievement.points_earned} points!'
                else:
                    title = '⭐ Monthly Top 10!'
                    message = f'Great job! You ranked #{achievement.rank} in {month_name} with {achievement.points_earned} points!'

                create_notification(
                    user=achievement.user,
                    notification_type='gameweek',
                    title=title,
                    message=message,
                    link=f'/profile/{achievement.user.id}'
                )
                notifications_sent += 1
            except Exception as e:
                # Log error but don't fail the entire operation
                print(f"Error sending notification to user {achievement.user.id}: {e}")

        return {
            'achievements_created': len(created_achievements),
            'achievements': created_achievements,
            'notifications_sent': notifications_sent
        }



class AnalyticsService:
    """
    Service for calculating and managing prediction analytics.
    Handles accuracy calculations, streaks, and performance metrics.
    """

    @staticmethod
    def calculate_user_analytics(user_id):
        """
        Calculate all analytics for a specific user.
        Updates or creates PredictionAnalytics record with comprehensive statistics.

        Args:
            user_id: ID of the User to calculate analytics for

        Returns:
            PredictionAnalytics instance with updated statistics
        """
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            raise ValueError(f"User with id {user_id} does not exist")

        # Get or create analytics record
        analytics, created = PredictionAnalytics.objects.get_or_create(user=user)

        # Get all predictions for completed games
        completed_predictions = Prediction.objects.filter(
            user=user,
            game__is_completed=True,
            is_correct__isnull=False
        ).select_related('game', 'game__league')

        # Calculate overall statistics
        total_predictions = completed_predictions.count()
        correct_predictions = completed_predictions.filter(is_correct=True).count()

        analytics.total_predictions = total_predictions
        analytics.correct_predictions = correct_predictions

        if total_predictions > 0:
            analytics.accuracy_percentage = Decimal(
                (correct_predictions / total_predictions) * 100
            ).quantize(Decimal('0.01'))
        else:
            analytics.accuracy_percentage = Decimal('0.00')

        # Calculate league-specific accuracy
        analytics.epl_accuracy = AnalyticsService._calculate_league_accuracy(
            completed_predictions, 'EPL'
        )
        analytics.laliga_accuracy = AnalyticsService._calculate_league_accuracy(
            completed_predictions, 'LAL'
        )
        analytics.seriea_accuracy = AnalyticsService._calculate_league_accuracy(
            completed_predictions, 'SA'
        )
        analytics.bundesliga_accuracy = AnalyticsService._calculate_league_accuracy(
            completed_predictions, 'BL'
        )
        analytics.ligue1_accuracy = AnalyticsService._calculate_league_accuracy(
            completed_predictions, 'L1'
        )

        # Calculate prediction type accuracy
        analytics.home_win_accuracy = AnalyticsService._calculate_prediction_type_accuracy(
            completed_predictions, '1'
        )
        analytics.draw_accuracy = AnalyticsService._calculate_prediction_type_accuracy(
            completed_predictions, 'X'
        )
        analytics.away_win_accuracy = AnalyticsService._calculate_prediction_type_accuracy(
            completed_predictions, '2'
        )

        # Calculate highest game week score
        highest_score_data = GameWeekScore.objects.filter(
            user=user
        ).order_by('-total_points').first()

        if highest_score_data:
            analytics.highest_gameweek_score = highest_score_data.total_points
            analytics.highest_gameweek = highest_score_data.game_week
        else:
            analytics.highest_gameweek_score = 0
            analytics.highest_gameweek = None

        analytics.save()
        return analytics

    @staticmethod
    def _calculate_league_accuracy(predictions_queryset, league_code):
        """
        Calculate accuracy for a specific league.

        Args:
            predictions_queryset: QuerySet of Prediction objects
            league_code: League code (e.g., 'EPL', 'LAL')

        Returns:
            Decimal: Accuracy percentage for the league
        """
        league_predictions = predictions_queryset.filter(
            game__league__code=league_code
        )

        total = league_predictions.count()
        if total == 0:
            return Decimal('0.00')

        correct = league_predictions.filter(is_correct=True).count()
        accuracy = (correct / total) * 100

        return Decimal(accuracy).quantize(Decimal('0.01'))

    @staticmethod
    def _calculate_prediction_type_accuracy(predictions_queryset, result_type):
        """
        Calculate accuracy for a specific prediction type.

        Args:
            predictions_queryset: QuerySet of Prediction objects
            result_type: Result type ('1', 'X', '2')

        Returns:
            Decimal: Accuracy percentage for the prediction type
        """
        type_predictions = predictions_queryset.filter(
            predicted_result=result_type
        )

        total = type_predictions.count()
        if total == 0:
            return Decimal('0.00')

        correct = type_predictions.filter(is_correct=True).count()
        accuracy = (correct / total) * 100

        return Decimal(accuracy).quantize(Decimal('0.01'))

    @staticmethod
    def find_longest_streak(user_id):
        """
        Find the longest streak of consecutive correct predictions for a user.
        Also calculates the current streak (positive for correct, negative for incorrect).

        Args:
            user_id: ID of the User to calculate streaks for

        Returns:
            dict with:
                - longest_streak: Longest consecutive correct predictions
                - current_streak: Current streak (positive=correct, negative=incorrect, 0=none)
        """
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            raise ValueError(f"User with id {user_id} does not exist")

        # Get all predictions for completed games, ordered by submission time
        predictions = Prediction.objects.filter(
            user=user,
            game__is_completed=True,
            is_correct__isnull=False
        ).order_by('submitted_at').values_list('is_correct', flat=True)

        if not predictions:
            return {
                'longest_streak': 0,
                'current_streak': 0
            }

        # Calculate streaks
        longest_streak = 0
        current_correct_streak = 0
        current_streak = 0

        for is_correct in predictions:
            if is_correct:
                current_correct_streak += 1
                current_streak = current_correct_streak
                longest_streak = max(longest_streak, current_correct_streak)
            else:
                current_correct_streak = 0
                # For current streak, we track negative for incorrect
                if current_streak > 0:
                    current_streak = -1
                else:
                    current_streak -= 1

        # Update analytics record
        try:
            analytics = PredictionAnalytics.objects.get(user=user)
            analytics.longest_correct_streak = longest_streak
            analytics.current_streak = current_streak
            analytics.save(update_fields=['longest_correct_streak', 'current_streak', 'last_calculated'])
        except PredictionAnalytics.DoesNotExist:
            # Create analytics if it doesn't exist
            analytics = PredictionAnalytics.objects.create(
                user=user,
                longest_correct_streak=longest_streak,
                current_streak=current_streak
            )

        return {
            'longest_streak': longest_streak,
            'current_streak': current_streak
        }

    @staticmethod
    def calculate_accuracy_trend(user_id, weeks=10):
        """
        Calculate accuracy trend over the last N game weeks.
        Returns time-series data showing accuracy per game week.

        Args:
            user_id: ID of the User to calculate trend for
            weeks: Number of recent game weeks to include (default: 10)

        Returns:
            list of dicts with:
                - game_week: GameWeek instance
                - week_number: Week number
                - total_predictions: Number of predictions made
                - correct_predictions: Number of correct predictions
                - accuracy: Accuracy percentage for that week
        """
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            raise ValueError(f"User with id {user_id} does not exist")

        # Get the last N completed game weeks
        completed_game_weeks = GameWeek.objects.filter(
            is_completed=True
        ).order_by('-season', '-week_number')[:weeks]

        # Reverse to get chronological order
        completed_game_weeks = list(reversed(completed_game_weeks))

        trend_data = []

        for game_week in completed_game_weeks:
            # Get all predictions for this game week
            predictions = Prediction.objects.filter(
                user=user,
                game__game_week=game_week,
                game__is_completed=True,
                is_correct__isnull=False
            )

            total = predictions.count()
            correct = predictions.filter(is_correct=True).count()

            if total > 0:
                accuracy = Decimal((correct / total) * 100).quantize(Decimal('0.01'))
            else:
                accuracy = Decimal('0.00')

            trend_data.append({
                'game_week_id': game_week.id,
                'week_number': game_week.week_number,
                'season': game_week.season,
                'total_predictions': total,
                'correct_predictions': correct,
                'accuracy': float(accuracy)
            })

        return trend_data

    @staticmethod
    def get_platform_average_accuracy():
        """
        Calculate platform-wide average prediction accuracy.
        Aggregates all user predictions to determine overall platform performance.
        Results are cached for performance.

        Returns:
            dict with:
                - total_predictions: Total predictions across all users
                - correct_predictions: Total correct predictions
                - average_accuracy: Platform-wide accuracy percentage
                - total_users: Number of users who have made predictions
        """
        from django.core.cache import cache

        # Try to get from cache first (1 hour TTL)
        cache_key = 'platform_average_accuracy'
        cached_result = cache.get(cache_key)

        if cached_result is not None:
            return cached_result

        # Calculate platform statistics
        all_predictions = Prediction.objects.filter(
            game__is_completed=True,
            is_correct__isnull=False
        )

        total_predictions = all_predictions.count()
        correct_predictions = all_predictions.filter(is_correct=True).count()

        # Count unique users who have made predictions
        total_users = all_predictions.values('user').distinct().count()

        if total_predictions > 0:
            average_accuracy = Decimal(
                (correct_predictions / total_predictions) * 100
            ).quantize(Decimal('0.01'))
        else:
            average_accuracy = Decimal('0.00')

        result = {
            'total_predictions': total_predictions,
            'correct_predictions': correct_predictions,
            'average_accuracy': float(average_accuracy),
            'total_users': total_users
        }

        # Cache for 1 hour (3600 seconds)
        cache.set(cache_key, result, 3600)

        return result



class ScoringService:
    """
    Service for managing prediction scoring and validation.
    Handles score calculation verification and consistency checks.
    """

    @staticmethod
    def verify_gameweek_scores(gameweek_id):
        """
        Verify that all scores for a game week are calculated correctly.
        Checks for consistency between predictions, game week scores, and cumulative scores.

        Args:
            gameweek_id: ID of the GameWeek to verify

        Returns:
            dict with:
                - is_valid: Boolean indicating if all scores are correct
                - errors: List of error messages if any inconsistencies found
                - summary: Dict with score statistics
        """
        from django.db.models import Sum, Count

        try:
            gameweek = GameWeek.objects.get(id=gameweek_id)
        except GameWeek.DoesNotExist:
            return {
                'is_valid': False,
                'errors': [f'GameWeek with id {gameweek_id} does not exist'],
                'summary': {}
            }

        errors = []

        # Get all game week scores
        gameweek_scores = GameWeekScore.objects.filter(game_week=gameweek)

        for gw_score in gameweek_scores:
            user = gw_score.user

            # Calculate expected points from predictions
            predictions = Prediction.objects.filter(
                user=user,
                game__game_week=gameweek
            )

            expected_points = sum(p.points_earned for p in predictions)
            expected_correct = predictions.filter(is_correct=True).count()

            # Check if game week score matches
            if gw_score.total_points != expected_points:
                errors.append(
                    f"User {user.username} (ID: {user.id}): "
                    f"GameWeekScore shows {gw_score.total_points} points, "
                    f"but predictions sum to {expected_points} points"
                )

            if gw_score.correct_predictions != expected_correct:
                errors.append(
                    f"User {user.username} (ID: {user.id}): "
                    f"GameWeekScore shows {gw_score.correct_predictions} correct, "
                    f"but predictions show {expected_correct} correct"
                )

        # Get summary statistics
        total_predictions = Prediction.objects.filter(game__game_week=gameweek).count()
        total_correct = Prediction.objects.filter(
            game__game_week=gameweek,
            is_correct=True
        ).count()
        total_points_awarded = Prediction.objects.filter(
            game__game_week=gameweek
        ).aggregate(total=Sum('points_earned'))['total'] or 0

        summary = {
            'gameweek_id': gameweek_id,
            'week_number': gameweek.week_number,
            'total_predictions': total_predictions,
            'total_correct': total_correct,
            'total_points_awarded': total_points_awarded,
            'users_with_scores': gameweek_scores.count()
        }

        return {
            'is_valid': len(errors) == 0,
            'errors': errors,
            'summary': summary
        }

    @staticmethod
    def recalculate_user_cumulative_score(user_id):
        """
        Recalculate a user's total cumulative score from scratch.
        Useful for fixing score inconsistencies.

        Args:
            user_id: ID of the User to recalculate

        Returns:
            dict with:
                - old_score: Previous cumulative score
                - new_score: Recalculated cumulative score
                - difference: Difference between old and new
                - was_corrected: Boolean indicating if correction was needed
        """
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            raise ValueError(f"User with id {user_id} does not exist")

        old_score = user.total_cumulative_score

        # Calculate actual total from all game week scores
        from django.db.models import Sum
        actual_total = GameWeekScore.objects.filter(
            user=user
        ).aggregate(total=Sum('total_points'))['total'] or 0

        difference = actual_total - old_score
        was_corrected = difference != 0

        if was_corrected:
            user.total_cumulative_score = actual_total
            user.save()

        return {
            'user_id': user_id,
            'username': user.username,
            'old_score': old_score,
            'new_score': actual_total,
            'difference': difference,
            'was_corrected': was_corrected
        }


class LeaderboardService:
    """
    Service for managing leaderboards with Redis caching.
    Handles global and league-specific leaderboards with tiebreaker logic.
    """

    # Cache TTL in seconds (5 minutes)
    CACHE_TTL = 300

    # Cache key prefixes
    GLOBAL_LEADERBOARD_KEY = 'leaderboard:global'
    LEAGUE_LEADERBOARD_KEY_PREFIX = 'leaderboard:league'

    @staticmethod
    def get_global_leaderboard(limit=100, use_cache=True):
        """
        Get global leaderboard ranked by Total Cumulative Score.
        Returns top users with rank, username, profile picture, badge, and total points.
        Uses Redis cache with 5-minute TTL.

        Args:
            limit: Maximum number of users to return (default: 100)
            use_cache: Whether to use cached data (default: True)

        Returns:
            list of dicts with:
                - rank: User's rank (1-based)
                - user_id: User ID
                - username: Username
                - profile_picture: Profile picture URL
                - current_badge: Current badge tier
                - total_points: Total cumulative score
                - recent_gameweek_score: Most recent game week score (for tiebreaker)
        """
        cache_key = f'{LeaderboardService.GLOBAL_LEADERBOARD_KEY}:{limit}'

        # Try to get from cache if enabled
        if use_cache:
            cached_data = cache.get(cache_key)
            if cached_data is not None:
                return cached_data

        # Subquery to get most recent game week score for tie-breaking
        recent_score_subquery = GameWeekScore.objects.filter(
            user=OuterRef('pk')
        ).order_by('-game_week__week_number', '-game_week__season').values('total_points')[:1]

        # Subquery to get most recent prediction timestamp for tertiary tiebreaker
        recent_prediction_subquery = Prediction.objects.filter(
            user=OuterRef('pk')
        ).order_by('-submitted_at').values('submitted_at')[:1]

        # Get top users with tiebreaker logic
        top_users = User.objects.annotate(
            recent_gameweek_score=Subquery(recent_score_subquery),
            recent_prediction_time=Subquery(recent_prediction_subquery)
        ).order_by(
            '-total_cumulative_score',
            '-recent_gameweek_score',
            'recent_prediction_time'  # Earlier is better
        )[:limit]

        # Build leaderboard data
        leaderboard_data = []
        for rank, user in enumerate(top_users, start=1):
            leaderboard_data.append({
                'rank': rank,
                'user_id': user.id,
                'username': user.username,
                'profile_picture': user.profile_picture.url if user.profile_picture else None,
                'current_badge': user.current_badge,
                'total_points': user.total_cumulative_score,
                'recent_gameweek_score': user.recent_gameweek_score or 0
            })

        # Cache the result
        cache.set(cache_key, leaderboard_data, LeaderboardService.CACHE_TTL)

        return leaderboard_data

    @staticmethod
    def get_user_rank(user_id, leaderboard_type='global', league_code=None):
        """
        Get a specific user's rank on the leaderboard.

        Args:
            user_id: ID of the user
            leaderboard_type: Type of leaderboard ('global' or 'league')
            league_code: League code (required if leaderboard_type is 'league')

        Returns:
            dict with:
                - rank: User's rank
                - user_id: User ID
                - username: Username
                - profile_picture: Profile picture URL
                - current_badge: Current badge tier
                - total_points: Total points
                - recent_gameweek_score: Most recent game week score
        """
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            raise ValueError(f"User with id {user_id} does not exist")

        if leaderboard_type == 'global':
            return LeaderboardService._get_global_user_rank(user)
        elif leaderboard_type == 'league':
            if not league_code:
                raise ValueError("league_code is required for league leaderboard")
            return LeaderboardService._get_league_user_rank(user, league_code)
        else:
            raise ValueError(f"Invalid leaderboard_type: {leaderboard_type}")

    @staticmethod
    def _get_global_user_rank(user):
        """
        Calculate a user's rank on the global leaderboard.

        Args:
            user: User instance

        Returns:
            dict with user's rank and details
        """
        # Subquery to get most recent game week score
        recent_score_subquery = GameWeekScore.objects.filter(
            user=OuterRef('pk')
        ).order_by('-game_week__week_number', '-game_week__season').values('total_points')[:1]

        # Subquery to get most recent prediction timestamp
        recent_prediction_subquery = Prediction.objects.filter(
            user=OuterRef('pk')
        ).order_by('-submitted_at').values('submitted_at')[:1]

        # Get user's recent scores
        user_recent_score = GameWeekScore.objects.filter(
            user=user
        ).order_by('-game_week__week_number', '-game_week__season').first()

        user_recent_prediction = Prediction.objects.filter(
            user=user
        ).order_by('-submitted_at').first()

        # Count users above this user using tiebreaker logic
        users_above = User.objects.annotate(
            recent_gameweek_score=Subquery(recent_score_subquery),
            recent_prediction_time=Subquery(recent_prediction_subquery)
        ).filter(
            Q(total_cumulative_score__gt=user.total_cumulative_score) |
            Q(
                total_cumulative_score=user.total_cumulative_score,
                recent_gameweek_score__gt=(user_recent_score.total_points if user_recent_score else 0)
            ) |
            Q(
                total_cumulative_score=user.total_cumulative_score,
                recent_gameweek_score=(user_recent_score.total_points if user_recent_score else 0),
                recent_prediction_time__lt=(user_recent_prediction.submitted_at if user_recent_prediction else None)
            )
        ).count()

        rank = users_above + 1

        return {
            'rank': rank,
            'user_id': user.id,
            'username': user.username,
            'profile_picture': user.profile_picture.url if user.profile_picture else None,
            'current_badge': user.current_badge,
            'total_points': user.total_cumulative_score,
            'recent_gameweek_score': user_recent_score.total_points if user_recent_score else 0
        }

    @staticmethod
    def _get_league_user_rank(user, league_code):
        """
        Calculate a user's rank on a league-specific leaderboard.

        Args:
            user: User instance
            league_code: League code

        Returns:
            dict with user's rank and details
        """
        try:
            league = League.objects.get(code=league_code.upper())
        except League.DoesNotExist:
            raise ValueError(f"League with code {league_code} does not exist")

        try:
            user_league_score = LeagueScore.objects.get(user=user, league=league)
        except LeagueScore.DoesNotExist:
            # User has no score for this league
            return None

        # Subquery to get most recent game week score
        recent_score_subquery = GameWeekScore.objects.filter(
            user=OuterRef('user')
        ).order_by('-game_week__week_number', '-game_week__season').values('total_points')[:1]

        # Subquery to get most recent prediction timestamp
        recent_prediction_subquery = Prediction.objects.filter(
            user=OuterRef('user')
        ).order_by('-submitted_at').values('submitted_at')[:1]

        # Get user's recent scores
        user_recent_score = GameWeekScore.objects.filter(
            user=user
        ).order_by('-game_week__week_number', '-game_week__season').first()

        user_recent_prediction = Prediction.objects.filter(
            user=user
        ).order_by('-submitted_at').first()

        # Count league scores above this user
        users_above = LeagueScore.objects.filter(
            league=league
        ).annotate(
            recent_gameweek_score=Subquery(recent_score_subquery),
            recent_prediction_time=Subquery(recent_prediction_subquery)
        ).filter(
            Q(total_points__gt=user_league_score.total_points) |
            Q(
                total_points=user_league_score.total_points,
                recent_gameweek_score__gt=(user_recent_score.total_points if user_recent_score else 0)
            ) |
            Q(
                total_points=user_league_score.total_points,
                recent_gameweek_score=(user_recent_score.total_points if user_recent_score else 0),
                recent_prediction_time__lt=(user_recent_prediction.submitted_at if user_recent_prediction else None)
            )
        ).count()

        rank = users_above + 1

        return {
            'rank': rank,
            'user_id': user.id,
            'username': user.username,
            'profile_picture': user.profile_picture.url if user.profile_picture else None,
            'current_badge': user.current_badge,
            'total_points': user_league_score.total_points,
            'recent_gameweek_score': user_recent_score.total_points if user_recent_score else 0
        }


    @staticmethod
    def get_league_leaderboard(league_code, limit=100, use_cache=True):
        """
        Get league-specific leaderboard.
        Returns top users ranked by points earned from that league's games.
        Uses Redis cache with 5-minute TTL and league-specific cache keys.

        Args:
            league_code: League code (e.g., 'EPL', 'LAL', 'SA', 'BL', 'L1')
            limit: Maximum number of users to return (default: 100)
            use_cache: Whether to use cached data (default: True)

        Returns:
            dict with:
                - league: Dict with league code and name
                - leaderboard: List of dicts with rank, user details, and points
        """
        # Validate league
        try:
            league = League.objects.get(code=league_code.upper())
        except League.DoesNotExist:
            raise ValueError(f"League with code {league_code} does not exist")

        cache_key = f'{LeaderboardService.LEAGUE_LEADERBOARD_KEY_PREFIX}:{league.code}:{limit}'

        # Try to get from cache if enabled
        if use_cache:
            cached_data = cache.get(cache_key)
            if cached_data is not None:
                return cached_data

        # Subquery to get most recent game week score for tie-breaking
        recent_score_subquery = GameWeekScore.objects.filter(
            user=OuterRef('user')
        ).order_by('-game_week__week_number', '-game_week__season').values('total_points')[:1]

        # Subquery to get most recent prediction timestamp for tertiary tiebreaker
        recent_prediction_subquery = Prediction.objects.filter(
            user=OuterRef('user')
        ).order_by('-submitted_at').values('submitted_at')[:1]

        # Get top league scores with tiebreaker logic
        top_league_scores = LeagueScore.objects.filter(
            league=league
        ).select_related('user').annotate(
            recent_gameweek_score=Subquery(recent_score_subquery),
            recent_prediction_time=Subquery(recent_prediction_subquery)
        ).order_by(
            '-total_points',
            '-recent_gameweek_score',
            'recent_prediction_time'  # Earlier is better
        )[:limit]

        # Build leaderboard data
        leaderboard_data = []
        for rank, league_score in enumerate(top_league_scores, start=1):
            user = league_score.user
            leaderboard_data.append({
                'rank': rank,
                'user_id': user.id,
                'username': user.username,
                'profile_picture': user.profile_picture.url if user.profile_picture else None,
                'current_badge': user.current_badge,
                'total_points': league_score.total_points,
                'recent_gameweek_score': league_score.recent_gameweek_score or 0
            })

        result = {
            'league': {
                'code': league.code,
                'name': league.name
            },
            'leaderboard': leaderboard_data
        }

        # Cache the result
        cache.set(cache_key, result, LeaderboardService.CACHE_TTL)

        return result


    @staticmethod
    def calculate_rank_with_tiebreakers(user, comparison_users, score_field='total_cumulative_score'):
        """
        Calculate a user's rank among a set of users using three-level tiebreaker logic.

        Tiebreaker rules (in order):
        1. Primary: Total score (higher is better)
        2. Secondary: Most recent game week score (higher is better)
        3. Tertiary: Timestamp of most recent prediction (earlier is better)

        Args:
            user: User instance to rank
            comparison_users: QuerySet of users to compare against
            score_field: Field name to use for primary comparison (default: 'total_cumulative_score')

        Returns:
            int: User's rank (1-based)
        """
        # Get user's scores for comparison
        user_recent_score = GameWeekScore.objects.filter(
            user=user
        ).order_by('-game_week__week_number', '-game_week__season').first()

        user_recent_prediction = Prediction.objects.filter(
            user=user
        ).order_by('-submitted_at').first()

        # Get the score value for the user
        if score_field == 'total_cumulative_score':
            user_score = user.total_cumulative_score
        else:
            # For league scores, get from LeagueScore model
            user_score = getattr(user, score_field, 0)

        # Subqueries for tiebreaker fields
        recent_score_subquery = GameWeekScore.objects.filter(
            user=OuterRef('pk') if score_field == 'total_cumulative_score' else OuterRef('user')
        ).order_by('-game_week__week_number', '-game_week__season').values('total_points')[:1]

        recent_prediction_subquery = Prediction.objects.filter(
            user=OuterRef('pk') if score_field == 'total_cumulative_score' else OuterRef('user')
        ).order_by('-submitted_at').values('submitted_at')[:1]

        # Build filter conditions for tiebreaker logic
        filter_conditions = Q(**{f'{score_field}__gt': user_score})

        # Level 2: Same score, higher recent game week score
        filter_conditions |= Q(
            **{score_field: user_score},
            recent_gameweek_score__gt=(user_recent_score.total_points if user_recent_score else 0)
        )

        # Level 3: Same score, same recent game week score, earlier prediction
        # Only apply if user has a recent prediction
        if user_recent_prediction:
            filter_conditions |= Q(
                **{score_field: user_score},
                recent_gameweek_score=(user_recent_score.total_points if user_recent_score else 0),
                recent_prediction_time__lt=user_recent_prediction.submitted_at,
                recent_prediction_time__isnull=False
            )

        # Count users that rank higher using tiebreaker logic
        users_above = comparison_users.annotate(
            recent_gameweek_score=Subquery(recent_score_subquery),
            recent_prediction_time=Subquery(recent_prediction_subquery)
        ).filter(filter_conditions).count()

        return users_above + 1


    @staticmethod
    def invalidate_leaderboard_cache():
        """
        Invalidate all leaderboard caches.
        Should be called after score calculations complete to ensure fresh data.
        Invalidates both global and all league-specific caches.

        Returns:
            dict with:
                - invalidated_keys: List of cache keys that were invalidated
                - success: Boolean indicating if invalidation was successful
        """
        invalidated_keys = []

        try:
            # Invalidate global leaderboard caches (different limits)
            for limit in [10, 50, 100, 200]:
                cache_key = f'{LeaderboardService.GLOBAL_LEADERBOARD_KEY}:{limit}'
                cache.delete(cache_key)
                invalidated_keys.append(cache_key)

            # Invalidate league leaderboard caches for all leagues
            leagues = League.objects.all()
            for league in leagues:
                for limit in [10, 50, 100, 200]:
                    cache_key = f'{LeaderboardService.LEAGUE_LEADERBOARD_KEY_PREFIX}:{league.code}:{limit}'
                    cache.delete(cache_key)
                    invalidated_keys.append(cache_key)

            return {
                'invalidated_keys': invalidated_keys,
                'success': True
            }
        except Exception as e:
            return {
                'invalidated_keys': invalidated_keys,
                'success': False,
                'error': str(e)
            }

    @staticmethod
    def invalidate_global_cache():
        """
        Invalidate only global leaderboard caches.

        Returns:
            dict with invalidated keys and success status
        """
        invalidated_keys = []

        try:
            for limit in [10, 50, 100, 200]:
                cache_key = f'{LeaderboardService.GLOBAL_LEADERBOARD_KEY}:{limit}'
                cache.delete(cache_key)
                invalidated_keys.append(cache_key)

            return {
                'invalidated_keys': invalidated_keys,
                'success': True
            }
        except Exception as e:
            return {
                'invalidated_keys': invalidated_keys,
                'success': False,
                'error': str(e)
            }

    @staticmethod
    def invalidate_league_cache(league_code):
        """
        Invalidate cache for a specific league leaderboard.

        Args:
            league_code: League code to invalidate cache for

        Returns:
            dict with invalidated keys and success status
        """
        invalidated_keys = []

        try:
            # Validate league exists
            league = League.objects.get(code=league_code.upper())

            for limit in [10, 50, 100, 200]:
                cache_key = f'{LeaderboardService.LEAGUE_LEADERBOARD_KEY_PREFIX}:{league.code}:{limit}'
                cache.delete(cache_key)
                invalidated_keys.append(cache_key)

            return {
                'invalidated_keys': invalidated_keys,
                'success': True
            }
        except League.DoesNotExist:
            return {
                'invalidated_keys': invalidated_keys,
                'success': False,
                'error': f'League {league_code} does not exist'
            }
        except Exception as e:
            return {
                'invalidated_keys': invalidated_keys,
                'success': False,
                'error': str(e)
            }


class MiniLeagueGameSelectionService:
    """
    Service for managing mini-league game selections per game week.
    Handles game selection, validation, modification, and deadline enforcement.
    """

    @staticmethod
    def select_games_for_gameweek(mini_league_id, game_week_id, game_ids, creator_id):
        """
        Select games for a mini-league's game week.
        Creates or updates game selections with validation.

        Validation rules:
        - User must be the league creator
        - Game week must be published
        - Prediction deadline must not have passed
        - Game count must be between 3 and 15
        - All games must belong to the specified game week
        - All games must be marked as is_selected_for_prediction=True

        Args:
            mini_league_id: ID of the MiniLeague
            game_week_id: ID of the GameWeek
            game_ids: List of Game IDs to select (3-15 games)
            creator_id: ID of the User making the selection

        Returns:
            dict with:
                - mini_league_game_week: MiniLeagueGameWeek instance
                - selected_games: List of Game instances
                - created: Boolean indicating if new selection was created
                - modified: Boolean indicating if existing selection was modified

        Raises:
            ValueError: If validation fails
            PermissionError: If user is not the league creator
        """
        from django.utils import timezone
        from .models import MiniLeague, GameWeek, Game, MiniLeagueGameWeek, MiniLeagueGameWeekGame

        # Validate mini-league exists
        try:
            mini_league = MiniLeague.objects.get(id=mini_league_id)
        except MiniLeague.DoesNotExist:
            raise ValueError(f"MiniLeague with id {mini_league_id} does not exist")

        # Validate user is the creator
        if mini_league.creator_id != creator_id:
            raise PermissionError("Only the league creator can select games")

        # Validate game week exists and is published
        try:
            game_week = GameWeek.objects.get(id=game_week_id)
        except GameWeek.DoesNotExist:
            raise ValueError(f"GameWeek with id {game_week_id} does not exist")

        if not game_week.is_published:
            raise ValueError("Game week must be published before selecting games")

        # Validate deadline has not passed
        if timezone.now() >= game_week.prediction_deadline:
            raise ValueError("Cannot select games after prediction deadline has passed")

        # Validate game count (3-15)
        if not (3 <= len(game_ids) <= 15):
            raise ValueError(f"Must select between 3 and 15 games, got {len(game_ids)}")

        # Validate all games exist, belong to game week, and are selected for prediction
        games = Game.objects.filter(id__in=game_ids)
        
        if games.count() != len(game_ids):
            raise ValueError("One or more game IDs are invalid")

        # Check all games belong to the specified game week
        invalid_games = games.exclude(game_week_id=game_week_id)
        if invalid_games.exists():
            invalid_ids = list(invalid_games.values_list('id', flat=True))
            raise ValueError(
                f"Games {invalid_ids} do not belong to game week {game_week_id}"
            )

        # Check all games are marked for prediction
        non_prediction_games = games.filter(is_selected_for_prediction=False)
        if non_prediction_games.exists():
            non_prediction_ids = list(non_prediction_games.values_list('id', flat=True))
            raise ValueError(
                f"Games {non_prediction_ids} are not marked for prediction"
            )

        # Use transaction to ensure atomicity
        with transaction.atomic():
            # Get or create MiniLeagueGameWeek
            mini_league_game_week, created = MiniLeagueGameWeek.objects.get_or_create(
                mini_league=mini_league,
                game_week=game_week,
                defaults={
                    'created_by_id': creator_id,
                    'is_locked': False
                }
            )

            # If already locked, cannot modify
            if mini_league_game_week.is_locked:
                raise ValueError("Cannot modify locked game selections")

            # Track if this is a modification
            modified = not created

            # Clear existing game selections if modifying
            if modified:
                # Get existing game IDs before deletion
                existing_game_ids = set(
                    mini_league_game_week.selected_games.values_list('game_id', flat=True)
                )
                
                # Delete all existing selections
                mini_league_game_week.selected_games.all().delete()
                
                # Determine which games were removed
                removed_game_ids = existing_game_ids - set(game_ids)
                
                # Delete predictions for removed games within this mini-league
                if removed_game_ids:
                    from .models import Prediction, MiniLeagueMembership
                    
                    # Get all members of this mini-league
                    member_ids = MiniLeagueMembership.objects.filter(
                        league=mini_league
                    ).values_list('user_id', flat=True)
                    
                    # Delete predictions for removed games by league members
                    Prediction.objects.filter(
                        user_id__in=member_ids,
                        game_id__in=removed_game_ids
                    ).delete()

            # Create new game selections
            game_selections = [
                MiniLeagueGameWeekGame(
                    mini_league_game_week=mini_league_game_week,
                    game_id=game_id
                )
                for game_id in game_ids
            ]
            MiniLeagueGameWeekGame.objects.bulk_create(game_selections)

            # Update modified_at timestamp
            mini_league_game_week.save(update_fields=['modified_at'])

        # Fetch selected games for return
        selected_games = list(games.order_by('kickoff_time'))

        return {
            'mini_league_game_week': mini_league_game_week,
            'selected_games': selected_games,
            'created': created,
            'modified': modified
        }

    @staticmethod
    def modify_game_selection(mini_league_id, game_week_id, new_game_ids, creator_id):
        """
        Modify existing game selections for a mini-league's game week.
        
        This function handles:
        - Validation to prevent modifications after deadline
        - Prediction preservation for games that remain in the selection
        - Prediction deletion for games removed from the selection
        - Atomic transaction to ensure data consistency
        
        Validation rules:
        - Selection must already exist
        - User must be the league creator
        - Selection must not be locked
        - Prediction deadline must not have passed
        - New game count must be between 3 and 15
        - All new games must belong to the specified game week
        - All new games must be marked as is_selected_for_prediction=True
        
        Args:
            mini_league_id: ID of the MiniLeague
            game_week_id: ID of the GameWeek
            new_game_ids: List of Game IDs for the new selection (3-15 games)
            creator_id: ID of the User making the modification
            
        Returns:
            dict with:
                - mini_league_game_week: Updated MiniLeagueGameWeek instance
                - selected_games: List of Game instances in new selection
                - games_added: List of Game IDs that were added
                - games_removed: List of Game IDs that were removed
                - games_unchanged: List of Game IDs that remained
                - predictions_preserved: Count of predictions preserved
                - predictions_deleted: Count of predictions deleted
                
        Raises:
            ValueError: If validation fails or selection doesn't exist
            PermissionError: If user is not the league creator
        """
        from django.utils import timezone
        from .models import (
            MiniLeague, GameWeek, Game, MiniLeagueGameWeek, 
            MiniLeagueGameWeekGame, Prediction, MiniLeagueMembership
        )
        
        # Validate mini-league exists
        try:
            mini_league = MiniLeague.objects.get(id=mini_league_id)
        except MiniLeague.DoesNotExist:
            raise ValueError(f"MiniLeague with id {mini_league_id} does not exist")
        
        # Validate user is the creator
        if mini_league.creator_id != creator_id:
            raise PermissionError("Only the league creator can modify game selections")
        
        # Validate game week exists and is published
        try:
            game_week = GameWeek.objects.get(id=game_week_id)
        except GameWeek.DoesNotExist:
            raise ValueError(f"GameWeek with id {game_week_id} does not exist")
        
        if not game_week.is_published:
            raise ValueError("Game week must be published")
        
        # Validate deadline has not passed
        if timezone.now() >= game_week.prediction_deadline:
            raise ValueError("Cannot modify selections after prediction deadline has passed")
        
        # Validate selection exists
        try:
            mini_league_game_week = MiniLeagueGameWeek.objects.get(
                mini_league=mini_league,
                game_week=game_week
            )
        except MiniLeagueGameWeek.DoesNotExist:
            raise ValueError(
                f"No game selection exists for this mini-league and game week. "
                f"Use select_games_for_gameweek to create initial selection."
            )
        
        # Validate selection is not locked
        if mini_league_game_week.is_locked:
            raise ValueError("Cannot modify locked game selections")
        
        # Validate new game count (3-15)
        if not (3 <= len(new_game_ids) <= 15):
            raise ValueError(f"Must select between 3 and 15 games, got {len(new_game_ids)}")
        
        # Validate all new games exist, belong to game week, and are selected for prediction
        new_games = Game.objects.filter(id__in=new_game_ids)
        
        if new_games.count() != len(new_game_ids):
            raise ValueError("One or more game IDs are invalid")
        
        # Check all games belong to the specified game week
        invalid_games = new_games.exclude(game_week_id=game_week_id)
        if invalid_games.exists():
            invalid_ids = list(invalid_games.values_list('id', flat=True))
            raise ValueError(
                f"Games {invalid_ids} do not belong to game week {game_week_id}"
            )
        
        # Check all games are marked for prediction
        non_prediction_games = new_games.filter(is_selected_for_prediction=False)
        if non_prediction_games.exists():
            non_prediction_ids = list(non_prediction_games.values_list('id', flat=True))
            raise ValueError(
                f"Games {non_prediction_ids} are not marked for prediction"
            )
        
        # Use transaction to ensure atomicity
        with transaction.atomic():
            # Get existing game IDs
            existing_game_ids = set(
                mini_league_game_week.selected_games.values_list('game_id', flat=True)
            )
            new_game_ids_set = set(new_game_ids)
            
            # Determine changes
            games_added = new_game_ids_set - existing_game_ids
            games_removed = existing_game_ids - new_game_ids_set
            games_unchanged = existing_game_ids & new_game_ids_set
            
            # Get all members of this mini-league
            member_ids = list(
                MiniLeagueMembership.objects.filter(
                    league=mini_league
                ).values_list('user_id', flat=True)
            )
            
            # Handle prediction deletion for removed games
            predictions_deleted = 0
            if games_removed:
                # Delete predictions for removed games by league members
                deleted_count = Prediction.objects.filter(
                    user_id__in=member_ids,
                    game_id__in=games_removed
                ).delete()
                predictions_deleted = deleted_count[0] if deleted_count else 0
            
            # Count predictions that will be preserved (for unchanged games)
            predictions_preserved = 0
            if games_unchanged:
                predictions_preserved = Prediction.objects.filter(
                    user_id__in=member_ids,
                    game_id__in=games_unchanged
                ).count()
            
            # Delete all existing game selections
            mini_league_game_week.selected_games.all().delete()
            
            # Create new game selections
            game_selections = [
                MiniLeagueGameWeekGame(
                    mini_league_game_week=mini_league_game_week,
                    game_id=game_id
                )
                for game_id in new_game_ids
            ]
            MiniLeagueGameWeekGame.objects.bulk_create(game_selections)
            
            # Update modified_at timestamp
            mini_league_game_week.save(update_fields=['modified_at'])
        
        # Fetch selected games for return
        selected_games = list(new_games.order_by('kickoff_time'))
        
        return {
            'mini_league_game_week': mini_league_game_week,
            'selected_games': selected_games,
            'games_added': list(games_added),
            'games_removed': list(games_removed),
            'games_unchanged': list(games_unchanged),
            'predictions_preserved': predictions_preserved,
            'predictions_deleted': predictions_deleted
        }

    @staticmethod
    def can_modify_selection(mini_league_id, game_week_id):
        """
        Check if game selections can be modified for a mini-league's game week.
        
        Selections can be modified if:
        - Selection exists
        - Selection is not locked
        - Game week prediction deadline has not passed

        Args:
            mini_league_id: ID of the MiniLeague
            game_week_id: ID of the GameWeek

        Returns:
            dict with:
                - can_modify: Boolean indicating if modification is allowed
                - reason: String explaining why modification is not allowed (if applicable)
                - deadline: Prediction deadline timestamp
                - is_locked: Boolean indicating if selection is locked
        """
        from django.utils import timezone
        from .models import MiniLeagueGameWeek, GameWeek

        try:
            game_week = GameWeek.objects.get(id=game_week_id)
        except GameWeek.DoesNotExist:
            return {
                'can_modify': False,
                'reason': 'Game week does not exist',
                'deadline': None,
                'is_locked': False
            }

        # Check if deadline has passed
        deadline_passed = timezone.now() >= game_week.prediction_deadline

        try:
            mini_league_game_week = MiniLeagueGameWeek.objects.get(
                mini_league_id=mini_league_id,
                game_week_id=game_week_id
            )
            
            if mini_league_game_week.is_locked:
                return {
                    'can_modify': False,
                    'reason': 'Selection is locked',
                    'deadline': game_week.prediction_deadline,
                    'is_locked': True
                }
            
            if deadline_passed:
                return {
                    'can_modify': False,
                    'reason': 'Prediction deadline has passed',
                    'deadline': game_week.prediction_deadline,
                    'is_locked': mini_league_game_week.is_locked
                }
            
            return {
                'can_modify': True,
                'reason': None,
                'deadline': game_week.prediction_deadline,
                'is_locked': False
            }
            
        except MiniLeagueGameWeek.DoesNotExist:
            # No selection exists yet
            if deadline_passed:
                return {
                    'can_modify': False,
                    'reason': 'Prediction deadline has passed',
                    'deadline': game_week.prediction_deadline,
                    'is_locked': False
                }
            
            return {
                'can_modify': True,
                'reason': None,
                'deadline': game_week.prediction_deadline,
                'is_locked': False
            }

    @staticmethod
    def get_selected_games(mini_league_id, game_week_id):
        """
        Get games selected for a mini-league's game week.

        Args:
            mini_league_id: ID of the MiniLeague
            game_week_id: ID of the GameWeek

        Returns:
            dict with:
                - has_selection: Boolean indicating if selection exists
                - games: List of Game instances (empty if no selection)
                - selected_at: Timestamp when selection was made (None if no selection)
                - modified_at: Timestamp of last modification (None if no selection)
                - is_locked: Boolean indicating if selection is locked
        """
        from .models import MiniLeagueGameWeek, Game

        try:
            mini_league_game_week = MiniLeagueGameWeek.objects.get(
                mini_league_id=mini_league_id,
                game_week_id=game_week_id
            )
            
            # Get selected games
            game_ids = mini_league_game_week.selected_games.values_list('game_id', flat=True)
            games = list(Game.objects.filter(id__in=game_ids).order_by('kickoff_time'))
            
            return {
                'has_selection': True,
                'games': games,
                'selected_at': mini_league_game_week.selected_at,
                'modified_at': mini_league_game_week.modified_at,
                'is_locked': mini_league_game_week.is_locked
            }
            
        except MiniLeagueGameWeek.DoesNotExist:
            return {
                'has_selection': False,
                'games': [],
                'selected_at': None,
                'modified_at': None,
                'is_locked': False
            }

    @staticmethod
    def lock_selections_for_gameweek(game_week_id):
        """
        Lock all mini-league game selections for a game week.
        Called when the prediction deadline passes.

        Args:
            game_week_id: ID of the GameWeek to lock selections for

        Returns:
            dict with:
                - locked_count: Number of selections locked
                - game_week: GameWeek instance
        """
        from .models import MiniLeagueGameWeek, GameWeek

        try:
            game_week = GameWeek.objects.get(id=game_week_id)
        except GameWeek.DoesNotExist:
            raise ValueError(f"GameWeek with id {game_week_id} does not exist")

        # Lock all selections for this game week
        locked_count = MiniLeagueGameWeek.objects.filter(
            game_week=game_week,
            is_locked=False
        ).update(is_locked=True)

        return {
            'locked_count': locked_count,
            'game_week': game_week
        }

    @staticmethod
    def get_available_gameweeks_for_selection(mini_league_id):
        """
        Get game weeks available for game selection.
        Returns published game weeks with future deadlines.

        Args:
            mini_league_id: ID of the MiniLeague

        Returns:
            dict with:
                - current: Current game week (if any) with selection status
                - upcoming: List of upcoming game weeks without selections
                - past: List of past game weeks with selections (for reference)
        """
        from django.utils import timezone
        from .models import GameWeek, MiniLeagueGameWeek

        now = timezone.now()

        # Get all published game weeks
        published_gameweeks = GameWeek.objects.filter(
            is_published=True
        ).order_by('season', 'week_number')

        # Get existing selections for this mini-league
        existing_selections = MiniLeagueGameWeek.objects.filter(
            mini_league_id=mini_league_id
        ).select_related('game_week')

        selection_map = {
            sel.game_week_id: sel for sel in existing_selections
        }

        current = None
        upcoming = []
        past = []

        for gw in published_gameweeks:
            has_selection = gw.id in selection_map
            selection = selection_map.get(gw.id)
            
            deadline_passed = now >= gw.prediction_deadline
            
            gw_data = {
                'game_week': gw,
                'has_selection': has_selection,
                'is_locked': selection.is_locked if selection else False,
                'selected_at': selection.selected_at if selection else None
            }
            
            if deadline_passed:
                if has_selection:
                    past.append(gw_data)
            else:
                # Future deadline
                if not has_selection:
                    upcoming.append(gw_data)
                else:
                    # Has selection and deadline not passed - this is current
                    if current is None:
                        current = gw_data

        return {
            'current': current,
            'upcoming': upcoming,
            'past': past
        }

    @staticmethod
    def validate_game_selection(mini_league_id, game_week_id, game_ids):
        """
        Validate game selection without saving.
        Useful for pre-validation in API endpoints.

        Args:
            mini_league_id: ID of the MiniLeague
            game_week_id: ID of the GameWeek
            game_ids: List of Game IDs to validate

        Returns:
            dict with:
                - is_valid: Boolean indicating if selection is valid
                - errors: List of error messages (empty if valid)
        """
        from django.utils import timezone
        from .models import MiniLeague, GameWeek, Game

        errors = []

        # Validate mini-league exists
        try:
            MiniLeague.objects.get(id=mini_league_id)
        except MiniLeague.DoesNotExist:
            errors.append(f"MiniLeague with id {mini_league_id} does not exist")
            return {'is_valid': False, 'errors': errors}

        # Validate game week exists and is published
        try:
            game_week = GameWeek.objects.get(id=game_week_id)
        except GameWeek.DoesNotExist:
            errors.append(f"GameWeek with id {game_week_id} does not exist")
            return {'is_valid': False, 'errors': errors}

        if not game_week.is_published:
            errors.append("Game week must be published")

        # Validate deadline has not passed
        if timezone.now() >= game_week.prediction_deadline:
            errors.append("Prediction deadline has passed")

        # Validate game count
        if not (3 <= len(game_ids) <= 15):
            errors.append(f"Must select between 3 and 15 games, got {len(game_ids)}")

        # Validate games exist
        games = Game.objects.filter(id__in=game_ids)
        if games.count() != len(game_ids):
            errors.append("One or more game IDs are invalid")
            return {'is_valid': False, 'errors': errors}

        # Validate games belong to game week
        invalid_games = games.exclude(game_week_id=game_week_id)
        if invalid_games.exists():
            invalid_ids = list(invalid_games.values_list('id', flat=True))
            errors.append(f"Games {invalid_ids} do not belong to game week {game_week_id}")

        # Validate games are marked for prediction
        non_prediction_games = games.filter(is_selected_for_prediction=False)
        if non_prediction_games.exists():
            non_prediction_ids = list(non_prediction_games.values_list('id', flat=True))
            errors.append(f"Games {non_prediction_ids} are not marked for prediction")

        return {
            'is_valid': len(errors) == 0,
            'errors': errors
        }


class MiniLeagueHistoricalDataService:
    """
    Service for retrieving historical mini-league data.
    Handles past game weeks with selections, results, and member predictions.
    """

    @staticmethod
    def get_historical_gameweeks(mini_league_id, page=1, page_size=10):
        """
        Retrieve past game weeks with selections for a mini-league.
        Returns game weeks in reverse chronological order with games, results, and predictions.

        Args:
            mini_league_id: ID of the MiniLeague
            page: Page number for pagination (1-based, default: 1)
            page_size: Number of game weeks per page (default: 10)

        Returns:
            dict with:
                - count: Total number of historical game weeks
                - page: Current page number
                - page_size: Items per page
                - total_pages: Total number of pages
                - has_next: Boolean indicating if there's a next page
                - has_previous: Boolean indicating if there's a previous page
                - results: List of historical game week data

        Each result contains:
            - game_week: GameWeek instance data
            - selected_at: Timestamp when games were selected
            - modified_at: Timestamp of last modification
            - is_locked: Boolean indicating if selection is locked
            - games: List of games with results and predictions

        Each game contains:
            - game: Game instance data
            - result: Match result ('1', 'X', '2', or None)
            - home_score: Home team score (or None)
            - away_score: Away team score (or None)
            - is_completed: Boolean indicating if game is completed
            - predictions: List of member predictions for this game

        Each prediction contains:
            - user: User instance data
            - predicted_result: Predicted result ('1', 'X', '2')
            - is_correct: Boolean indicating if prediction was correct (or None)
            - points_earned: Points earned for this prediction
            - submitted_at: Timestamp when prediction was submitted

        Raises:
            ValueError: If mini_league_id is invalid or page parameters are invalid
        """
        from django.core.paginator import Paginator, EmptyPage, PageNotAnInteger
        from .models import (
            MiniLeague, MiniLeagueGameWeek, MiniLeagueGameWeekGame,
            Game, Prediction, MiniLeagueMembership
        )

        # Validate mini-league exists
        try:
            mini_league = MiniLeague.objects.get(id=mini_league_id)
        except MiniLeague.DoesNotExist:
            raise ValueError(f"MiniLeague with id {mini_league_id} does not exist")

        # Validate pagination parameters
        if page < 1:
            raise ValueError("Page number must be >= 1")
        if page_size < 1 or page_size > 100:
            raise ValueError("Page size must be between 1 and 100")

        # Get all past game weeks with selections for this mini-league
        # Past = deadline has passed or is_locked = True
        from django.utils import timezone
        now = timezone.now()

        # Get all game week selections, ordered by game week in reverse chronological order
        historical_selections = MiniLeagueGameWeek.objects.filter(
            mini_league=mini_league
        ).filter(
            Q(is_locked=True) | Q(game_week__prediction_deadline__lt=now)
        ).select_related(
            'game_week', 'created_by'
        ).order_by(
            '-game_week__season', '-game_week__week_number'
        )

        # Paginate the results
        paginator = Paginator(historical_selections, page_size)

        try:
            page_obj = paginator.page(page)
        except PageNotAnInteger:
            page_obj = paginator.page(1)
        except EmptyPage:
            page_obj = paginator.page(paginator.num_pages)

        # Get member IDs for this mini-league
        member_ids = list(
            MiniLeagueMembership.objects.filter(
                league=mini_league
            ).values_list('user_id', flat=True)
        )

        # Build results for current page
        results = []
        for selection in page_obj:
            # Get selected games for this game week
            game_ids = list(
                selection.selected_games.values_list('game_id', flat=True)
            )

            # Fetch games with related data
            games = Game.objects.filter(
                id__in=game_ids
            ).select_related('league', 'game_week').order_by('kickoff_time')

            # Fetch all predictions for these games by league members
            predictions_qs = Prediction.objects.filter(
                game_id__in=game_ids,
                user_id__in=member_ids
            ).select_related('user', 'game').order_by('user__username')

            # Group predictions by game_id
            predictions_by_game = {}
            for pred in predictions_qs:
                if pred.game_id not in predictions_by_game:
                    predictions_by_game[pred.game_id] = []
                predictions_by_game[pred.game_id].append({
                    'user': {
                        'id': pred.user.id,
                        'username': pred.user.username,
                        'profile_picture': pred.user.profile_picture.url if pred.user.profile_picture else None
                    },
                    'predicted_result': pred.predicted_result,
                    'is_correct': pred.is_correct,
                    'points_earned': pred.points_earned,
                    'submitted_at': pred.submitted_at
                })

            # Build game data
            games_data = []
            for game in games:
                games_data.append({
                    'game': {
                        'id': game.id,
                        'home_team': game.home_team,
                        'away_team': game.away_team,
                        'kickoff_time': game.kickoff_time,
                        'venue': game.venue,
                        'league': {
                            'id': game.league.id,
                            'name': game.league.name,
                            'code': game.league.code
                        }
                    },
                    'result': game.result,
                    'home_score': game.home_score,
                    'away_score': game.away_score,
                    'is_completed': game.is_completed,
                    'predictions': predictions_by_game.get(game.id, [])
                })

            # Build result for this game week
            results.append({
                'game_week': {
                    'id': selection.game_week.id,
                    'week_number': selection.game_week.week_number,
                    'season': selection.game_week.season,
                    'start_date': selection.game_week.start_date,
                    'end_date': selection.game_week.end_date,
                    'prediction_deadline': selection.game_week.prediction_deadline,
                    'is_completed': selection.game_week.is_completed
                },
                'selected_at': selection.selected_at,
                'modified_at': selection.modified_at,
                'is_locked': selection.is_locked,
                'games': games_data
            })

        return {
            'count': paginator.count,
            'page': page_obj.number,
            'page_size': page_size,
            'total_pages': paginator.num_pages,
            'has_next': page_obj.has_next(),
            'has_previous': page_obj.has_previous(),
            'results': results
        }

    @staticmethod
    def get_gameweek_history(mini_league_id, game_week_id):
        """
        Retrieve detailed historical data for a specific game week.
        Returns games with results and all member predictions.

        Args:
            mini_league_id: ID of the MiniLeague
            game_week_id: ID of the GameWeek

        Returns:
            dict with:
                - game_week: GameWeek instance data
                - selected_at: Timestamp when games were selected
                - modified_at: Timestamp of last modification
                - is_locked: Boolean indicating if selection is locked
                - games: List of games with results and predictions

        Raises:
            ValueError: If mini_league_id or game_week_id is invalid
            ValueError: If no selection exists for this game week
        """
        from .models import (
            MiniLeague, MiniLeagueGameWeek, Game, Prediction, MiniLeagueMembership
        )

        # Validate mini-league exists
        try:
            mini_league = MiniLeague.objects.get(id=mini_league_id)
        except MiniLeague.DoesNotExist:
            raise ValueError(f"MiniLeague with id {mini_league_id} does not exist")

        # Validate selection exists
        try:
            selection = MiniLeagueGameWeek.objects.select_related(
                'game_week', 'created_by'
            ).get(
                mini_league=mini_league,
                game_week_id=game_week_id
            )
        except MiniLeagueGameWeek.DoesNotExist:
            raise ValueError(
                f"No game selection exists for mini-league {mini_league_id} "
                f"and game week {game_week_id}"
            )

        # Get selected games
        game_ids = list(
            selection.selected_games.values_list('game_id', flat=True)
        )

        # Fetch games with related data
        games = Game.objects.filter(
            id__in=game_ids
        ).select_related('league', 'game_week').order_by('kickoff_time')

        # Get member IDs
        member_ids = list(
            MiniLeagueMembership.objects.filter(
                league=mini_league
            ).values_list('user_id', flat=True)
        )

        # Fetch all predictions for these games by league members
        predictions_qs = Prediction.objects.filter(
            game_id__in=game_ids,
            user_id__in=member_ids
        ).select_related('user', 'game').order_by('user__username')

        # Group predictions by game_id
        predictions_by_game = {}
        for pred in predictions_qs:
            if pred.game_id not in predictions_by_game:
                predictions_by_game[pred.game_id] = []
            predictions_by_game[pred.game_id].append({
                'user': {
                    'id': pred.user.id,
                    'username': pred.user.username,
                    'profile_picture': pred.user.profile_picture.url if pred.user.profile_picture else None
                },
                'predicted_result': pred.predicted_result,
                'is_correct': pred.is_correct,
                'points_earned': pred.points_earned,
                'submitted_at': pred.submitted_at
            })

        # Build game data
        games_data = []
        for game in games:
            games_data.append({
                'game': {
                    'id': game.id,
                    'home_team': game.home_team,
                    'away_team': game.away_team,
                    'kickoff_time': game.kickoff_time,
                    'venue': game.venue,
                    'league': {
                        'id': game.league.id,
                        'name': game.league.name,
                        'code': game.league.code
                    }
                },
                'result': game.result,
                'home_score': game.home_score,
                'away_score': game.away_score,
                'is_completed': game.is_completed,
                'predictions': predictions_by_game.get(game.id, [])
            })

        return {
            'game_week': {
                'id': selection.game_week.id,
                'week_number': selection.game_week.week_number,
                'season': selection.game_week.season,
                'start_date': selection.game_week.start_date,
                'end_date': selection.game_week.end_date,
                'prediction_deadline': selection.game_week.prediction_deadline,
                'is_completed': selection.game_week.is_completed
            },
            'selected_at': selection.selected_at,
            'modified_at': selection.modified_at,
            'is_locked': selection.is_locked,
            'games': games_data
        }


class MiniLeagueMemberStatisticsService:
    """
    Service for calculating and retrieving member statistics within mini-leagues.
    Handles game week breakdowns, accuracy calculations, and performance metrics.
    """

    @staticmethod
    def calculate_member_statistics(mini_league_id, user_id):
        """
        Calculate comprehensive statistics for a member in a mini-league.
        
        Includes:
        - Cumulative stats (total points, correct predictions, accuracy, rank)
        - Game week breakdown with all participated weeks
        - Best and worst performing weeks
        - Average points per game week
        
        Args:
            mini_league_id: ID of the MiniLeague
            user_id: ID of the User
            
        Returns:
            dict with:
                - user: User instance data
                - cumulative_stats: Dict with overall statistics
                - game_week_breakdown: List of per-game-week statistics
                - best_week: Dict with best performing week data
                - worst_week: Dict with worst performing week data
                - average_points_per_week: Average points across participated weeks
                
        Raises:
            ValueError: If mini_league_id or user_id is invalid
            ValueError: If user is not a member of the mini-league
        """
        from decimal import Decimal
        from .models import (
            MiniLeague, MiniLeagueMembership, MiniLeagueGameWeek,
            MiniLeagueMemberScore, Prediction, Game
        )
        from users.models import User
        
        # Validate mini-league exists
        try:
            mini_league = MiniLeague.objects.get(id=mini_league_id)
        except MiniLeague.DoesNotExist:
            raise ValueError(f"MiniLeague with id {mini_league_id} does not exist")
        
        # Validate user exists
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            raise ValueError(f"User with id {user_id} does not exist")
        
        # Validate user is a member of the mini-league
        try:
            MiniLeagueMembership.objects.get(league=mini_league, user=user)
        except MiniLeagueMembership.DoesNotExist:
            raise ValueError(
                f"User {user_id} is not a member of mini-league {mini_league_id}"
            )
        
        # Get all game weeks where this mini-league has selections
        game_week_selections = MiniLeagueGameWeek.objects.filter(
            mini_league=mini_league,
            is_locked=True  # Only include completed/locked game weeks
        ).select_related('game_week').order_by(
            '-game_week__season', '-game_week__week_number'
        )
        
        # Build game week breakdown
        game_week_breakdown = []
        total_points = 0
        total_correct = 0
        total_predictions = 0
        
        for selection in game_week_selections:
            game_week = selection.game_week
            
            # Get selected games for this game week
            game_ids = list(
                selection.selected_games.values_list('game_id', flat=True)
            )
            
            # Get user's predictions for these games
            predictions = Prediction.objects.filter(
                user=user,
                game_id__in=game_ids
            ).select_related('game')
            
            # Calculate stats for this game week
            gw_total = predictions.count()
            
            # Only count completed games for accuracy
            completed_predictions = predictions.filter(
                game__is_completed=True,
                is_correct__isnull=False
            )
            gw_completed = completed_predictions.count()
            gw_correct = completed_predictions.filter(is_correct=True).count()
            gw_points = sum(p.points_earned for p in predictions)
            
            # Calculate accuracy for this game week (only completed games)
            if gw_completed > 0:
                gw_accuracy = Decimal((gw_correct / gw_completed) * 100).quantize(Decimal('0.01'))
            else:
                gw_accuracy = Decimal('0.00')
            
            # Add to breakdown if user made predictions
            if gw_total > 0:
                game_week_breakdown.append({
                    'game_week': {
                        'id': game_week.id,
                        'week_number': game_week.week_number,
                        'season': game_week.season,
                        'start_date': game_week.start_date,
                        'end_date': game_week.end_date
                    },
                    'points': gw_points,
                    'correct': gw_correct,
                    'total': gw_total,
                    'completed': gw_completed,
                    'accuracy': float(gw_accuracy),
                    'participated': True
                })
                
                # Add to cumulative totals
                total_points += gw_points
                total_correct += gw_correct
                total_predictions += gw_completed  # Only count completed for accuracy
            else:
                # User did not participate in this game week
                game_week_breakdown.append({
                    'game_week': {
                        'id': game_week.id,
                        'week_number': game_week.week_number,
                        'season': game_week.season,
                        'start_date': game_week.start_date,
                        'end_date': game_week.end_date
                    },
                    'points': 0,
                    'correct': 0,
                    'total': 0,
                    'completed': 0,
                    'accuracy': 0.0,
                    'participated': False
                })
        
        # Calculate overall accuracy (only completed games)
        if total_predictions > 0:
            overall_accuracy = Decimal((total_correct / total_predictions) * 100).quantize(Decimal('0.01'))
        else:
            overall_accuracy = Decimal('0.00')
        
        # Identify best and worst weeks (only from participated weeks)
        participated_weeks = [gw for gw in game_week_breakdown if gw['participated']]
        
        best_week = None
        worst_week = None
        if participated_weeks:
            best_week = max(participated_weeks, key=lambda x: x['points'])
            worst_week = min(participated_weeks, key=lambda x: x['points'])
        
        # Calculate average points per week (only participated weeks)
        if participated_weeks:
            average_points_per_week = Decimal(
                total_points / len(participated_weeks)
            ).quantize(Decimal('0.01'))
        else:
            average_points_per_week = Decimal('0.00')
        
        # Calculate user's rank in the mini-league
        # Get all members' cumulative scores
        from django.db.models import Sum, Count
        
        member_scores = []
        all_members = MiniLeagueMembership.objects.filter(
            league=mini_league
        ).select_related('user')
        
        for membership in all_members:
            member = membership.user
            
            # Calculate member's total points across all game weeks
            member_game_weeks = []
            member_total_points = 0
            member_total_correct = 0
            
            for selection in game_week_selections:
                game_ids = list(
                    selection.selected_games.values_list('game_id', flat=True)
                )
                
                member_predictions = Prediction.objects.filter(
                    user=member,
                    game_id__in=game_ids
                )
                
                member_points = sum(p.points_earned for p in member_predictions)
                member_correct = member_predictions.filter(
                    game__is_completed=True,
                    is_correct=True
                ).count()
                
                if member_predictions.exists():
                    member_total_points += member_points
                    member_total_correct += member_correct
            
            member_scores.append({
                'user_id': member.id,
                'points': member_total_points,
                'correct': member_total_correct
            })
        
        # Sort by points (descending), then by correct predictions (descending)
        member_scores.sort(key=lambda x: (-x['points'], -x['correct']))
        
        # Find user's rank
        user_rank = None
        previous_rank = None
        for idx, score in enumerate(member_scores, start=1):
            if score['user_id'] == user_id:
                user_rank = idx
                # Calculate rank change (would need historical data for accurate calculation)
                # For now, we'll set it to 0 as we don't have previous rank data
                previous_rank = 0
                break
        
        # Build cumulative stats
        cumulative_stats = {
            'total_points': total_points,
            'total_correct': total_correct,
            'total_predictions': total_predictions,
            'accuracy': float(overall_accuracy),
            'rank': user_rank,
            'rank_change': 0  # Would need historical rank data to calculate
        }
        
        # Build user data
        user_data = {
            'id': user.id,
            'username': user.username,
            'profile_picture': user.profile_picture.url if user.profile_picture else None
        }
        
        return {
            'user': user_data,
            'cumulative_stats': cumulative_stats,
            'game_week_breakdown': game_week_breakdown,
            'best_week': best_week,
            'worst_week': worst_week,
            'average_points_per_week': float(average_points_per_week)
        }

    @staticmethod
    def get_member_game_week_stats(mini_league_id, user_id, game_week_id):
        """
        Get detailed statistics for a member in a specific game week.
        
        Args:
            mini_league_id: ID of the MiniLeague
            user_id: ID of the User
            game_week_id: ID of the GameWeek
            
        Returns:
            dict with:
                - game_week: GameWeek instance data
                - points: Points earned in this game week
                - correct: Number of correct predictions
                - total: Total predictions made
                - accuracy: Accuracy percentage
                - predictions: List of predictions with game details
                
        Raises:
            ValueError: If any ID is invalid or no selection exists
        """
        from decimal import Decimal
        from .models import (
            MiniLeague, MiniLeagueGameWeek, Prediction, Game
        )
        from users.models import User
        
        # Validate mini-league exists
        try:
            mini_league = MiniLeague.objects.get(id=mini_league_id)
        except MiniLeague.DoesNotExist:
            raise ValueError(f"MiniLeague with id {mini_league_id} does not exist")
        
        # Validate user exists
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            raise ValueError(f"User with id {user_id} does not exist")
        
        # Validate selection exists
        try:
            selection = MiniLeagueGameWeek.objects.select_related('game_week').get(
                mini_league=mini_league,
                game_week_id=game_week_id
            )
        except MiniLeagueGameWeek.DoesNotExist:
            raise ValueError(
                f"No game selection exists for mini-league {mini_league_id} "
                f"and game week {game_week_id}"
            )
        
        # Get selected games
        game_ids = list(
            selection.selected_games.values_list('game_id', flat=True)
        )
        
        # Get user's predictions for these games
        predictions = Prediction.objects.filter(
            user=user,
            game_id__in=game_ids
        ).select_related('game', 'game__league')
        
        # Calculate stats
        total = predictions.count()
        completed_predictions = predictions.filter(
            game__is_completed=True,
            is_correct__isnull=False
        )
        completed = completed_predictions.count()
        correct = completed_predictions.filter(is_correct=True).count()
        points = sum(p.points_earned for p in predictions)
        
        # Calculate accuracy (only completed games)
        if completed > 0:
            accuracy = Decimal((correct / completed) * 100).quantize(Decimal('0.01'))
        else:
            accuracy = Decimal('0.00')
        
        # Build predictions data
        predictions_data = []
        for pred in predictions:
            predictions_data.append({
                'game': {
                    'id': pred.game.id,
                    'home_team': pred.game.home_team,
                    'away_team': pred.game.away_team,
                    'kickoff_time': pred.game.kickoff_time,
                    'league': {
                        'name': pred.game.league.name,
                        'code': pred.game.league.code
                    }
                },
                'predicted_result': pred.predicted_result,
                'actual_result': pred.game.result,
                'is_correct': pred.is_correct,
                'points_earned': pred.points_earned,
                'submitted_at': pred.submitted_at
            })
        
        return {
            'game_week': {
                'id': selection.game_week.id,
                'week_number': selection.game_week.week_number,
                'season': selection.game_week.season
            },
            'points': points,
            'correct': correct,
            'total': total,
            'completed': completed,
            'accuracy': float(accuracy),
            'predictions': predictions_data
        }

    @staticmethod
    def get_member_rank_history(mini_league_id, user_id, limit=10):
        """
        Get a member's rank history across recent game weeks.
        Shows how the member's rank has changed over time.
        
        Args:
            mini_league_id: ID of the MiniLeague
            user_id: ID of the User
            limit: Number of recent game weeks to include (default: 10)
            
        Returns:
            list of dicts with:
                - game_week: GameWeek instance data
                - rank: Member's rank after this game week
                - points: Points earned in this game week
                - cumulative_points: Total points up to this game week
                
        Raises:
            ValueError: If mini_league_id or user_id is invalid
        """
        from .models import (
            MiniLeague, MiniLeagueGameWeek, MiniLeagueMembership, Prediction
        )
        from users.models import User
        
        # Validate mini-league exists
        try:
            mini_league = MiniLeague.objects.get(id=mini_league_id)
        except MiniLeague.DoesNotExist:
            raise ValueError(f"MiniLeague with id {mini_league_id} does not exist")
        
        # Validate user exists
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            raise ValueError(f"User with id {user_id} does not exist")
        
        # Get recent game week selections (locked/completed only)
        game_week_selections = MiniLeagueGameWeek.objects.filter(
            mini_league=mini_league,
            is_locked=True
        ).select_related('game_week').order_by(
            '-game_week__season', '-game_week__week_number'
        )[:limit]
        
        # Reverse to get chronological order for cumulative calculation
        game_week_selections = list(reversed(game_week_selections))
        
        # Get all members
        all_members = MiniLeagueMembership.objects.filter(
            league=mini_league
        ).values_list('user_id', flat=True)
        
        rank_history = []
        
        # Track cumulative scores for all members
        member_cumulative_scores = {member_id: {'points': 0, 'correct': 0} 
                                     for member_id in all_members}
        
        for selection in game_week_selections:
            game_week = selection.game_week
            
            # Get selected games
            game_ids = list(
                selection.selected_games.values_list('game_id', flat=True)
            )
            
            # Calculate points for all members in this game week
            for member_id in all_members:
                predictions = Prediction.objects.filter(
                    user_id=member_id,
                    game_id__in=game_ids
                )
                
                gw_points = sum(p.points_earned for p in predictions)
                gw_correct = predictions.filter(
                    game__is_completed=True,
                    is_correct=True
                ).count()
                
                member_cumulative_scores[member_id]['points'] += gw_points
                member_cumulative_scores[member_id]['correct'] += gw_correct
            
            # Sort members by cumulative points and correct predictions
            sorted_members = sorted(
                member_cumulative_scores.items(),
                key=lambda x: (-x[1]['points'], -x[1]['correct'])
            )
            
            # Find user's rank
            user_rank = None
            for idx, (member_id, scores) in enumerate(sorted_members, start=1):
                if member_id == user_id:
                    user_rank = idx
                    break
            
            # Get user's points for this game week
            user_predictions = Prediction.objects.filter(
                user=user,
                game_id__in=game_ids
            )
            user_gw_points = sum(p.points_earned for p in user_predictions)
            
            rank_history.append({
                'game_week': {
                    'id': game_week.id,
                    'week_number': game_week.week_number,
                    'season': game_week.season
                },
                'rank': user_rank,
                'points': user_gw_points,
                'cumulative_points': member_cumulative_scores[user_id]['points']
            })
        
        # Reverse back to most recent first
        rank_history.reverse()
        
        return rank_history

    @staticmethod
    def compare_members(mini_league_id, user_id_1, user_id_2):
        """
        Compare statistics between two members of a mini-league.
        
        Args:
            mini_league_id: ID of the MiniLeague
            user_id_1: ID of the first User
            user_id_2: ID of the second User
            
        Returns:
            dict with:
                - member_1: Statistics for first member
                - member_2: Statistics for second member
                - comparison: Dict with comparative metrics
                
        Raises:
            ValueError: If any ID is invalid or users are not members
        """
        # Get statistics for both members
        stats_1 = MiniLeagueMemberStatisticsService.calculate_member_statistics(
            mini_league_id, user_id_1
        )
        stats_2 = MiniLeagueMemberStatisticsService.calculate_member_statistics(
            mini_league_id, user_id_2
        )
        
        # Calculate comparative metrics
        comparison = {
            'points_difference': (
                stats_1['cumulative_stats']['total_points'] - 
                stats_2['cumulative_stats']['total_points']
            ),
            'accuracy_difference': (
                stats_1['cumulative_stats']['accuracy'] - 
                stats_2['cumulative_stats']['accuracy']
            ),
            'rank_difference': (
                stats_2['cumulative_stats']['rank'] - 
                stats_1['cumulative_stats']['rank']  # Lower rank is better
            ),
            'leader': user_id_1 if stats_1['cumulative_stats']['total_points'] > 
                                   stats_2['cumulative_stats']['total_points'] else user_id_2
        }
        
        return {
            'member_1': stats_1,
            'member_2': stats_2,
            'comparison': comparison
        }
