"""
Management command to automatically create all game weeks and games for a season.
Fetches all fixtures from API-SPORTS and organizes them into weekly game weeks.

Usage:
  python manage.py sync_season_fixtures --season 2024
  python manage.py sync_season_fixtures --season 2024 --league EPL
  python manage.py sync_season_fixtures --season 2024 --start-week 1 --end-week 10
"""
import logging
import requests
from datetime import datetime, timedelta
from collections import defaultdict
from django.core.management.base import BaseCommand
from django.utils import timezone
from django.db import transaction

from gamification.models import GameWeek, Game, APIConfiguration
from communities.models import League

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = 'Automatically create all game weeks and games for a season from API-SPORTS'

    def add_arguments(self, parser):
        parser.add_argument(
            '--season',
            type=int,
            help='Season year (e.g., 2024 for 2024-2025 season). If not provided, uses current season.'
        )
        parser.add_argument(
            '--league',
            type=str,
            choices=['EPL', 'LAL', 'SA', 'BL', 'L1'],
            help='Specific league code (if not provided, syncs all leagues)'
        )
        parser.add_argument(
            '--start-week',
            type=int,
            help='Start from specific week number'
        )
        parser.add_argument(
            '--end-week',
            type=int,
            help='End at specific week number'
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Preview without creating'
        )

    def handle(self, *args, **options):
        season_year = options.get('season')

        # Auto-detect current season if not provided
        if not season_year:
            from datetime import datetime
            current_year = datetime.now().year
            current_month = datetime.now().month

            # If we're in Jan-July, season started last year
            # If we're in Aug-Dec, season started this year
            if current_month < 8:
                season_year = current_year - 1
            else:
                season_year = current_year

            self.stdout.write(
                self.style.WARNING(
                    f'\nNo season specified. Auto-detected current season: {season_year}-{season_year + 1}\n'
                )
            )

        league_code = options.get('league')
        start_week = options.get('start_week')
        end_week = options.get('end_week')
        dry_run = options.get('dry_run')

        season_str = f"{season_year}-{season_year + 1}"

        # Validate season year
        from datetime import datetime
        current_year = datetime.now().year

        if season_year > current_year:
            self.stdout.write(
                self.style.ERROR(
                    f'\n✗ Season {season_str} has not started yet!\n'
                    f'  Current year: {current_year}\n'
                    f'  Try: --season {current_year - 1} (for {current_year - 1}-{current_year})\n'
                    f'  Or:  --season {current_year} (for {current_year}-{current_year + 1}, if started)\n'
                )
            )
            return

        self.stdout.write(
            self.style.SUCCESS(
                f'\n{"=" * 70}\n'
                f'Syncing Season Fixtures: {season_str}\n'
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

        self.stdout.write(f'API Provider: {api_config.get_provider_display()}')
        self.stdout.write(f'Base URL: {api_config.base_url}\n')

        # Get leagues to process
        if league_code:
            leagues = League.objects.filter(code=league_code)
            if not leagues.exists():
                self.stdout.write(self.style.ERROR(
                    f'League {league_code} not found'))
                return
        else:
            leagues = League.objects.all()

        self.stdout.write(f'Processing {leagues.count()} league(s)...\n')

        # Fetch and organize fixtures by week
        all_fixtures_by_week = defaultdict(list)

        for league in leagues:
            self.stdout.write(f'\n{"-" * 70}')
            self.stdout.write(
                f'Fetching fixtures for {league.name} ({league.code})')
            self.stdout.write(f'{"-" * 70}')

            fixtures = self.fetch_league_fixtures(
                api_config=api_config,
                league=league,
                season_year=season_year
            )

            if not fixtures:
                self.stdout.write(
                    self.style.WARNING(
                        f'  ⚠️  No fixtures found for {league.code}'
                    )
                )
                continue

            self.stdout.write(f'  Found {len(fixtures)} fixtures')

            # Organize by round/week
            for fixture in fixtures:
                round_num = fixture.get('round_number', 0)
                if round_num:
                    all_fixtures_by_week[round_num].append({
                        'league': league,
                        'fixture': fixture
                    })

        if not all_fixtures_by_week:
            self.stdout.write(
                self.style.ERROR(
                    f'\n✗ No fixtures found for season {season_str}\n\n'
                    f'Possible reasons:\n'
                    f'  1. Season has not started yet\n'
                    f'  2. Wrong season year (use starting year, e.g., 2024 for 2024-2025)\n'
                    f'  3. API key issue\n'
                    f'  4. League not active in this season\n\n'
                    f'Current season is likely: {datetime.now().year - 1}-{datetime.now().year} or {datetime.now().year}-{datetime.now().year + 1}\n'
                    f'Try: python manage.py sync_season_fixtures --season {datetime.now().year - 1}\n'
                    f'Or:  python manage.py sync_season_fixtures --season {datetime.now().year}\n'
                )
            )
            return

        # Filter by week range if specified
        weeks_to_process = sorted(all_fixtures_by_week.keys())
        if start_week:
            weeks_to_process = [w for w in weeks_to_process if w >= start_week]
        if end_week:
            weeks_to_process = [w for w in weeks_to_process if w <= end_week]

        self.stdout.write(
            f'\n{"=" * 70}\n'
            f'Creating Game Weeks: {len(weeks_to_process)} weeks\n'
            f'{"=" * 70}\n'
        )

        # Create game weeks and games
        total_gameweeks_created = 0
        total_games_created = 0
        total_games_skipped = 0

        for week_num in weeks_to_process:
            fixtures_data = all_fixtures_by_week[week_num]

            created_gw, created_games, skipped_games = self.create_gameweek_with_fixtures(
                week_number=week_num,
                season=season_str,
                fixtures_data=fixtures_data,
                dry_run=dry_run
            )

            if created_gw:
                total_gameweeks_created += 1
            total_games_created += created_games
            total_games_skipped += skipped_games

        # Summary
        self.stdout.write(
            self.style.SUCCESS(
                f'\n{"=" * 70}\n'
                f'Summary\n'
                f'{"=" * 70}\n'
                f'Game weeks created: {total_gameweeks_created}\n'
                f'Games created: {total_games_created}\n'
                f'Games skipped: {total_games_skipped}\n'
            )
        )

        if dry_run:
            self.stdout.write(
                self.style.WARNING(
                    '\n⚠️  DRY RUN MODE - Nothing was actually created\n'
                )
            )
        else:
            self.stdout.write(
                self.style.SUCCESS(
                    f'\n✓ Successfully synced season {season_str}!\n'
                )
            )

    def fetch_league_fixtures(self, api_config, league, season_year):
        """Fetch all fixtures for a league and season from API-SPORTS"""

        # Map league codes to API IDs
        league_id_map = {
            'EPL': 39,   # Premier League
            'LAL': 140,  # La Liga
            'SA': 135,   # Serie A
            'BL': 78,    # Bundesliga
            'L1': 61,    # Ligue 1
        }

        league_id = league_id_map.get(league.code)
        if not league_id:
            return []

        base_url = api_config.base_url.rstrip('/')

        # Determine authentication
        if 'api-sports.io' in base_url:
            headers = {'x-apisports-key': api_config.api_key}
        else:
            headers = {
                'x-rapidapi-key': api_config.api_key,
                'x-rapidapi-host': 'api-football-v1.p.rapidapi.com'
            }

        url = f"{base_url}/fixtures"
        params = {
            'league': league_id,
            'season': season_year
        }

        try:
            self.stdout.write(f'  Fetching from API...')
            response = requests.get(
                url, headers=headers, params=params, timeout=30)
            import pdb; pdb.set_trace()
            response.raise_for_status()

            data = response.json()
            api_fixtures = data.get('response', [])

            fixtures = []
            for fixture in api_fixtures:
                try:
                    # Extract round number from round string (e.g., "Regular Season - 1" -> 1)
                    round_str = fixture['league'].get('round', '')
                    round_number = self.extract_round_number(round_str)

                    fixtures.append({
                        'home_team': fixture['teams']['home']['name'],
                        'away_team': fixture['teams']['away']['name'],
                        'kickoff_time': datetime.fromisoformat(
                            fixture['fixture']['date'].replace('Z', '+00:00')
                        ),
                        'venue': fixture['fixture']['venue'].get('name') or 'TBD',
                        'external_api_id': str(fixture['fixture']['id']),
                        'round_number': round_number,
                        'home_score': fixture['goals'].get('home'),
                        'away_score': fixture['goals'].get('away'),
                        'status': fixture['fixture']['status']['short'],
                    })
                except (KeyError, ValueError) as e:
                    logger.warning(f'Error parsing fixture: {e}')
                    continue

            return fixtures

        except requests.exceptions.RequestException as e:
            self.stdout.write(
                self.style.ERROR(
                    f'  ✗ API request failed: {str(e)}'
                )
            )
            logger.error(f'API request failed: {e}', exc_info=True)
            return []

    def extract_round_number(self, round_str):
        """Extract numeric round number from round string"""
        import re

        # Try to find a number in the string
        match = re.search(r'\d+', round_str)
        if match:
            return int(match.group())
        return 0

    def create_gameweek_with_fixtures(self, week_number, season, fixtures_data, dry_run=False):
        """Create a game week and its fixtures"""

        if not fixtures_data:
            return False, 0, 0

        # Calculate date range from fixtures
        kickoff_times = [f['fixture']['kickoff_time'] for f in fixtures_data]
        start_date = min(kickoff_times).date()
        end_date = max(kickoff_times).date()

        # Set deadline to 1 hour before first match
        first_kickoff = min(kickoff_times)
        deadline = first_kickoff - timedelta(hours=1)

        self.stdout.write(f'\n{"-" * 70}')
        self.stdout.write(f'Week {week_number}: {start_date} to {end_date}')
        self.stdout.write(f'Fixtures: {len(fixtures_data)}')

        if dry_run:
            self.stdout.write(
                self.style.WARNING(
                    f'  [DRY RUN] Would create game week {week_number} with {len(fixtures_data)} games'
                )
            )
            return True, len(fixtures_data), 0

        try:
            with transaction.atomic():
                # Create or update game week
                gameweek, gw_created = GameWeek.objects.update_or_create(
                    week_number=week_number,
                    season=season,
                    defaults={
                        'start_date': start_date,
                        'end_date': end_date,
                        'prediction_deadline': deadline,
                        'is_published': False,
                    }
                )

                if gw_created:
                    self.stdout.write(
                        self.style.SUCCESS(
                            f'  ✓ Created game week {week_number}'
                        )
                    )
                else:
                    self.stdout.write(
                        self.style.WARNING(
                            f'  ⟳ Updated game week {week_number}'
                        )
                    )

                # Create games
                games_created = 0
                games_skipped = 0

                for item in fixtures_data:
                    league = item['league']
                    fixture = item['fixture']

                    # Check if game exists
                    existing = Game.objects.filter(
                        game_week=gameweek,
                        league=league,
                        home_team=fixture['home_team'],
                        away_team=fixture['away_team']
                    ).first()

                    if existing:
                        # Update if needed
                        if fixture.get('home_score') is not None and not existing.is_completed:
                            existing.home_score = fixture['home_score']
                            existing.away_score = fixture['away_score']
                            existing.calculate_result()
                            existing.save()
                        games_skipped += 1
                        continue

                    # Create new game
                    game = Game.objects.create(
                        game_week=gameweek,
                        league=league,
                        home_team=fixture['home_team'],
                        away_team=fixture['away_team'],
                        kickoff_time=fixture['kickoff_time'],
                        venue=fixture['venue'],
                        external_api_id=fixture['external_api_id'],
                        is_selected_for_prediction=False,
                    )

                    # Set scores if available
                    if fixture.get('home_score') is not None and fixture['status'] in ['FT', 'AET', 'PEN']:
                        game.home_score = fixture['home_score']
                        game.away_score = fixture['away_score']
                        game.calculate_result()
                        game.save()

                    games_created += 1

                self.stdout.write(
                    f'  Games: {games_created} created, {games_skipped} skipped'
                )

                return gw_created, games_created, games_skipped

        except Exception as e:
            self.stdout.write(
                self.style.ERROR(
                    f'  ✗ Error creating game week: {str(e)}'
                )
            )
            logger.error(f'Error creating game week: {e}', exc_info=True)
            return False, 0, 0
