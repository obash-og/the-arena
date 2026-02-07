"""
Celery tasks for gamification module.
"""
from celery import shared_task
from django.utils import timezone


@shared_task
def calculate_gameweek_scores(gameweek_id):
    """
    Calculate scores for all users for a completed game week.
    
    Args:
        gameweek_id: ID of the game week to calculate scores for
        
    Returns:
        dict: Summary of score calculation results
    """
    from gamification.models import GameWeek, Game, Prediction, GameWeekScore, LeagueScore
    from users.models import User
    
    try:
        gameweek = GameWeek.objects.get(id=gameweek_id)
        
        if not gameweek.is_completed:
            return {
                'status': 'error',
                'message': 'Game week is not completed yet'
            }
        
        # Get all games for this game week
        games = gameweek.games.all()
        
        # Check if all games have results
        if not all(game.is_completed for game in games):
            return {
                'status': 'error',
                'message': 'Not all games have results'
            }
        
        # Get all users who made predictions for this game week
        user_ids = Prediction.objects.filter(
            game__game_week=gameweek
        ).values_list('user_id', flat=True).distinct()
        
        users_processed = 0
        
        for user_id in user_ids:
            user = User.objects.get(id=user_id)
            
            # Get all predictions for this user and game week
            predictions = Prediction.objects.filter(
                user=user,
                game__game_week=gameweek
            ).select_related('game', 'game__league')
            
            total_points = 0
            correct_predictions = 0
            league_points = {}  # Track points per league
            
            # Calculate points for each prediction
            for prediction in predictions:
                game = prediction.game
                
                # Check if prediction matches result
                if prediction.predicted_result == game.result:
                    prediction.points_earned = 3
                    prediction.is_correct = True
                    total_points += 3
                    correct_predictions += 1
                else:
                    prediction.points_earned = 0
                    prediction.is_correct = False
                
                prediction.save()
                
                # Accumulate league points
                league_id = game.league.id
                if league_id not in league_points:
                    league_points[league_id] = {'league': game.league, 'points': 0}
                league_points[league_id]['points'] += prediction.points_earned
            
            # Update league-specific scores (only add the delta for this game week)
            for league_data in league_points.values():
                league_score, created = LeagueScore.objects.get_or_create(
                    user=user,
                    league=league_data['league']
                )
                # Only add points if this is the first calculation for this game week
                # Check if game week score already exists to prevent double-counting
                gameweek_score_exists = GameWeekScore.objects.filter(
                    user=user,
                    game_week=gameweek,
                    calculated_at__isnull=False
                ).exists()
                
                if not gameweek_score_exists:
                    league_score.total_points += league_data['points']
                    league_score.save()
            
            # Create or update game week score
            gameweek_score, created = GameWeekScore.objects.get_or_create(
                user=user,
                game_week=gameweek
            )
            
            # Check if this is a recalculation (score was already calculated)
            is_recalculation = gameweek_score.calculated_at is not None
            previous_points = gameweek_score.total_points if is_recalculation else 0
            
            gameweek_score.total_points = total_points
            gameweek_score.correct_predictions = correct_predictions
            gameweek_score.calculated_at = timezone.now()
            gameweek_score.save()
            
            # Update user's total cumulative score
            # If recalculating, adjust by the difference; otherwise add the new points
            if is_recalculation:
                points_delta = total_points - previous_points
                user.total_cumulative_score += points_delta
            else:
                user.total_cumulative_score += total_points
            user.save()
            
            users_processed += 1
            
            # Invalidate mini-league leaderboard caches for this user
            from gamification.utils import invalidate_all_mini_league_leaderboards_for_user
            invalidate_all_mini_league_leaderboards_for_user(user_id)
            
            # Trigger badge check for this user
            check_and_award_badges.delay(user_id)
        
        # Invalidate leaderboard caches after score updates to ensure fresh data
        import logging
        logger = logging.getLogger(__name__)
        
        try:
            from gamification.services import LeaderboardService
            cache_result = LeaderboardService.invalidate_leaderboard_cache()
            
            if cache_result['success']:
                logger.info(
                    f"Successfully invalidated {len(cache_result['invalidated_keys'])} "
                    f"leaderboard cache keys after game week {gameweek_id} score calculation"
                )
            else:
                logger.warning(
                    f"Partial cache invalidation for game week {gameweek_id}: "
                    f"{cache_result.get('error', 'Unknown error')}"
                )
        except Exception as e:
            logger.error(f"Error invalidating leaderboard cache for game week {gameweek_id}: {e}")
        
        # After all scores are calculated, identify game week winners and award achievements
        try:
            from gamification.services import SeasonalRewardsService
            
            # Identify game week winners
            winner_result = SeasonalRewardsService.identify_gameweek_winners(gameweek_id)
            
            if winner_result['winners']:
                # Award achievements to winners
                winner_ids = [winner.id for winner in winner_result['winners']]
                award_result = SeasonalRewardsService.award_gameweek_achievement(
                    user_ids=winner_ids,
                    game_week_id=gameweek_id
                )
                
                result = {
                    'status': 'success',
                    'gameweek_id': gameweek_id,
                    'users_processed': users_processed,
                    'winners': len(winner_result['winners']),
                    'winning_score': winner_result['winning_score'],
                    'is_tie': winner_result['is_tie'],
                    'achievements_awarded': award_result['achievements_created'],
                    'notifications_sent': award_result['notifications_sent'],
                    'message': f'Scores calculated for {users_processed} users, {len(winner_result["winners"])} winner(s) identified'
                }
            else:
                result = {
                    'status': 'success',
                    'gameweek_id': gameweek_id,
                    'users_processed': users_processed,
                    'winners': 0,
                    'message': f'Scores calculated for {users_processed} users, no winners identified'
                }
        
        except Exception as e:
            # Log error but don't fail the entire task
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error identifying/awarding game week winners for game week {gameweek_id}: {e}")
            
            result = {
                'status': 'success',
                'gameweek_id': gameweek_id,
                'users_processed': users_processed,
                'message': f'Scores calculated for {users_processed} users',
                'winner_error': str(e)
            }
        
        # Send mini-league notifications for game week results and rank changes
        try:
            notify_result = send_mini_league_gameweek_notifications.delay(gameweek_id)
            result['mini_league_notifications_task'] = notify_result.id
        except Exception as e:
            logger.error(f"Error triggering mini-league notifications for game week {gameweek_id}: {e}")
        
        return result
        
    except GameWeek.DoesNotExist:
        return {
            'status': 'error',
            'message': f'Game week with id {gameweek_id} not found'
        }
    except Exception as e:
        return {
            'status': 'error',
            'message': str(e)
        }


