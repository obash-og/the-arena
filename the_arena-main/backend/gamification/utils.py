"""
Utility functions for gamification module.
Handles score calculation and badge awarding logic.
"""
from django.utils import timezone
from django.db import transaction
from users.models import User, Badge, UserBadge


def check_and_award_user_badges(user):
    """
    Check badge eligibility for a user based on Total Cumulative Score.
    Award badges if user qualifies and hasn't earned them yet.
    
    Badge Tiers:
    - Bronze Expert: 100 points
    - Silver Expert: 500 points
    - Gold Master: 1000 points
    - Platinum Oracle: 2500 points
    
    Returns dict with awarded badges information.
    """
    result = {
        'user_id': user.id,
        'username': user.username,
        'total_cumulative_score': user.total_cumulative_score,
        'current_badge': user.current_badge,
        'newly_awarded_badges': []
    }

    # Get all badges ordered by points required
    badges = Badge.objects.all().order_by('points_required')

    # Get badges user has already earned
    earned_badge_ids = UserBadge.objects.filter(user=user).values_list('badge_id', flat=True)

    highest_badge = None

    for badge in badges:
        # Check if user qualifies for this badge
        if user.total_cumulative_score >= badge.points_required:
            highest_badge = badge
            
            # Award badge if not already earned
            if badge.id not in earned_badge_ids:
                with transaction.atomic():
                    UserBadge.objects.create(
                        user=user,
                        badge=badge
                    )
                    
                    result['newly_awarded_badges'].append({
                        'badge_id': badge.id,
                        'badge_name': badge.name,
                        'tier': badge.tier,
                        'points_required': badge.points_required
                    })
                    
                    # Create notification for badge award
                    from notifications.utils import create_badge_notification
                    create_badge_notification(user, badge)

    # Update user's current badge to the highest earned
    if highest_badge:
        user.current_badge = highest_badge.tier
        user.save()
        result['current_badge'] = user.current_badge

    return result


def calculate_badge_progress(user):
    """
    Calculate user's progress towards the next badge.
    
    Returns dict with current badge, next badge, and progress information.
    """
    badges = Badge.objects.all().order_by('points_required')
    current_score = user.total_cumulative_score

    current_badge = None
    next_badge = None

    for badge in badges:
        if current_score >= badge.points_required:
            current_badge = badge
        elif current_score < badge.points_required and next_badge is None:
            next_badge = badge

    if current_badge and next_badge:
        points_needed = next_badge.points_required - current_score
        progress_percentage = (
            (current_score - current_badge.points_required) /
            (next_badge.points_required - current_badge.points_required)
        ) * 100
    elif next_badge:
        # User hasn't earned any badge yet
        points_needed = next_badge.points_required - current_score
        progress_percentage = (current_score / next_badge.points_required) * 100
    else:
        # User has earned all badges
        points_needed = 0
        progress_percentage = 100

    return {
        'current_badge': {
            'id': current_badge.id if current_badge else None,
            'name': current_badge.name if current_badge else None,
            'tier': current_badge.tier if current_badge else None,
            'points_required': current_badge.points_required if current_badge else 0
        },
        'next_badge': {
            'id': next_badge.id if next_badge else None,
            'name': next_badge.name if next_badge else None,
            'tier': next_badge.tier if next_badge else None,
            'points_required': next_badge.points_required if next_badge else None
        },
        'current_score': current_score,
        'points_needed': points_needed,
        'progress_percentage': round(progress_percentage, 2)
    }



def generate_unique_league_code():
    """
    Generate a unique 8-character alphanumeric code for mini-league invitations.
    Uses cryptographically secure random generation and checks uniqueness.
    
    Character set excludes ambiguous characters (0, O, I, 1) to avoid confusion.
    With 32 possible characters and 8 positions, there are 32^8 = 1,099,511,627,776
    possible codes, making collisions extremely unlikely.
    
    Returns:
        str: Unique 8-character uppercase alphanumeric code
        
    Raises:
        ValueError: If unable to generate unique code after maximum attempts
    """
    import secrets
    import string
    from gamification.models import MiniLeague
    
    # Character set: uppercase letters and digits (excludes ambiguous characters)
    # Removed: 0, O, I, 1 to avoid confusion
    charset = string.ascii_uppercase.replace('O', '').replace('I', '') + string.digits.replace('0', '').replace('1', '')
    
    # With 32 characters and 8 positions, collision probability is extremely low
    # 100 attempts should be more than sufficient
    max_attempts = 100
    
    for attempt in range(max_attempts):
        # Generate 8-character code using cryptographically secure random
        code = ''.join(secrets.choice(charset) for _ in range(8))
        
        # Check uniqueness against existing codes
        if not MiniLeague.objects.filter(code=code).exists():
            return code
    
    # Fallback: if we somehow can't generate a unique code after 100 attempts
    # (extremely unlikely with 8 characters and 32-character charset)
    # This would only happen if there are billions of leagues in the database
    raise ValueError(
        f"Unable to generate unique league code after {max_attempts} attempts. "
        "This is extremely rare and may indicate a database issue."
    )


