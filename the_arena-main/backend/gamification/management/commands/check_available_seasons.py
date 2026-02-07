"""
Management command to check available seasons from API-SPORTS.
Helps determine which seasons have data available.

Usage:
  python manage.py check_available_seasons
  python manage.py check_available_seasons --league EPL
"""
import logging
import requests
from datetime import datetime
from django.core.management.base import BaseCommand

from gamification.models import APIConfiguration
from communities.models import League

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = 'Check available seasons from API-SPORTS'

    def add_arguments(self, parser):
        parser.add_argument(
            '--league',
            type=str,
            choices=['EPL', 'LAL', 'SA', 'BL', 'L1'],
            help='Check specific league (default: EPL)'
        )

    def handle(self, *args, **options):
        league_code = options.get('league', 'EPL')

        self.stdout.write(
            self.style.SUCCESS(
                f'\n{"=" * 70}\n'
                f'Checking Available Seasons\n'
                f'{"=" * 70}\n'
            )
        )

        # Check API configuration
        api_config = APIConfiguration.objects.filter(is_active=True).first()
        if not api_config:
            self.stdout.write(
                self.style.ERROR(
                    'No active API configuration found.\n'
                    'Run: python manage.py setup_api'
                )
            )
            return

        # Get league
        league = League.objects.filter(code=league_code).first()
        if not league:
            self.stdout.write(
                self.style.ERROR(
                    f'League {league_code} not found'
                )
            )
            return

        self.stdout.write(f'Checking: {league.name} ({league.code})')
        self.stdout.write(f'API: {api_config.get_provider_display()}\n')

        # Map league codes to API IDs
        league_id_map = {
            'EPL': 39,
            'LAL': 140,
            'SA': 135,
            'BL': 78,
            'L1': 61,
        }

        league_id = league_id_map.get(league_code)
        if not league_id:
            return

        # Fetch seasons
        seasons = self.fetch_available_seasons(api_config, league_id)

        if not seasons:
            self.stdout.write(
                self.style.WARNING(
                    '\n⚠️  Could not fetch available seasons'
                )
            )
            return

        # Display seasons
        self.stdout.write(
            f'\n{"=" * 70}\n'
            f'Available Seasons\n'
            f'{"=" * 70}\n'
        )

        current_year = datetime.now().year
        current_month = datetime.now().month

        for season_info in seasons:
            year = season_info['year']
            start = season_info.get('start', 'N/A')
            end = season_info.get('end', 'N/A')
            current = season_info.get('current', False)

            # Determine season string
            season_str = f"{year}-{year + 1}"

            # Mark current season
            marker = ' ← CURRENT' if current else ''

            # Mark recommended
            if current_year - 1 <= year <= current_year:
                marker += ' ✓ RECOMMENDED'

            self.stdout.write(
                f'  {season_str:15} ({start} to {end}){marker}'
            )

        # Recommendations
        self.stdout.write(
            f'\n{"=" * 70}\n'
            f'Recommendations\n'
            f'{"=" * 70}\n'
        )

        if current_month < 8:
            recommended_year = current_year - 1
        else:
            recommended_year = current_year

        self.stdout.write(
            f'\nTo sync current season, use:\n'
            f'  python manage.py sync_season_fixtures --season {recommended_year}\n'
        )

        self.stdout.write(
            f'\nTo sync last season, use:\n'
            f'  python manage.py sync_season_fixtures --season {recommended_year - 1}\n'
        )

    def fetch_available_seasons(self, api_config, league_id):
        """Fetch available seasons from API-SPORTS"""

        base_url = api_config.base_url.rstrip('/')

        # Determine authentication
        if 'api-sports.io' in base_url:
            headers = {'x-apisports-key': api_config.api_key}
        else:
            headers = {
                'x-rapidapi-key': api_config.api_key,
                'x-rapidapi-host': 'api-football-v1.p.rapidapi.com'
            }

        url = f"{base_url}/leagues"
        params = {'id': league_id}

        try:
            self.stdout.write('Fetching from API...')
            response = requests.get(url, headers=headers, params=params, timeout=30)
            response.raise_for_status()

            data = response.json()
            leagues = data.get('response', [])

            if not leagues:
                return []

            # Get seasons from first league
            league_data = leagues[0]
            seasons = league_data.get('seasons', [])

            return sorted(seasons, key=lambda x: x['year'], reverse=True)

        except requests.exceptions.RequestException as e:
            self.stdout.write(
                self.style.ERROR(
                    f'API request failed: {str(e)}'
                )
            )
            logger.error(f'API request failed: {e}', exc_info=True)
            return []
