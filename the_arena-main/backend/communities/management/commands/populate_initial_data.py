"""
Management command to populate initial data (leagues and badges).
Usage: python manage.py populate_initial_data
"""
from django.core.management.base import BaseCommand
from django.core.files import File
from communities.models import League
from users.models import Badge


class Command(BaseCommand):
    help = 'Populate initial data: leagues and badges'

    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS('Starting initial data population...'))
        
        # Create leagues
        leagues_created = self.create_leagues()
        
        # Create badges
        badges_created = self.create_badges()
        
        self.stdout.write(
            self.style.SUCCESS(
                f'\nInitial data population complete!\n'
                f'Leagues created: {leagues_created}\n'
                f'Badges created: {badges_created}'
            )
        )

    def create_leagues(self):
        """Create the 5 European football leagues"""
        self.stdout.write('Creating leagues...')
        
        leagues_data = [
            {
                'code': 'EPL',
                'name': 'English Premier League',
            },
            {
                'code': 'LAL',
                'name': 'La Liga',
            },
            {
                'code': 'SA',
                'name': 'Serie A',
            },
            {
                'code': 'BL',
                'name': 'Bundesliga',
            },
            {
                'code': 'L1',
                'name': 'Ligue 1',
            },
        ]
        
        created_count = 0
        for league_data in leagues_data:
            league, created = League.objects.get_or_create(
                code=league_data['code'],
                defaults={'name': league_data['name']}
            )
            if created:
                created_count += 1
                self.stdout.write(
                    self.style.SUCCESS(f'  ✓ Created league: {league.name}')
                )
            else:
                self.stdout.write(
                    self.style.WARNING(f'  - League already exists: {league.name}')
                )
        
        return created_count

    def create_badges(self):
        """Create the 4 badge tiers"""
        self.stdout.write('\nCreating badges...')
        
        badges_data = [
            {
                'name': 'Bronze Expert',
                'tier': 'bronze',
                'points_required': 0,
                'description': 'Entry level badge for new predictors. Start your journey to becoming a prediction master!',
            },
            {
                'name': 'Silver Expert',
                'tier': 'silver',
                'points_required': 500,
                'description': 'Intermediate badge for consistent predictors. You\'re showing real skill!',
            },
            {
                'name': 'Gold Master',
                'tier': 'gold',
                'points_required': 1500,
                'description': 'Advanced badge for skilled predictors. You\'re among the elite!',
            },
            {
                'name': 'Platinum Oracle',
                'tier': 'platinum',
                'points_required': 3000,
                'description': 'Elite badge for master predictors. You\'ve reached the pinnacle of prediction excellence!',
            },
        ]
        
        created_count = 0
        for badge_data in badges_data:
            badge, created = Badge.objects.get_or_create(
                tier=badge_data['tier'],
                defaults={
                    'name': badge_data['name'],
                    'points_required': badge_data['points_required'],
                    'description': badge_data['description'],
                }
            )
            if created:
                created_count += 1
                self.stdout.write(
                    self.style.SUCCESS(
                        f'  ✓ Created badge: {badge.name} ({badge.points_required} points)'
                    )
                )
            else:
                self.stdout.write(
                    self.style.WARNING(f'  - Badge already exists: {badge.name}')
                )
        
        return created_count