def calculate_league_leaderboard(league_id, game_week_id=None):
    """
    Calculate rankings for all members in a mini-league based on selected games.
    
    Ranking logic:
    1. Sort by total_points (descending)
    2. If tied, sort by correct_predictions (descending)
    3. If still tied, sort by joined_at (ascending - earlier join date wins)
    
    Args:
        league_id: ID of the MiniLeague
        game_week_id: Optional ID of GameWeek to filter by specific game week
    
    Returns:
        list: List of dicts containing user, rank, total_points, correct_predictions,
              total_predictions, accuracy, and joined_at for each member, sorted by rank
    """
    from django.db.models import Sum, Count, Q
    from gamification.models import MiniLeague, MiniLeagueMembership, Prediction, MiniLeagueGameWeekGame
    
    # Get league
    league = MiniLeague.objects.get(id=league_id)
    
    # Determine which games to include
    if game_week_id:
        # Filter by specific game week selection
        league_game_ids = MiniLeagueGameWeekGame.objects.filter(
            mini_league_game_week__mini_league_id=league_id,
            mini_league_game_week__game_week_id=game_week_id
        ).values_list('game_id', flat=True)
    else:
        # Use old static game selection (backward compatibility)
        league_game_ids = league.league_games.values_list('game_id', flat=True)
    
    # Get all members of the league with join date
    members = MiniLeagueMembership.objects.filter(league_id=league_id).select_related('user')
    
    leaderboard = []
    for membership in members:
        user = membership.user
        
        # Aggregate prediction stats ONLY for games in this league/game week
        stats = Prediction.objects.filter(
            user=user,
            game_id__in=league_game_ids
        ).aggregate(
            total_points=Sum('points_earned'),
            correct=Count('id', filter=Q(is_correct=True)),
            total=Count('id')
        )
        
        total_points = stats['total_points'] or 0
        correct_predictions = stats['correct'] or 0
        total_predictions = stats['total'] or 0
        accuracy = (correct_predictions / total_predictions * 100) if total_predictions > 0 else 0.0
        
        leaderboard.append({
            'user': user,
            'total_points': total_points,
            'correct_predictions': correct_predictions,
            'total_predictions': total_predictions,
            'accuracy': accuracy,
            'joined_at': membership.joined_at
        })
    
    # Sort by total points (descending), then by correct_predictions (descending), 
    # then by joined_at (ascending - earlier join date wins tiebreaker)
    leaderboard.sort(key=lambda x: (-x['total_points'], -x['correct_predictions'], x['joined_at']))
    
    # Assign ranks to all members
    for i, entry in enumerate(leaderboard, 1):
        entry['rank'] = i
    
    return leaderboard


def calculate_league_gameweek_scores(league_id, game_week_id):
    """
    Calculate scores for all members in a mini-league for a specific game week.
    
    This function calculates scores based on the games selected for a specific
    game week in the mini-league. It uses the same ranking logic as the main
    leaderboard function.
    
    Args:
        league_id: ID of the MiniLeague
        game_week_id: ID of the GameWeek to calculate scores for
    
    Returns:
        list: List of dicts containing user, rank, total_points, correct_predictions,
              total_predictions, accuracy, and joined_at for each member, sorted by rank
    """
    # Reuse the main leaderboard function with game_week_id filter
    return calculate_league_leaderboard(league_id, game_week_id=game_week_id)


