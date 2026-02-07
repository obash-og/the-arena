"""
Management command to verify mini-league migration integrity.

Usage:
    python manage.py verify_mini_league_migration
    python manage.py verify_mini_league_migration --fix-locks
    python manage.py verify_mini_league_migration --verbose
"""

from django.core.management.base import BaseCommand
from django.utils import timezone
from django.db.models import Count
from gamification.models import (
    MiniLeague, MiniLeagueGame, MiniLeagueGameWeek,
    MiniLeagueGameWeekGame, GameWeek
)


class Command(BaseCommand):
    help = 'Verify mini-league migration integrity and optionally fix issues'

    def add_arguments(self, parser):
        parser.add_argument(
            '--fix-locks',
            action='store_true',
            help='Fix incorrect lock status on game weeks',
        )
        parser.add_argument(
            '--verbose',
            action='store_true',
            help='Show detailed output',
        )

    def handle(self, *args, **options):
        self.verbose = options['verbose']
        fix_locks = options['fix_locks']
        
        self.stdout.write(self.style.SUCCESS('\n' + '='*60))
        self.stdout.write(self.style.SUCCESS('MINI-LEAGUE MIGRATION VERIFICATION'))
        self.stdout.write(self.style.SUCCESS('='*60 + '\n'))
        
        # Run verification checks
        self.check_record_counts()
        self.check_mapping_integrity()
        self.check_lock_status(fix_locks)
        self.check_uniqueness_constraints()
        self.check_orphaned_records()
        
        # Print summary
        self.print_summary()
        
        self.stdout.write(self.style.SUCCESS('\n' + '='*60))
        self.stdout.write(self.style.SUCCESS('VERIFICATION COMPLETE'))
        self.stdout.write(self.style.SUCCESS('='*60 + '\n'))

    def check_record_counts(self):
        """Check and report record counts."""
        self.stdout.write(self.style.WARNING('\n1. Checking Record Counts...'))
        
        old_count = MiniLeagueGame.objects.count()
        new_gw_count = MiniLeagueGameWeek.objects.count()
        new_game_count = MiniLeagueGameWeekGame.objects.count()
        
        self.stdout.write(f'   Old MiniLeagueGame records: {old_count}')
        self.stdout.write(f'   New MiniLeagueGameWeek records: {new_gw_count}')
        self.stdout.write(f'   New MiniLeagueGameWeekGame records: {new_game_count}')
        
        if old_count == new_game_count:
            self.stdout.write(self.style.SUCCESS('   ✓ Record counts match'))
        else:
            self.stdout.write(self.style.WARNING(
                f'   ⚠ Record counts differ (old: {old_count}, new: {new_game_count})'
            ))

    def check_mapping_integrity(self):
        """Check that all old records have corresponding new records."""
        self.stdout.write(self.style.WARNING('\n2. Checking Mapping Integrity...'))
        
        old_records = MiniLeagueGame.objects.select_related(
            'league', 'game__game_week'
        ).all()
        
        missing_count = 0
        for mlg in old_records:
            try:
                mlgw = MiniLeagueGameWeek.objects.get(
                    mini_league=mlg.league,
                    game_week=mlg.game.game_week
                )
                
                mlgwg_exists = MiniLeagueGameWeekGame.objects.filter(
                    mini_league_game_week=mlgw,
                    game=mlg.game
                ).exists()
                
                if not mlgwg_exists:
                    missing_count += 1
                    if self.verbose:
                        self.stdout.write(self.style.ERROR(
                            f'   ✗ Missing: {mlg.league.name} - '
                            f'Week {mlg.game.game_week.week_number} - '
                            f'{mlg.game.home_team} vs {mlg.game.away_team}'
                        ))
                        
            except MiniLeagueGameWeek.DoesNotExist:
                missing_count += 1
                if self.verbose:
                    self.stdout.write(self.style.ERROR(
                        f'   ✗ No GameWeek: {mlg.league.name} - '
                        f'Week {mlg.game.game_week.week_number}'
                    ))
        
        if missing_count == 0:
            self.stdout.write(self.style.SUCCESS(
                '   ✓ All old records have corresponding new records'
            ))
        else:
            self.stdout.write(self.style.ERROR(
                f'   ✗ Found {missing_count} missing mappings'
            ))

    def check_lock_status(self, fix_locks=False):
        """Check and optionally fix lock status."""
        self.stdout.write(self.style.WARNING('\n3. Checking Lock Status...'))
        
        now = timezone.now()
        incorrect_count = 0
        fixed_count = 0
        
        for mlgw in MiniLeagueGameWeek.objects.select_related('game_week').all():
            should_be_locked = (
                mlgw.game_week.is_completed or
                mlgw.game_week.prediction_deadline < now
            )
            
            if mlgw.is_locked != should_be_locked:
                incorrect_count += 1
                
                if self.verbose:
                    expected = "locked" if should_be_locked else "unlocked"
                    actual = "locked" if mlgw.is_locked else "unlocked"
                    self.stdout.write(
                        f'   ⚠ {mlgw.mini_league.name} - '
                        f'Week {mlgw.game_week.week_number}: '
                        f'{actual} (should be {expected})'
                    )
                
                if fix_locks:
                    mlgw.is_locked = should_be_locked
                    mlgw.save()
                    fixed_count += 1
        
        if incorrect_count == 0:
            self.stdout.write(self.style.SUCCESS(
                '   ✓ All lock statuses are correct'
            ))
        else:
            if fix_locks:
                self.stdout.write(self.style.SUCCESS(
                    f'   ✓ Fixed {fixed_count} incorrect lock statuses'
                ))
            else:
                self.stdout.write(self.style.WARNING(
                    f'   ⚠ Found {incorrect_count} incorrect lock statuses '
                    f'(use --fix-locks to correct)'
                ))

    def check_uniqueness_constraints(self):
        """Check for duplicate records."""
        self.stdout.write(self.style.WARNING('\n4. Checking Uniqueness Constraints...'))
        
        # Check for duplicate MiniLeagueGameWeek records
        duplicates = MiniLeagueGameWeek.objects.values(
            'mini_league', 'game_week'
        ).annotate(
            count=Count('id')
        ).filter(count__gt=1)
        
        if duplicates.exists():
            self.stdout.write(self.style.ERROR(
                f'   ✗ Found {duplicates.count()} duplicate MiniLeagueGameWeek records'
            ))
            
            if self.verbose:
                for dup in duplicates:
                    league = MiniLeague.objects.get(id=dup['mini_league'])
                    game_week = GameWeek.objects.get(id=dup['game_week'])
                    self.stdout.write(
                        f'     - {league.name} - Week {game_week.week_number} '
                        f'({dup["count"]} records)'
                    )
        else:
            self.stdout.write(self.style.SUCCESS(
                '   ✓ No duplicate MiniLeagueGameWeek records'
            ))
        
        # Check for duplicate MiniLeagueGameWeekGame records
        duplicates = MiniLeagueGameWeekGame.objects.values(
            'mini_league_game_week', 'game'
        ).annotate(
            count=Count('id')
        ).filter(count__gt=1)
        
        if duplicates.exists():
            self.stdout.write(self.style.ERROR(
                f'   ✗ Found {duplicates.count()} duplicate MiniLeagueGameWeekGame records'
            ))
        else:
            self.stdout.write(self.style.SUCCESS(
                '   ✓ No duplicate MiniLeagueGameWeekGame records'
            ))

    def check_orphaned_records(self):
        """Check for orphaned records."""
        self.stdout.write(self.style.WARNING('\n5. Checking for Orphaned Records...'))
        
        # This check is mostly theoretical since CASCADE deletes should prevent orphans
        orphaned_count = MiniLeagueGameWeekGame.objects.filter(
            mini_league_game_week__isnull=True
        ).count()
        
        if orphaned_count > 0:
            self.stdout.write(self.style.ERROR(
                f'   ✗ Found {orphaned_count} orphaned MiniLeagueGameWeekGame records'
            ))
        else:
            self.stdout.write(self.style.SUCCESS(
                '   ✓ No orphaned records found'
            ))

    def print_summary(self):
        """Print summary statistics."""
        self.stdout.write(self.style.WARNING('\n6. Summary Statistics...'))
        
        total_leagues = MiniLeague.objects.count()
        leagues_with_selections = MiniLeagueGameWeek.objects.values(
            'mini_league'
        ).distinct().count()
        
        locked_gw = MiniLeagueGameWeek.objects.filter(is_locked=True).count()
        unlocked_gw = MiniLeagueGameWeek.objects.filter(is_locked=False).count()
        
        self.stdout.write(f'   Total mini-leagues: {total_leagues}')
        self.stdout.write(f'   Leagues with game week selections: {leagues_with_selections}')
        self.stdout.write(f'   Locked game weeks: {locked_gw}')
        self.stdout.write(f'   Unlocked game weeks: {unlocked_gw}')