@shared_task
def check_and_award_badges(user_id):
    """
    Check if user is eligible for any badges and award them.
    
    Args:
        user_id: ID of the user to check badges for
        
    Returns:
        dict: Summary of badges awarded
    """
    from users.models import User, Badge, UserBadge
    from notifications.utils import create_notification
    
    try:
        user = User.objects.get(id=user_id)
        total_score = user.total_cumulative_score
        
        # Define badge thresholds
        badge_thresholds = [
            ('Platinum Oracle', 2500),
            ('Gold Master', 1000),
            ('Silver Expert', 500),
            ('Bronze Expert', 100),
        ]
        
        badges_awarded = []
        
        for badge_name, points_required in badge_thresholds:
            if total_score >= points_required:
                try:
                    badge = Badge.objects.get(name=badge_name)
                    
                    # Check if user already has this badge
                    user_badge, created = UserBadge.objects.get_or_create(
                        user=user,
                        badge=badge
                    )
                    
                    if created:
                        # Update user's current badge to the highest one
                        user.current_badge = badge.tier
                        user.save()
                        
                        badges_awarded.append(badge_name)
                        
                        # Send notification
                        create_notification(
                            user=user,
                            notification_type='badge',
                            title=f'New Badge Earned: {badge_name}!',
                            message=f'Congratulations! You\'ve earned the {badge_name} badge with {total_score} points.',
                            link=f'/profile/{user.id}'
                        )
                    
                    # Only award the highest badge
                    break
                    
                except Badge.DoesNotExist:
                    continue
        
        return {
            'status': 'success',
            'user_id': user_id,
            'badges_awarded': badges_awarded,
            'current_score': total_score
        }
        
    except User.DoesNotExist:
        return {
            'status': 'error',
            'message': f'User with id {user_id} not found'
        }
    except Exception as e:
        return {
            'status': 'error',
            'message': str(e)
        }


@shared_task
def send_mini_league_gameweek_notifications(gameweek_id):
    """
    Send notifications to mini-league members when game week results are available.
    
    Args:
        gameweek_id: ID of the game week that was completed
        
    Returns:
        dict: Summary of notifications sent
    """
    from gamification.models import MiniLeague, MiniLeagueMembership, GameWeek
    from notifications.utils import create_mini_league_results_notification
    import logging
    
    logger = logging.getLogger(__name__)
    
    try:
        gameweek = GameWeek.objects.get(id=gameweek_id)
        
        # Get all active mini-leagues
        leagues = MiniLeague.objects.all()
        
        results_notifications_sent = 0
        errors = 0
        
        for league in leagues:
            try:
                # Get all members of this league
                memberships = MiniLeagueMembership.objects.filter(
                    league=league
                ).select_related('user')
                
                for membership in memberships:
                    user = membership.user
                    
                    # Send game week results notification
                    try:
                        create_mini_league_results_notification(
                            member=user,
                            league=league,
                            game_week=gameweek
                        )
                        results_notifications_sent += 1
                    except Exception as e:
                        logger.error(
                            f"Error sending results notification to user {user.id} "
                            f"for league {league.id}: {e}"
                        )
                        errors += 1
                
            except Exception as e:
                logger.error(f"Error processing league {league.id}: {e}")
                errors += 1
                continue
        
        return {
            'status': 'success',
            'gameweek_id': gameweek_id,
            'leagues_processed': leagues.count(),
            'results_notifications_sent': results_notifications_sent,
            'errors': errors
        }
        
    except GameWeek.DoesNotExist:
        return {
            'status': 'error',
            'message': f'Game week with id {gameweek_id} not found'
        }
    except Exception as e:
        logger.error(f"Error in send_mini_league_gameweek_notifications: {e}")
        return {
            'status': 'error',
            'message': str(e)
        }


@shared_task
def fetch_completed_match_results():
    """
    Periodic task to fetch match results from external API for completed games.
    Queries games where kickoff_time + 2 hours has passed and filters for games without results.
    Scheduled to run every 15 minutes.
    
    Returns:
        dict: Summary of results fetched including success/failure counts
    """
    from datetime import timedelta
    from gamification.models import Game, MatchResultFetch
    from gamification.external_api_service import ExternalAPIService
    
    # Calculate the cutoff time (2 hours ago)
    cutoff_time = timezone.now() - timedelta(hours=2)
    
    # Query games that:
    # 1. Have kickoff time before cutoff (2+ hours ago)
    # 2. Are not completed yet
    # 3. Are part of a published game week
    games_to_fetch = Game.objects.filter(
        kickoff_time__lte=cutoff_time,
        is_completed=False,
        game_week__is_published=True
    ).select_related('game_week')
    
    total_games = games_to_fetch.count()
    
    if total_games == 0:
        return {
            'status': 'success',
            'message': 'No games ready for result fetching',
            'total_games': 0,
            'fetched': 0,
            'failed': 0,
            'skipped': 0
        }
    
    # Initialize counters
    fetched_count = 0
    failed_count = 0
    skipped_count = 0
    
    # Initialize the external API service
    api_service = ExternalAPIService()
    
    # Process each game
    for game in games_to_fetch:
        try:
            # Check if we should fetch this game
            result_fetch, created = MatchResultFetch.objects.get_or_create(
                game=game,
                defaults={'status': 'pending'}
            )
            
            # Skip if already successful or manual
            if result_fetch.status in ['success', 'manual']:
                skipped_count += 1
                continue
            
            # Skip if max retries reached
            if not result_fetch.can_retry(max_attempts=3):
                skipped_count += 1
                continue
            
            # Attempt to fetch the result
            success, result_data, error_message = api_service.fetch_match_result(
                game_id=game.id,
                max_retries=1  # Single attempt per periodic run
            )
            
            if success and result_data:
                # Update the game with fetched results
                update_success, update_error = api_service.update_game_result(
                    game_id=game.id,
                    result_data=result_data
                )
                
                if update_success:
                    fetched_count += 1
                else:
                    api_service.handle_fetch_error(
                        game_id=game.id,
                        error_message=update_error or 'Failed to update game result',
                        send_admin_alert=False  # Don't alert on every failure
                    )
                    failed_count += 1
            else:
                # Handle fetch error
                api_service.handle_fetch_error(
                    game_id=game.id,
                    error_message=error_message or 'Unknown error',
                    send_admin_alert=(result_fetch.attempts >= 3)  # Alert after 3 attempts
                )
                failed_count += 1
        
        except Exception as e:
            # Log unexpected errors
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Unexpected error fetching game {game.id}: {e}")
            failed_count += 1
    
    return {
        'status': 'success',
        'message': f'Processed {total_games} games',
        'total_games': total_games,
        'fetched': fetched_count,
        'failed': failed_count,
        'skipped': skipped_count
    }


