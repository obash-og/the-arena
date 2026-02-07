from django.core.management.base import BaseCommand
from communities.models import League


class Command(BaseCommand):
    help = 'Populate the database with the 5 European football leagues'

    def handle(self, *args, **options):
        """Create the 5 leagues if they don't exist"""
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
        existing_count = 0

        for league_data in leagues_data:
            league, created = League.objects.get_or_create(
                code=league_data['code'],
                defaults={'name': league_data['name']}
            )
            
            if created:
                created_count += 1
                self.stdout.write(
                    self.style.SUCCESS(f'Created league: {league.name}')
                )
            else:
                existing_count += 1
                self.stdout.write(
                    self.style.WARNING(f'League already exists: {league.name}')
                )

        self.stdout.write(
            self.style.SUCCESS(
                f'\nSummary: {created_count} leagues created, {existing_count} already existed'
            )
        )