def calculate_cumulative_scores(league_id):
    """
    Calculate cumulative scores for all members across all game weeks in a mini-league.
    
    This aggregates scores from all game weeks where the league has made game selections.
    Uses the MiniLeagueMemberScore model to efficiently retrieve per-game-week scores
    and sum them up for each member.
    
    Ranking logic (same as leaderboard):
    1. Sort by cumulative_points (descending)
    2. If tied, sort by total_correct_predictions (descending)
    3. If still tied, sort by joined_at (ascending - earlier join date wins)
    
    Args:
        league_id: ID of the MiniLeague
    
    Returns:
        list: List of dicts containing user, rank, cumulative_points, 
              total_correct_predictions, total_predictions, accuracy, 
              game_weeks_participated, and joined_at for each member, sorted by rank
    """
    from django.db.models import Sum, Count, Q
    from gamification.models import (
        MiniLeague, MiniLeagueMembership, MiniLeagueMemberScore, 
        MiniLeagueGameWeek, Prediction, MiniLeagueGameWeekGame
    )
    
    # Get league
    league = MiniLeague.objects.get(id=league_id)
    
    # Get all members of the league with join date
    members = MiniLeagueMembership.objects.filter(league_id=league_id).select_related('user')
    
    # Get all game weeks that have selections for this league
    game_week_ids = MiniLeagueGameWeek.objects.filter(
        mini_league_id=league_id
    ).values_list('game_week_id', flat=True)
    
    cumulative_leaderboard = []
    
    for membership in members:
        user = membership.user
        
        # Calculate cumulative stats across all game weeks
        cumulative_points = 0
        total_correct = 0
        total_predictions = 0
        game_weeks_participated = 0
        
        for game_week_id in game_week_ids:
            # Get games selected for this game week
            game_ids = MiniLeagueGameWeekGame.objects.filter(
                mini_league_game_week__mini_league_id=league_id,
                mini_league_game_week__game_week_id=game_week_id
            ).values_list('game_id', flat=True)
            
            # Get user's predictions for these games
            stats = Prediction.objects.filter(
                user=user,
                game_id__in=game_ids
            ).aggregate(
                points=Sum('points_earned'),
                correct=Count('id', filter=Q(is_correct=True)),
                total=Count('id')
            )
            
            week_points = stats['points'] or 0
            week_correct = stats['correct'] or 0
            week_total = stats['total'] or 0
            
            if week_total > 0:
                game_weeks_participated += 1
                cumulative_points += week_points
                total_correct += week_correct
                total_predictions += week_total
        
        accuracy = (total_correct / total_predictions * 100) if total_predictions > 0 else 0.0
        
        cumulative_leaderboard.append({
            'user': user,
            'cumulative_points': cumulative_points,
            'total_correct_predictions': total_correct,
            'total_predictions': total_predictions,
            'accuracy': accuracy,
            'game_weeks_participated': game_weeks_participated,
            'joined_at': membership.joined_at
        })
    
    # Sort by cumulative points (descending), then by correct predictions (descending),
    # then by joined_at (ascending - earlier join date wins tiebreaker)
    cumulative_leaderboard.sort(
        key=lambda x: (-x['cumulative_points'], -x['total_correct_predictions'], x['joined_at'])
    )
    
    # Assign ranks to all members
    for i, entry in enumerate(cumulative_leaderboard, 1):
        entry['rank'] = i
    
    return cumulative_leaderboard


def calculate_user_rank_in_league(league, user):
    """
    Calculate a user's rank in a specific mini-league.
    
    Args:
        league: MiniLeague instance
        user: User instance
    
    Returns:
        int: User's rank in the league, or None if not a member
    """
    from gamification.models import MiniLeagueMembership
    
    # Check if user is a member
    if not MiniLeagueMembership.objects.filter(user=user, league=league).exists():
        return None
    
    # Calculate full leaderboard
    leaderboard = calculate_league_leaderboard(league.id)
    
    # Find user's rank
    for entry in leaderboard:
        if entry['user'].id == user.id:
            return entry['rank']
    
    return None


def invalidate_mini_league_leaderboard_cache(league_id):
    """
    Invalidate the cached leaderboard for a specific mini-league.
    
    This should be called when:
    - Prediction scores are updated
    - A member joins or leaves the league
    - Game results are finalized
    
    Invalidates both the default and cumulative leaderboard caches.
    
    Args:
        league_id: ID of the MiniLeague
    
    Returns:
        bool: True if at least one cache was invalidated, False if neither key existed
    """
    from django.core.cache import cache
    
    cache_key = f'mini_league_leaderboard_{league_id}'
    cumulative_cache_key = f'mini_league_leaderboard_cumulative_{league_id}'
    
    result1 = cache.delete(cache_key)
    result2 = cache.delete(cumulative_cache_key)
    
    return result1 or result2


def invalidate_all_mini_league_leaderboards_for_user(user_id):
    """
    Invalidate leaderboard cache for all mini-leagues a user is a member of.
    
    This should be called when a user's prediction scores are updated.
    Invalidates both the default and cumulative leaderboard caches.
    
    Args:
        user_id: ID of the User
    
    Returns:
        int: Number of caches invalidated
    """
    from django.core.cache import cache
    from gamification.models import MiniLeagueMembership
    
    # Get all leagues the user is a member of
    league_ids = MiniLeagueMembership.objects.filter(
        user_id=user_id
    ).values_list('league_id', flat=True)
    
    count = 0
    for league_id in league_ids:
        cache_key = f'mini_league_leaderboard_{league_id}'
        cumulative_cache_key = f'mini_league_leaderboard_cumulative_{league_id}'
        
        if cache.delete(cache_key):
            count += 1
        if cache.delete(cumulative_cache_key):
            count += 1
    
    return count
