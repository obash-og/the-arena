"""
Management command to manually calculate scores for game weeks.
Usage: 
  python manage.py calculate_scores                    # Calculate for all completed game weeks
  python manage.py calculate_scores --gameweek 25      # Calculate for specific game week
  python manage.py calculate_scores --all              # Recalculate all scores
"""
from django.core.management.base import BaseCommand
from django.db.models import Sum, Count, Q
from django.utils import timezone

from gamification.models import GameWeek, Game, Prediction, GameWeekScore, LeagueScore
from users.models import User, Badge, UserBadge
from notifications.utils import create_notification


class Command(BaseCommand):
    help = 'Calculate scores for completed game weeks'

    def add_arguments(self, parser):
        parser.add_argument(
            '--gameweek',
            type=int,
            help='Calculate scores for specific game week ID'
        )
        parser.add_argument(
            '--all',
            action='store_true',
            help='Recalculate all scores (including already calculated)'
        )

    def handle(self, *args, **options):
        gameweek_id = options.get('gameweek')
        recalculate_all = options.get('all')

        self.stdout.write(self.style.SUCCESS('Starting score calculation...'))

        if gameweek_id:
            # Calculate for specific game week
            try:
                gameweek = GameWeek.objects.get(id=gameweek_id)
                self.calculate_gameweek_scores(gameweek)
            except GameWeek.DoesNotExist:
                self.stdout.write(
                    self.style.ERROR(f'Game week with ID {gameweek_id} not found')
                )
                return
        else:
            # Calculate for all completed game weeks
            if recalculate_all:
                gameweeks = GameWeek.objects.filter(is_completed=True)
                self.stdout.write(f'Recalculating scores for {gameweeks.count()} game weeks...')
            else:
                gameweeks = GameWeek.objects.filter(
                    is_completed=True,
                    user_scores__calculated_at__isnull=True
                ).distinct()
                self.stdout.write(
                    f'Calculating scores for {gameweeks.count()} uncalculated game weeks...'
                )

            for gameweek in gameweeks:
                self.calculate_gameweek_scores(gameweek)

        self.stdout.write(self.style.SUCCESS('\nScore calculation complete!'))

    def calculate_gameweek_scores(self, gameweek):
        """Calculate scores for a specific game week"""
        self.stdout.write(f'\nProcessing Game Week {gameweek.week_number} ({gameweek.season})...')

        # Check if all games are completed
        incomplete_games = gameweek.games.filter(is_completed=False).count()
        if incomplete_games > 0:
            self.stdout.write(
                self.style.WARNING(
                    f'  ⚠ Warning: {incomplete_games} games are not completed yet'
                )
            )

        # Get all users who made predictions for this game week
        users_with_predictions = User.objects.filter(
            predictions__game__game_week=gameweek
        ).distinct()

        scores_updated = 0
        badges_awarded = 0

        for user in users_with_predictions:
            # Check correctness of all predictions
            predictions = Prediction.objects.filter(
                user=user,
                game__game_week=gameweek
            )

            total_points = 0
            correct_predictions = 0

            for prediction in predictions:
                if prediction.game.result:
                    prediction.check_correctness()
                    prediction.save()
                    total_points += prediction.points_earned
                    if prediction.is_correct:
                        correct_predictions += 1

            # Update or create GameWeekScore
            gameweek_score, created = GameWeekScore.objects.update_or_create(
                user=user,
                game_week=gameweek,
                defaults={
                    'total_points': total_points,
                    'correct_predictions': correct_predictions,
                    'calculated_at': timezone.now()
                }
            )

            # Update user's total cumulative score
            user.total_cumulative_score = GameWeekScore.objects.filter(
                user=user
            ).aggregate(total=Sum('total_points'))['total'] or 0
            user.save()

            # Update league scores
            self.update_league_scores(user, gameweek)

            # Check and award badges
            badges_awarded += self.check_and_award_badges(user)

            scores_updated += 1

        self.stdout.write(
            self.style.SUCCESS(
                f'  ✓ Updated scores for {scores_updated} users\n'
                f'  ✓ Awarded {badges_awarded} new badges'
            )
        )

    def update_league_scores(self, user, gameweek):
        """Update league-specific scores for a user"""
        # Get all predictions for this game week grouped by league
        from django.db.models import Sum
        from communities.models import League

        for league in League.objects.all():
            league_points = Prediction.objects.filter(
                user=user,
                game__game_week=gameweek,
                game__league=league,
                is_correct=True
            ).aggregate(total=Sum('points_earned'))['total'] or 0

            if league_points > 0:
                league_score, created = LeagueScore.objects.get_or_create(
                    user=user,
                    league=league
                )
                # Recalculate total league score
                total_league_points = Prediction.objects.filter(
                    user=user,
                    game__league=league,
                    is_correct=True
                ).aggregate(total=Sum('points_earned'))['total'] or 0

                league_score.total_points = total_league_points
                league_score.save()

    def check_and_award_badges(self, user):
        """Check if user qualifies for new badges and award them"""
        badges_awarded = 0

        # Get all badges ordered by points required
        badges = Badge.objects.all().order_by('points_required')

        for badge in badges:
            # Check if user has enough points and doesn't already have this badge
            if user.total_cumulative_score >= badge.points_required:
                user_badge, created = UserBadge.objects.get_or_create(
                    user=user,
                    badge=badge
                )

                if created:
                    badges_awarded += 1
                    # Update user's current badge to the highest earned
                    user.current_badge = badge.tier
                    user.save()

                    # Create notification
                    create_notification(
                        user=user,
                        notification_type='badge',
                        title='New Badge Earned!',
                        message=f'Congratulations! You\'ve earned the {badge.name} badge.',
                        link=f'/profile/badges'
                    )

                    self.stdout.write(
                        self.style.SUCCESS(
                            f'    🏆 Awarded {badge.name} to {user.username}'
                        )
                    )

        return badges_awarded