@shared_task
def retry_failed_fetches():
    """
    Periodic task to retry fetching results for games with failed status.
    Implements exponential backoff and limits retry attempts to 3.
    Scheduled to run hourly.
    
    Returns:
        dict: Summary of retry attempts including success/failure counts
    """
    from datetime import timedelta
    from gamification.models import MatchResultFetch
    from gamification.external_api_service import ExternalAPIService
    
    # Query MatchResultFetch records with failed status that can be retried
    failed_fetches = MatchResultFetch.objects.filter(
        status='failed',
        attempts__lt=3  # Limit to 3 attempts
    ).select_related('game', 'game__game_week')
    
    total_retries = failed_fetches.count()
    
    if total_retries == 0:
        return {
            'status': 'success',
            'message': 'No failed fetches to retry',
            'total_retries': 0,
            'succeeded': 0,
            'failed': 0,
            'skipped': 0
        }
    
    # Initialize counters
    succeeded_count = 0
    failed_count = 0
    skipped_count = 0
    
    # Initialize the external API service
    api_service = ExternalAPIService()
    
    # Process each failed fetch
    for result_fetch in failed_fetches:
        game = result_fetch.game
        
        try:
            # Skip if game is already completed
            if game.is_completed:
                skipped_count += 1
                continue
            
            # Skip if game week is not published
            if not game.game_week.is_published:
                skipped_count += 1
                continue
            
            # Calculate exponential backoff wait time
            # Wait times: 1 hour, 2 hours, 4 hours
            if result_fetch.last_attempt_at:
                wait_hours = 2 ** result_fetch.attempts  # 1, 2, 4
                next_retry_time = result_fetch.last_attempt_at + timedelta(hours=wait_hours)
                
                # Skip if not enough time has passed
                if timezone.now() < next_retry_time:
                    skipped_count += 1
                    continue
            
            # Attempt to fetch the result
            success, result_data, error_message = api_service.fetch_match_result(
                game_id=game.id,
                max_retries=1  # Single attempt per retry
            )
            
            if success and result_data:
                # Update the game with fetched results
                update_success, update_error = api_service.update_game_result(
                    game_id=game.id,
                    result_data=result_data
                )
                
                if update_success:
                    succeeded_count += 1
                else:
                    api_service.handle_fetch_error(
                        game_id=game.id,
                        error_message=update_error or 'Failed to update game result',
                        send_admin_alert=(result_fetch.attempts >= 2)
                    )
                    failed_count += 1
            else:
                # Handle fetch error
                api_service.handle_fetch_error(
                    game_id=game.id,
                    error_message=error_message or 'Retry failed',
                    send_admin_alert=(result_fetch.attempts >= 2)
                )
                failed_count += 1
        
        except Exception as e:
            # Log unexpected errors
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Unexpected error retrying fetch for game {game.id}: {e}")
            failed_count += 1
    
    return {
        'status': 'success',
        'message': f'Processed {total_retries} retry attempts',
        'total_retries': total_retries,
        'succeeded': succeeded_count,
        'failed': failed_count,
        'skipped': skipped_count
    }


@shared_task
def check_gameweek_completion():
    """
    Check if all 15 games in published game weeks are completed.
    If a game week is complete, trigger score calculation and mark it as completed.
    
    Returns:
        dict: Summary of game weeks checked and completed
    """
    from gamification.models import GameWeek
    
    # Query published game weeks that are not yet marked as completed
    active_gameweeks = GameWeek.objects.filter(
        is_published=True,
        is_completed=False
    ).prefetch_related('games')
    
    total_checked = active_gameweeks.count()
    
    if total_checked == 0:
        return {
            'status': 'success',
            'message': 'No active game weeks to check',
            'total_checked': 0,
            'completed': 0,
            'scores_calculated': 0
        }
    
    completed_count = 0
    scores_calculated_count = 0
    
    for gameweek in active_gameweeks:
        try:
            # Get all games for this game week
            games = gameweek.games.all()
            total_games = games.count()
            
            # Check if we have exactly 15 games
            if total_games != 15:
                import logging
                logger = logging.getLogger(__name__)
                logger.warning(
                    f"Game week {gameweek.id} has {total_games} games instead of 15"
                )
                continue
            
            # Check if all games are completed
            completed_games = games.filter(is_completed=True).count()
            
            if completed_games == 15:
                # All games are completed, mark game week as completed
                gameweek.is_completed = True
                gameweek.save()
                completed_count += 1
                
                # Trigger score calculation
                result = calculate_gameweek_scores.delay(gameweek.id)
                scores_calculated_count += 1
                
                import logging
                logger = logging.getLogger(__name__)
                logger.info(
                    f"Game week {gameweek.week_number} (ID: {gameweek.id}) completed. "
                    f"Score calculation task triggered: {result.id}"
                )
        
        except Exception as e:
            # Log unexpected errors but continue processing other game weeks
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error checking game week {gameweek.id}: {e}")
    
    return {
        'status': 'success',
        'message': f'Checked {total_checked} game weeks, {completed_count} completed',
        'total_checked': total_checked,
        'completed': completed_count,
        'scores_calculated': scores_calculated_count
    }



