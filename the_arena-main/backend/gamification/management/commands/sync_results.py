"""
Management command to automatically fetch and populate results for games.
Fetches results from API-SPORTS for all games without scores up to a given date.

Usage:
  python manage.py sync_results --date 2024-08-20
  python manage.py sync_results --date 2024-08-20 --league EPL
  python manage.py sync_results --all-pending
  python manage.py sync_results --gameweek 1 --season 2024-2025
"""
import logging
import requests
from datetime import datetime, timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from django.db import transaction

from gamification.models import GameWeek, Game, APIConfiguration, MatchResultFetch
from communities.models import League

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = 'Automatically fetch and populate results for games from API-SPORTS'

    def add_arguments(self, parser):
        parser.add_argument(
            '--date',
            type=str,
            help='Fetch results for games up to this date (YYYY-MM-DD)'
        )
        parser.add_argument(
            '--gameweek',
            type=int,
            help='Fetch results for specific game week'
        )
        parser.add_argument(
            '--season',
            type=str,
            help='Season (e.g., "2024-2025")'
        )
        parser.add_argument(
            '--league',
            type=str,
            choices=['EPL', 'LAL', 'SA', 'BL', 'L1'],
            help='Specific league code'
        )
        parser.add_argument(
            '--all-pending',
            action='store_true',
            help='Fetch results for all games that finished but have no scores'
        )
        parser.add_argument(
            '--force',
            action='store_true',
            help='Force update even if results already exist'
        )

    def handle(self, *args, **options):
        date_str = options.get('date')
        gameweek_number = options.get('gameweek')
        season = options.get('season')
        league_code = options.get('league')
        all_pending = options.get('all_pending')
        force = options.get('force')

        self.stdout.write(
            self.style.SUCCESS(
                f'\n{"=" * 70}\n'
                f'Syncing Match Results\n'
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

        self.stdout.write(f'API Provider: {api_config.get_provider_display()}\n')

        # Get games to update
        games = self.get_games_to_update(
            date_str=date_str,
            gameweek_number=gameweek_number,
            season=season,
            league_code=league_code,
            all_pending=all_pending,
            force=force
        )

        if not games:
            self.stdout.write(
                self.style.WARNING(
                    '\nNo games found to update.'
                )
            )
            return

        self.stdout.write(f'Found {games.count()} game(s) to update\n')

        # Group games by league for efficient API calls
        games_by_league = {}
        for game in games:
            league_code = game.league.code
            if league_code not in games_by_league:
                games_by_league[league_code] = []
            games_by_league[league_code].append(game)

        # Update results
        total_updated = 0
        total_failed = 0
        total_skipped = 0

        for league_code, league_games in games_by_league.items():
            self.stdout.write(f'\n{"-" * 70}')
            self.stdout.write(f'Processing {league_code}: {len(league_games)} games')
            self.stdout.write(f'{"-" * 70}')

            # Fetch results for this league
            results = self.fetch_results_for_games(
                api_config=api_config,
                games=league_games
            )

            # Update each game
            for game in league_games:
                result = results.get(game.external_api_id)
                
                if not result:
                    self.stdout.write(
                        f'  ⚠️  {game.home_team} vs {game.away_team}: No result data'
                    )
                    total_skipped += 1
                    continue

                # Update game
                success = self.update_game_result(game, result)
                
                if success:
                    self.stdout.write(
                        self.style.SUCCESS(
                            f'  ✓ {game.home_team} {game.home_score}-{game.away_score} {game.away_team} ({game.result})'
                        )
                    )
                    total_updated += 1
                else:
                    self.stdout.write(
                        self.style.ERROR(
                            f'  ✗ {game.home_team} vs {game.away_team}: Update failed'
                        )
                    )
                    total_failed += 1

        # Summary
        self.stdout.write(
            self.style.SUCCESS(
                f'\n{"=" * 70}\n'
                f'Summary\n'
                f'{"=" * 70}\n'
                f'Results updated: {total_updated}\n'
                f'Failed: {total_failed}\n'
                f'Skipped: {total_skipped}\n'
            )
        )

        if total_updated > 0:
            self.stdout.write(
                self.style.SUCCESS(
                    f'\n✓ Successfully updated {total_updated} game result(s)\n'
                )
            )

    def get_games_to_update(self, date_str=None, gameweek_number=None, season=None, 
                           league_code=None, all_pending=False, force=False):
        """Get games that need result updates"""
        
        if all_pending:
            # Get all games that have finished but no scores
            two_hours_ago = timezone.now() - timedelta(hours=2)
            games = Game.objects.filter(
                kickoff_time__lt=two_hours_ago,
                is_completed=False
            )
        elif date_str:
            # Get games up to specified date
            try:
                target_date = datetime.strptime(date_str, '%Y-%m-%d').date()
                target_datetime = timezone.make_aware(
                    datetime.combine(target_date, datetime.max.time())
                )
                
                if force:
                    games = Game.objects.filter(
                        kickoff_time__lte=target_datetime
                    )
                else:
                    games = Game.objects.filter(
                        kickoff_time__lte=target_datetime,
                        is_completed=False
                    )
            except ValueError:
                self.stdout.write(
                    self.style.ERROR(
                        f'Invalid date format: {date_str}. Use YYYY-MM-DD'
                    )
                )
                return Game.objects.none()
        elif gameweek_number:
            # Get games for specific game week
            try:
                if season:
                    gameweek = GameWeek.objects.get(week_number=gameweek_number, season=season)
                else:
                    gameweek = GameWeek.objects.filter(week_number=gameweek_number).order_by('-season').first()
                    if not gameweek:
                        raise GameWeek.DoesNotExist

                if force:
                    games = Game.objects.filter(game_week=gameweek)
                else:
                    games = Game.objects.filter(
                        game_week=gameweek,
                        is_completed=False
                    )
            except GameWeek.DoesNotExist:
                self.stdout.write(
                    self.style.ERROR(
                        f'Game week {gameweek_number} not found'
                    )
                )
                return Game.objects.none()
        else:
            self.stdout.write(
                self.style.ERROR(
                    'Please specify --date, --gameweek, or --all-pending'
                )
            )
            return Game.objects.none()

        # Filter by league if specified
        if league_code:
            games = games.filter(league__code=league_code)

        # Only get games with external API IDs
        games = games.exclude(external_api_id__isnull=True).exclude(external_api_id='')

        return games.select_related('game_week', 'league').order_by('kickoff_time')

    def fetch_results_for_games(self, api_config, games):
        """Fetch results for multiple games from API-SPORTS"""
        
        if not games:
            return {}

        # Get unique fixture IDs
        fixture_ids = [game.external_api_id for game in games if game.external_api_id]
        
        if not fixture_ids:
            return {}

        base_url = api_config.base_url.rstrip('/')
        
        # Determine authentication
        if 'api-sports.io' in base_url:
            headers = {'x-apisports-key': api_config.api_key}
        else:
            headers = {
                'x-rapidapi-key': api_config.api_key,
                'x-rapidapi-host': 'api-football-v1.p.rapidapi.com'
            }

        results = {}

        # Fetch in batches (API allows multiple IDs)
        batch_size = 20
        for i in range(0, len(fixture_ids), batch_size):
            batch_ids = fixture_ids[i:i + batch_size]
            ids_param = '-'.join(batch_ids)

            url = f"{base_url}/fixtures"
            params = {'ids': ids_param}

            try:
                self.stdout.write(f'  Fetching batch {i//batch_size + 1}...')
                response = requests.get(url, headers=headers, params=params, timeout=30)
                response.raise_for_status()

                data = response.json()
                fixtures = data.get('response', [])

                for fixture in fixtures:
                    try:
                        fixture_id = str(fixture['fixture']['id'])
                        status = fixture['fixture']['status']['short']
                        
                        # Only process finished matches
                        if status in ['FT', 'AET', 'PEN']:
                            results[fixture_id] = {
                                'home_score': fixture['goals']['home'],
                                'away_score': fixture['goals']['away'],
                                'status': status,
                            }
                    except (KeyError, ValueError) as e:
                        logger.warning(f'Error parsing fixture result: {e}')
                        continue

            except requests.exceptions.RequestException as e:
                self.stdout.write(
                    self.style.ERROR(
                        f'  ✗ API request failed: {str(e)}'
                    )
                )
                logger.error(f'API request failed: {e}', exc_info=True)
                continue

        return results

    def update_game_result(self, game, result_data):
        """Update a game with result data"""
        
        try:
            with transaction.atomic():
                # Update scores
                game.home_score = result_data['home_score']
                game.away_score = result_data['away_score']
                
                # Calculate result
                game.calculate_result()
                
                game.save()

                # Update or create MatchResultFetch
                result_fetch, created = MatchResultFetch.objects.get_or_create(
                    game=game,
                    defaults={'status': 'pending'}
                )
                result_fetch.mark_success()

                return True

        except Exception as e:
            logger.error(f'Error updating game {game.id}: {e}', exc_info=True)
            
            # Mark as failed
            try:
                result_fetch, created = MatchResultFetch.objects.get_or_create(
                    game=game,
                    defaults={'status': 'pending'}
                )
                result_fetch.mark_failed(str(e))
            except:
                pass
            
            return False
