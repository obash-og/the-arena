from django.core.management.base import BaseCommand
from django.db import transaction
from gamification.models import Game, Team, Venue


class Command(BaseCommand):
    help = 'Populate Game ForeignKey fields (home_team_fk, away_team_fk, venue_fk) from CharField data'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Run without making any database changes',
        )

    def handle(self, *args, **options):
        """
        For each Game, lookup Team by name and league, and Venue by name and league.
        Populate home_team_fk, away_team_fk, venue_fk fields.
        """
        dry_run = options['dry_run']
        
        if dry_run:
            self.stdout.write(
                self.style.WARNING('Running in DRY RUN mode - no changes will be saved')
            )
        
        self.stdout.write('Starting Game FK field population...\n')
        
        # Use raw SQL to fetch games since model expects different schema
        from django.db import connection
        
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT id, home_team, away_team, venue, league_id,
                       home_team_fk_id, away_team_fk_id, venue_fk_id
                FROM gamification_game
            """)
            games_data = cursor.fetchall()
        
        total_games = len(games_data)
        self.stdout.write(f'Processing {total_games} game records...\n')
        
        updated_count = 0
        skipped_count = 0
        error_count = 0
        errors = []
        
        # Get league code mapping
        from communities.models import League
        leagues = {league.id: league for league in League.objects.all()}
        
        with transaction.atomic():
            for game_data in games_data:
                game_id, home_team_name, away_team_name, venue_name, league_id, \
                    home_team_fk_id, away_team_fk_id, venue_fk_id = game_data
                
                try:
                    # Check if FKs are already populated
                    if home_team_fk_id and away_team_fk_id and venue_fk_id:
                        skipped_count += 1
                        continue
                    
                    league = leagues.get(league_id)
                    if not league:
                        error_msg = f'League not found for game {game_id}'
                        errors.append(error_msg)
                        self.stdout.write(self.style.ERROR(f'  ERROR: {error_msg}'))
                        error_count += 1
                        continue
                    
                    # Lookup home team
                    home_team = None
                    if home_team_name:
                        try:
                            home_team = Team.objects.get(
                                name=home_team_name,
                                league=league
                            )
                        except Team.DoesNotExist:
                            error_msg = f'Home team not found: {home_team_name} ({league.code})'
                            errors.append(error_msg)
                            self.stdout.write(self.style.ERROR(f'  ERROR: {error_msg}'))
                            error_count += 1
                            continue
                        except Team.MultipleObjectsReturned:
                            error_msg = f'Multiple home teams found: {home_team_name} ({league.code})'
                            errors.append(error_msg)
                            self.stdout.write(self.style.ERROR(f'  ERROR: {error_msg}'))
                            error_count += 1
                            continue
                    
                    # Lookup away team
                    away_team = None
                    if away_team_name:
                        try:
                            away_team = Team.objects.get(
                                name=away_team_name,
                                league=league
                            )
                        except Team.DoesNotExist:
                            error_msg = f'Away team not found: {away_team_name} ({league.code})'
                            errors.append(error_msg)
                            self.stdout.write(self.style.ERROR(f'  ERROR: {error_msg}'))
                            error_count += 1
                            continue
                        except Team.MultipleObjectsReturned:
                            error_msg = f'Multiple away teams found: {away_team_name} ({league.code})'
                            errors.append(error_msg)
                            self.stdout.write(self.style.ERROR(f'  ERROR: {error_msg}'))
                            error_count += 1
                            continue
                    
                    # Lookup venue
                    venue = None
                    if venue_name:
                        try:
                            venue = Venue.objects.get(
                                name=venue_name,
                                league=league
                            )
                        except Venue.DoesNotExist:
                            error_msg = f'Venue not found: {venue_name} ({league.code})'
                            errors.append(error_msg)
                            self.stdout.write(self.style.ERROR(f'  ERROR: {error_msg}'))
                            error_count += 1
                            continue
                        except Venue.MultipleObjectsReturned:
                            error_msg = f'Multiple venues found: {venue_name} ({league.code})'
                            errors.append(error_msg)
                            self.stdout.write(self.style.ERROR(f'  ERROR: {error_msg}'))
                            error_count += 1
                            continue
                    
                    # Update FK fields using raw SQL
                    if not dry_run:
                        with connection.cursor() as cursor:
                            cursor.execute(
                                """
                                UPDATE gamification_game 
                                SET home_team_fk_id = %s, away_team_fk_id = %s, venue_fk_id = %s
                                WHERE id = %s
                                """,
                                [home_team.id if home_team else None,
                                 away_team.id if away_team else None,
                                 venue.id if venue else None,
                                 game_id]
                            )
                    
                    updated_count += 1
                    
                    if dry_run:
                        self.stdout.write(
                            f'  [WOULD UPDATE] Game {game_id}: {home_team_name} vs {away_team_name} at {venue_name}'
                        )
                    else:
                        self.stdout.write(
                            self.style.SUCCESS(
                                f'  Updated Game {game_id}: {home_team_name} vs {away_team_name} at {venue_name}'
                            )
                        )
                
                except Exception as e:
                    error_msg = f'Unexpected error for Game {game_id}: {str(e)}'
                    errors.append(error_msg)
                    self.stdout.write(self.style.ERROR(f'  ERROR: {error_msg}'))
                    error_count += 1
            
            if dry_run:
                transaction.set_rollback(True)
        
        # Summary
        self.stdout.write('\n' + '='*60)
        self.stdout.write(
            self.style.SUCCESS(
                f'{"[DRY RUN] " if dry_run else ""}FK population completed!'
            )
        )
        self.stdout.write(f'Total games: {total_games}')
        self.stdout.write(
            self.style.SUCCESS(
                f'Updated: {updated_count} {"would be " if dry_run else ""}game(s)'
            )
        )
        self.stdout.write(f'Skipped (already populated): {skipped_count} game(s)')
        
        if error_count > 0:
            self.stdout.write(
                self.style.ERROR(f'Errors: {error_count} game(s) could not be updated')
            )
            self.stdout.write('\nError summary:')
            for error in errors[:10]:  # Show first 10 errors
                self.stdout.write(self.style.ERROR(f'  - {error}'))
            if len(errors) > 10:
                self.stdout.write(
                    self.style.WARNING(f'  ... and {len(errors) - 10} more errors')
                )
        
        self.stdout.write('='*60)