@shared_task
def recalculate_all_analytics():
    """
    Periodic task to recalculate prediction analytics for all users.
    Scheduled to run daily at 3 AM.
    Updates analytics including accuracy, streaks, and performance metrics.
    
    Returns:
        dict: Summary of analytics recalculation including success/failure counts
    """
    from users.models import User
    from gamification.services import AnalyticsService
    
    # Get all users who have made at least one prediction
    from gamification.models import Prediction
    
    user_ids = Prediction.objects.values_list('user_id', flat=True).distinct()
    total_users = len(user_ids)
    
    if total_users == 0:
        return {
            'status': 'success',
            'message': 'No users with predictions found',
            'total_users': 0,
            'succeeded': 0,
            'failed': 0
        }
    
    succeeded_count = 0
    failed_count = 0
    failed_users = []
    
    for user_id in user_ids:
        try:
            # Calculate user analytics
            analytics = AnalyticsService.calculate_user_analytics(user_id)
            
            # Calculate streaks
            AnalyticsService.find_longest_streak(user_id)
            
            succeeded_count += 1
            
        except Exception as e:
            # Log error but continue processing other users
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error calculating analytics for user {user_id}: {e}")
            failed_count += 1
            failed_users.append(user_id)
    
    # Invalidate platform average cache to force recalculation
    from django.core.cache import cache
    cache.delete('platform_average_accuracy')
    
    return {
        'status': 'success',
        'message': f'Recalculated analytics for {succeeded_count}/{total_users} users',
        'total_users': total_users,
        'succeeded': succeeded_count,
        'failed': failed_count,
        'failed_users': failed_users if failed_users else []
    }


@shared_task
def update_user_analytics(user_id):
    """
    Task to update analytics for a specific user.
    Called after game week completion to update user's statistics.
    
    Args:
        user_id: ID of the user to update analytics for
        
    Returns:
        dict: Summary of analytics update
    """
    from gamification.services import AnalyticsService
    
    try:
        # Calculate user analytics
        analytics = AnalyticsService.calculate_user_analytics(user_id)
        
        # Calculate streaks
        streak_data = AnalyticsService.find_longest_streak(user_id)
        
        return {
            'status': 'success',
            'user_id': user_id,
            'accuracy': float(analytics.accuracy_percentage),
            'total_predictions': analytics.total_predictions,
            'correct_predictions': analytics.correct_predictions,
            'longest_streak': streak_data['longest_streak'],
            'current_streak': streak_data['current_streak']
        }
        
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error updating analytics for user {user_id}: {e}")
        
        return {
            'status': 'error',
            'user_id': user_id,
            'message': str(e)
        }


@shared_task
def send_gameweek_published_notifications(gameweek_id):
    """
    Send notifications to all active users when a new game week is published.
    Creates in-app notifications and optionally sends emails.
    
    Args:
        gameweek_id: ID of the published game week
        
    Returns:
        dict: Summary of notifications sent including success/failure counts
    """
    from gamification.models import GameWeek
    from users.models import User
    from notifications.utils import create_gameweek_notification
    
    try:
        # Get the game week
        gameweek = GameWeek.objects.get(id=gameweek_id)
        
        # Verify game week is published
        if not gameweek.is_published:
            return {
                'status': 'error',
                'message': f'Game week {gameweek_id} is not published',
                'gameweek_id': gameweek_id,
                'notifications_sent': 0
            }
        
        # Get all active users
        users = User.objects.filter(is_active=True)
        total_users = users.count()
        
        if total_users == 0:
            return {
                'status': 'success',
                'message': 'No active users to notify',
                'gameweek_id': gameweek_id,
                'notifications_sent': 0
            }
        
        # Send notifications to all users
        notifications_sent = 0
        failed_count = 0
        
        for user in users:
            try:
                # Create notification using template
                notification = create_gameweek_notification(
                    user=user,
                    game_week=gameweek,
                    send_email=False  # Email can be enabled based on user preferences
                )
                
                if notification:
                    notifications_sent += 1
            except Exception as e:
                import logging
                logger = logging.getLogger(__name__)
                logger.error(f"Failed to create notification for user {user.id}: {e}")
                failed_count += 1
        
        return {
            'status': 'success',
            'message': f'Sent notifications to {notifications_sent}/{total_users} users',
            'gameweek_id': gameweek_id,
            'week_number': gameweek.week_number,
            'total_users': total_users,
            'notifications_sent': notifications_sent,
            'failed': failed_count
        }
        
    except GameWeek.DoesNotExist:
        return {
            'status': 'error',
            'message': f'Game week with id {gameweek_id} not found',
            'gameweek_id': gameweek_id,
            'notifications_sent': 0
        }
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error sending game week published notifications: {e}")
        
        return {
            'status': 'error',
            'message': str(e),
            'gameweek_id': gameweek_id,
            'notifications_sent': 0
        }


@shared_task
def send_24h_deadline_reminders():
    """
    Periodic task to send 24-hour deadline reminder notifications.
    Queries users who haven't submitted predictions for the current game week.
    Scheduled to run daily at noon.
    
    Returns:
        dict: Summary of reminders sent including success/failure counts
    """
    from datetime import timedelta
    from gamification.models import GameWeek, Prediction
    from users.models import User
    from notifications.utils import create_deadline_reminder_notification
    
    try:
        # Find game weeks with deadline between 23 and 25 hours from now
        # (to account for task running at noon daily)
        now = timezone.now()
        deadline_start = now + timedelta(hours=23)
        deadline_end = now + timedelta(hours=25)
        
        # Get published, non-completed game weeks with deadline in the target window
        gameweeks = GameWeek.objects.filter(
            is_published=True,
            is_completed=False,
            prediction_deadline__gte=deadline_start,
            prediction_deadline__lte=deadline_end
        )
        
        if not gameweeks.exists():
            return {
                'status': 'success',
                'message': 'No game weeks with deadline in 24 hours',
                'gameweeks_checked': 0,
                'reminders_sent': 0
            }
        
        total_reminders = 0
        failed_count = 0
        gameweeks_processed = 0
        
        for gameweek in gameweeks:
            gameweeks_processed += 1
            
            # Get all active users
            all_users = User.objects.filter(is_active=True)
            
            # Get users who have already submitted predictions for this game week
            users_with_predictions = Prediction.objects.filter(
                game__game_week=gameweek
            ).values_list('user_id', flat=True).distinct()
            
            # Get users without predictions
            users_without_predictions = all_users.exclude(id__in=users_with_predictions)
            
            # Send reminders to users without predictions
            for user in users_without_predictions:
                try:
                    # Create deadline reminder notification
                    notification = create_deadline_reminder_notification(
                        user=user,
                        game_week=gameweek,
                        hours_remaining=24,
                        predictions_submitted=0,
                        send_email=False  # Email can be enabled based on user preferences
                    )
                    
                    if notification:
                        total_reminders += 1
                except Exception as e:
                    import logging
                    logger = logging.getLogger(__name__)
                    logger.error(f"Failed to send 24h reminder to user {user.id}: {e}")
                    failed_count += 1
        
        return {
            'status': 'success',
            'message': f'Sent {total_reminders} 24-hour deadline reminders',
            'gameweeks_checked': gameweeks_processed,
            'reminders_sent': total_reminders,
            'failed': failed_count
        }
        
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error sending 24-hour deadline reminders: {e}")
        
        return {
            'status': 'error',
            'message': str(e),
            'reminders_sent': 0
        }


@shared_task
def send_2h_deadline_reminders():
    """
    Periodic task to send 2-hour deadline reminder notifications.
    Queries users who haven't submitted predictions for game weeks with imminent deadlines.
    Scheduled to run every 30 minutes.
    
    Returns:
        dict: Summary of reminders sent including success/failure counts
    """
    from datetime import timedelta
    from gamification.models import GameWeek, Prediction
    from users.models import User
    from notifications.utils import create_deadline_reminder_notification
    
    try:
        # Find game weeks with deadline between 1.5 and 2.5 hours from now
        # (to account for task running every 30 minutes)
        now = timezone.now()
        deadline_start = now + timedelta(hours=1.5)
        deadline_end = now + timedelta(hours=2.5)
        
        # Get published, non-completed game weeks with deadline in the target window
        gameweeks = GameWeek.objects.filter(
            is_published=True,
            is_completed=False,
            prediction_deadline__gte=deadline_start,
            prediction_deadline__lte=deadline_end
        )
        
        if not gameweeks.exists():
            return {
                'status': 'success',
                'message': 'No game weeks with deadline in 2 hours',
                'gameweeks_checked': 0,
                'reminders_sent': 0
            }
        
        total_reminders = 0
        failed_count = 0
        gameweeks_processed = 0
        
        for gameweek in gameweeks:
            gameweeks_processed += 1
            
            # Get all active users
            all_users = User.objects.filter(is_active=True)
            
            # Get users who have already submitted predictions for this game week
            users_with_predictions = Prediction.objects.filter(
                game__game_week=gameweek
            ).values_list('user_id', flat=True).distinct()
            
            # Get users without predictions
            users_without_predictions = all_users.exclude(id__in=users_with_predictions)
            
            # Send urgent reminders to users without predictions
            for user in users_without_predictions:
                try:
                    # Create urgent deadline reminder notification
                    notification = create_deadline_reminder_notification(
                        user=user,
                        game_week=gameweek,
                        hours_remaining=2,
                        predictions_submitted=0,
                        send_email=True  # Send email for urgent reminders
                    )
                    
                    if notification:
                        total_reminders += 1
                except Exception as e:
                    import logging
                    logger = logging.getLogger(__name__)
                    logger.error(f"Failed to send 2h reminder to user {user.id}: {e}")
                    failed_count += 1
        
        return {
            'status': 'success',
            'message': f'Sent {total_reminders} 2-hour deadline reminders',
            'gameweeks_checked': gameweeks_processed,
            'reminders_sent': total_reminders,
            'failed': failed_count
        }
        
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error sending 2-hour deadline reminders: {e}")
        
        return {
            'status': 'error',
            'message': str(e),
            'reminders_sent': 0
        }


@shared_task
def send_monthly_top10_notifications(year, month):
    """
    Send notifications to all users who achieved monthly top 10 ranking.
    Includes rank information in the notification.
    
    Args:
        year: Year of the month (e.g., 2024)
        month: Month number (1-12)
        
    Returns:
        dict: Summary of notifications sent including success/failure counts
    """
    from datetime import date
    from gamification.models import SeasonalAchievement
    from notifications.utils import create_monthly_top10_notification
    
    try:
        # Create date object for the first day of the month
        month_date = date(year, month, 1)
        
        # Get all monthly top 10 achievements for this month
        achievements = SeasonalAchievement.objects.filter(
            achievement_type='monthly_top10',
            month=month_date
        ).select_related('user').order_by('rank')
        
        if not achievements.exists():
            return {
                'status': 'success',
                'message': f'No monthly top 10 achievements found for {month_date.strftime("%B %Y")}',
                'year': year,
                'month': month,
                'notifications_sent': 0
            }
        
        notifications_sent = 0
        failed_count = 0
        
        for achievement in achievements:
            try:
                # Create monthly top 10 notification
                notification = create_monthly_top10_notification(
                    user=achievement.user,
                    rank=achievement.rank,
                    month=month_date,
                    points_earned=achievement.points_earned,
                    send_email=True  # Send email for monthly achievements
                )
                
                if notification:
                    notifications_sent += 1
            except Exception as e:
                import logging
                logger = logging.getLogger(__name__)
                logger.error(
                    f"Failed to send monthly top 10 notification to user {achievement.user.id}: {e}"
                )
                failed_count += 1
        
        return {
            'status': 'success',
            'message': f'Sent {notifications_sent} monthly top 10 notifications for {month_date.strftime("%B %Y")}',
            'year': year,
            'month': month,
            'month_name': month_date.strftime('%B %Y'),
            'total_achievements': achievements.count(),
            'notifications_sent': notifications_sent,
            'failed': failed_count
        }
        
    except ValueError as e:
        # Invalid date
        return {
            'status': 'error',
            'message': f'Invalid date: year={year}, month={month}',
            'year': year,
            'month': month,
            'notifications_sent': 0
        }
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error sending monthly top 10 notifications: {e}")
        
        return {
            'status': 'error',
            'message': str(e),
            'year': year,
            'month': month,
            'notifications_sent': 0
        }


@shared_task
def refresh_leaderboard_caches():
    """
    Periodic task to refresh leaderboard caches.
    Ensures leaderboards are updated even if cache invalidation fails.
    Scheduled to run every 5 minutes.
    
    Returns:
        dict: Summary of cache refresh operation
    """
    from gamification.services import LeaderboardService
    from communities.models import League
    
    try:
        # Invalidate all caches to force refresh on next request
        result = LeaderboardService.invalidate_leaderboard_cache()
        
        if result['success']:
            # Pre-warm caches by fetching leaderboards
            # This ensures fresh data is available immediately
            
            # Warm global leaderboard cache
            LeaderboardService.get_global_leaderboard(limit=100, use_cache=False)
            
            # Warm league leaderboard caches
            leagues = League.objects.all()
            for league in leagues:
                try:
                    LeaderboardService.get_league_leaderboard(
                        league_code=league.code,
                        limit=100,
                        use_cache=False
                    )
                except Exception as e:
                    import logging
                    logger = logging.getLogger(__name__)
                    logger.warning(f"Failed to warm cache for league {league.code}: {e}")
            
            return {
                'status': 'success',
                'message': 'Leaderboard caches refreshed successfully',
                'caches_invalidated': len(result['invalidated_keys']),
                'leagues_warmed': leagues.count() + 1  # +1 for global
            }
        else:
            return {
                'status': 'partial',
                'message': 'Cache invalidation had issues',
                'error': result.get('error', 'Unknown error'),
                'caches_invalidated': len(result['invalidated_keys'])
            }
    
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error refreshing leaderboard caches: {e}")
        
        return {
            'status': 'error',
            'message': str(e)
        }


@shared_task
def verify_score_consistency():
    """
    Periodic task to verify score calculation consistency.
    Checks for discrepancies between predictions and game week scores.
    Scheduled to run daily at 4 AM.
    
    Returns:
        dict: Summary of verification results including any errors found
    """
    from gamification.models import GameWeek
    from gamification.services import ScoringService
    
    try:
        # Get all completed game weeks
        completed_gameweeks = GameWeek.objects.filter(is_completed=True)
        
        total_gameweeks = completed_gameweeks.count()
        gameweeks_with_errors = 0
        all_errors = []
        
        for gameweek in completed_gameweeks:
            verification = ScoringService.verify_gameweek_scores(gameweek.id)
            
            if not verification['is_valid']:
                gameweeks_with_errors += 1
                all_errors.extend(verification['errors'])
        
        if gameweeks_with_errors > 0:
            import logging
            logger = logging.getLogger(__name__)
            logger.warning(
                f"Score consistency check found errors in {gameweeks_with_errors} game weeks. "
                f"Total errors: {len(all_errors)}"
            )
            for error in all_errors[:10]:  # Log first 10 errors
                logger.warning(f"Score inconsistency: {error}")
        
        return {
            'status': 'success',
            'message': f'Verified {total_gameweeks} game weeks',
            'total_gameweeks': total_gameweeks,
            'gameweeks_with_errors': gameweeks_with_errors,
            'total_errors': len(all_errors),
            'sample_errors': all_errors[:5] if all_errors else []
        }
    
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error verifying score consistency: {e}")
        
        return {
            'status': 'error',
            'message': str(e)
        }


@shared_task
def fix_user_cumulative_scores():
    """
    Task to fix cumulative score inconsistencies for all users.
    Recalculates total scores from game week scores.
    Should be run manually when score inconsistencies are detected.
    
    Returns:
        dict: Summary of score corrections
    """
    from users.models import User
    from gamification.services import ScoringService
    
    try:
        # Get all users who have game week scores
        from gamification.models import GameWeekScore
        user_ids = GameWeekScore.objects.values_list('user_id', flat=True).distinct()
        
        total_users = len(user_ids)
        corrected_count = 0
        failed_count = 0
        corrections = []
        
        for user_id in user_ids:
            try:
                result = ScoringService.recalculate_user_cumulative_score(user_id)
                
                if result['was_corrected']:
                    corrected_count += 1
                    corrections.append({
                        'user_id': result['user_id'],
                        'username': result['username'],
                        'old_score': result['old_score'],
                        'new_score': result['new_score'],
                        'difference': result['difference']
                    })
            except Exception as e:
                import logging
                logger = logging.getLogger(__name__)
                logger.error(f"Error fixing cumulative score for user {user_id}: {e}")
                failed_count += 1
        
        # Invalidate leaderboard caches after corrections
        if corrected_count > 0:
            from gamification.services import LeaderboardService
            LeaderboardService.invalidate_leaderboard_cache()
        
        return {
            'status': 'success',
            'message': f'Fixed cumulative scores for {corrected_count}/{total_users} users',
            'total_users': total_users,
            'corrected_count': corrected_count,
            'failed_count': failed_count,
            'corrections': corrections[:10]  # Return first 10 corrections
        }
    
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error fixing user cumulative scores: {e}")
        
        return {
            'status': 'error',
            'message': str(e)
        }


@shared_task
def lock_game_week_selections(game_week_id=None):
    """
    Lock mini-league game week selections when prediction deadline has passed.
    Sets is_locked=True on all selections for game weeks with passed deadlines.
    
    This task runs hourly to check for passed deadlines and lock selections
    to prevent further modifications. Provides audit trail through logging.
    
    Args:
        game_week_id: Optional ID of specific GameWeek to lock. If None, checks all unlocked selections.
        
    Returns:
        dict: Summary of locking operation including selections locked and any errors
    """
    from gamification.models import MiniLeagueGameWeek, GameWeek
    import logging
    
    logger = logging.getLogger(__name__)
    
    try:
        now = timezone.now()
        
        # Build query for unlocked selections with passed deadlines
        query = MiniLeagueGameWeek.objects.filter(
            is_locked=False,
            game_week__prediction_deadline__lt=now
        ).select_related('mini_league', 'game_week', 'created_by')
        
        # If specific game week provided, filter to that game week
        if game_week_id:
            try:
                game_week = GameWeek.objects.get(id=game_week_id)
                query = query.filter(game_week=game_week)
                logger.info(f"Checking selections for specific game week {game_week_id}")
            except GameWeek.DoesNotExist:
                logger.error(f"GameWeek with id {game_week_id} not found")
                return {
                    'status': 'error',
                    'message': f'GameWeek with id {game_week_id} not found',
                    'game_week_id': game_week_id,
                    'selections_locked': 0
                }
        
        # Get all selections that need to be locked
        selections_to_lock = list(query)
        total_selections = len(selections_to_lock)
        
        if total_selections == 0:
            logger.info("No game week selections need to be locked")
            return {
                'status': 'success',
                'message': 'No selections need to be locked',
                'selections_checked': 0,
                'selections_locked': 0
            }
        
        # Lock each selection and log for audit trail
        locked_count = 0
        errors = []
        locked_details = []
        
        for selection in selections_to_lock:
            try:
                # Lock the selection
                selection.is_locked = True
                selection.save(update_fields=['is_locked', 'modified_at'])
                
                locked_count += 1
                
                # Log for audit trail
                logger.info(
                    f"Locked game week selection: League '{selection.mini_league.name}' "
                    f"(ID: {selection.mini_league.id}), "
                    f"Game Week {selection.game_week.week_number} "
                    f"(ID: {selection.game_week.id}), "
                    f"Deadline: {selection.game_week.prediction_deadline}, "
                    f"Created by: {selection.created_by.username if selection.created_by else 'Unknown'}"
                )
                
                # Store details for response
                locked_details.append({
                    'league_id': selection.mini_league.id,
                    'league_name': selection.mini_league.name,
                    'game_week_id': selection.game_week.id,
                    'game_week_number': selection.game_week.week_number,
                    'deadline': selection.game_week.prediction_deadline.isoformat(),
                    'created_by': selection.created_by.username if selection.created_by else None
                })
                
            except Exception as e:
                error_msg = (
                    f"Error locking selection for league {selection.mini_league.id}, "
                    f"game week {selection.game_week.id}: {str(e)}"
                )
                logger.error(error_msg)
                errors.append(error_msg)
                continue
        
        # Summary logging
        if locked_count > 0:
            logger.info(
                f"Successfully locked {locked_count} game week selections "
                f"with passed deadlines"
            )
        
        if errors:
            logger.warning(
                f"Completed with {len(errors)} errors while locking selections"
            )
        
        result = {
            'status': 'success' if not errors else 'partial',
            'message': f'Locked {locked_count}/{total_selections} selections',
            'selections_checked': total_selections,
            'selections_locked': locked_count,
            'errors': errors if errors else [],
            'locked_details': locked_details[:10]  # Return first 10 for brevity
        }
        
        if game_week_id:
            result['game_week_id'] = game_week_id
        
        return result
        
    except Exception as e:
        logger.error(f"Unexpected error in lock_game_week_selections: {e}", exc_info=True)
        return {
            'status': 'error',
            'message': str(e),
            'selections_locked': 0
        }


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def calculate_mini_league_scores(self, league_id, game_week_id):
    """
    Calculate per-game-week scores for all members in a mini-league.
    Updates both per-game-week and cumulative scores in MiniLeagueMemberScore model.
    
    This task should be triggered when:
    - A game week is completed and all results are available
    - Scores need to be recalculated for a specific game week
    
    Args:
        league_id: ID of the MiniLeague to calculate scores for
        game_week_id: ID of the GameWeek to calculate scores for
        
    Returns:
        dict: Summary of score calculation results including members processed,
              scores updated, and any errors encountered
    """
    from django.db.models import Sum, Count, Q
    from gamification.models import (
        MiniLeague, MiniLeagueMembership, MiniLeagueGameWeek,
        MiniLeagueGameWeekGame, Prediction, MiniLeagueMemberScore, GameWeek
    )
    from gamification.utils import invalidate_mini_league_leaderboard_cache
    import logging
    
    logger = logging.getLogger(__name__)
    
    try:
        # Validate inputs
        try:
            league = MiniLeague.objects.get(id=league_id)
        except MiniLeague.DoesNotExist:
            logger.error(f"MiniLeague with id {league_id} not found")
            return {
                'status': 'error',
                'message': f'MiniLeague with id {league_id} not found',
                'league_id': league_id,
                'game_week_id': game_week_id
            }
        
        try:
            game_week = GameWeek.objects.get(id=game_week_id)
        except GameWeek.DoesNotExist:
            logger.error(f"GameWeek with id {game_week_id} not found")
            return {
                'status': 'error',
                'message': f'GameWeek with id {game_week_id} not found',
                'league_id': league_id,
                'game_week_id': game_week_id
            }
        
        # Check if league has game selections for this game week
        try:
            league_game_week = MiniLeagueGameWeek.objects.get(
                mini_league_id=league_id,
                game_week_id=game_week_id
            )
        except MiniLeagueGameWeek.DoesNotExist:
            logger.warning(
                f"No game selections found for league {league_id} in game week {game_week_id}"
            )
            return {
                'status': 'error',
                'message': f'No game selections found for league {league.name} in game week {game_week.week_number}',
                'league_id': league_id,
                'game_week_id': game_week_id
            }
        
        # Get all games selected for this league's game week
        selected_game_ids = MiniLeagueGameWeekGame.objects.filter(
            mini_league_game_week=league_game_week
        ).values_list('game_id', flat=True)
        
        if not selected_game_ids:
            logger.warning(
                f"No games selected for league {league_id} in game week {game_week_id}"
            )
            return {
                'status': 'error',
                'message': f'No games selected for league {league.name} in game week {game_week.week_number}',
                'league_id': league_id,
                'game_week_id': game_week_id
            }
        
        # Get all members of the league
        memberships = MiniLeagueMembership.objects.filter(
            league_id=league_id
        ).select_related('user')
        
        if not memberships.exists():
            logger.info(f"No members in league {league_id}")
            return {
                'status': 'success',
                'message': f'No members in league {league.name}',
                'league_id': league_id,
                'game_week_id': game_week_id,
                'members_processed': 0
            }
        
        members_processed = 0
        scores_updated = 0
        errors = []
        
        # Calculate scores for each member
        for membership in memberships:
            user = membership.user
            
            try:
                # Get user's predictions for the selected games
                predictions = Prediction.objects.filter(
                    user=user,
                    game_id__in=selected_game_ids
                ).select_related('game')
                
                # Calculate stats for this game week
                stats = predictions.aggregate(
                    total_points=Sum('points_earned'),
                    correct=Count('id', filter=Q(is_correct=True)),
                    total=Count('id')
                )
                
                points = stats['total_points'] or 0
                correct = stats['correct'] or 0
                total = stats['total'] or 0
                
                # Create or update per-game-week score
                game_week_score, created = MiniLeagueMemberScore.objects.update_or_create(
                    mini_league=league,
                    user=user,
                    game_week=game_week,
                    defaults={
                        'points': points,
                        'correct_predictions': correct,
                        'total_predictions': total
                    }
                )
                
                scores_updated += 1
                members_processed += 1
                
                logger.debug(
                    f"Updated game week score for user {user.id} in league {league_id}, "
                    f"game week {game_week_id}: {points} points, {correct}/{total} correct"
                )
                
            except Exception as e:
                error_msg = f"Error calculating score for user {user.id}: {str(e)}"
                logger.error(error_msg)
                errors.append(error_msg)
                continue
        
        # Now calculate cumulative scores for all members
        cumulative_updated = 0
        
        for membership in memberships:
            user = membership.user
            
            try:
                # Get all game week scores for this user in this league
                game_week_scores = MiniLeagueMemberScore.objects.filter(
                    mini_league=league,
                    user=user,
                    game_week__isnull=False  # Only per-game-week scores
                ).aggregate(
                    cumulative_points=Sum('points'),
                    cumulative_correct=Sum('correct_predictions'),
                    cumulative_total=Sum('total_predictions')
                )
                
                cumulative_points = game_week_scores['cumulative_points'] or 0
                cumulative_correct = game_week_scores['cumulative_correct'] or 0
                cumulative_total = game_week_scores['cumulative_total'] or 0
                
                # Create or update cumulative score (game_week=None)
                cumulative_score, created = MiniLeagueMemberScore.objects.update_or_create(
                    mini_league=league,
                    user=user,
                    game_week=None,  # NULL for cumulative
                    defaults={
                        'points': cumulative_points,
                        'correct_predictions': cumulative_correct,
                        'total_predictions': cumulative_total
                    }
                )
                
                cumulative_updated += 1
                
                logger.debug(
                    f"Updated cumulative score for user {user.id} in league {league_id}: "
                    f"{cumulative_points} points, {cumulative_correct}/{cumulative_total} correct"
                )
                
            except Exception as e:
                error_msg = f"Error calculating cumulative score for user {user.id}: {str(e)}"
                logger.error(error_msg)
                errors.append(error_msg)
                continue
        
        # Invalidate mini-league leaderboard cache
        try:
            invalidate_mini_league_leaderboard_cache(league_id)
            logger.info(f"Invalidated leaderboard cache for league {league_id}")
        except Exception as e:
            logger.warning(f"Failed to invalidate cache for league {league_id}: {e}")
        
        result = {
            'status': 'success',
            'message': f'Calculated scores for {members_processed} members in {league.name}',
            'league_id': league_id,
            'league_name': league.name,
            'game_week_id': game_week_id,
            'game_week_number': game_week.week_number,
            'members_processed': members_processed,
            'game_week_scores_updated': scores_updated,
            'cumulative_scores_updated': cumulative_updated,
            'errors': errors if errors else []
        }
        
        if errors:
            logger.warning(
                f"Score calculation completed with {len(errors)} errors for league {league_id}, "
                f"game week {game_week_id}"
            )
        else:
            logger.info(
                f"Successfully calculated scores for league {league_id}, game week {game_week_id}: "
                f"{members_processed} members processed"
            )
        
        return result
        
    except Exception as e:
        logger.error(
            f"Unexpected error in calculate_mini_league_scores for league {league_id}, "
            f"game week {game_week_id}: {e}",
            exc_info=True
        )
        
        # Retry the task if we haven't exceeded max retries
        try:
            raise self.retry(exc=e, countdown=60)
        except self.MaxRetriesExceededError:
            logger.error(
                f"Max retries exceeded for calculate_mini_league_scores "
                f"(league {league_id}, game week {game_week_id})"
            )
            return {
                'status': 'error',
                'message': f'Failed after {self.max_retries} retries: {str(e)}',
                'league_id': league_id,
                'game_week_id': game_week_id
            }
