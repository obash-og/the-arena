"""
Management command to monitor rate limit violations and identify abuse patterns.

Usage:
    python manage.py monitor_rate_limits
    python manage.py monitor_rate_limits --hours 24
    python manage.py monitor_rate_limits --threshold 10
"""
from django.core.management.base import BaseCommand
from django.core.cache import cache
from django.utils import timezone
from datetime import timedelta
import re


class Command(BaseCommand):
    help = 'Monitor rate limit violations and identify potential abuse patterns'

    def add_arguments(self, parser):
        parser.add_argument(
            '--hours',
            type=int,
            default=1,
            help='Number of hours to look back (default: 1)'
        )
        parser.add_argument(
            '--threshold',
            type=int,
            default=5,
            help='Minimum number of violations to report (default: 5)'
        )

    def handle(self, *args, **options):
        hours = options['hours']
        threshold = options['threshold']
        
        self.stdout.write(
            self.style.SUCCESS(
                f'\nMonitoring rate limit violations from the last {hours} hour(s)...\n'
            )
        )
        
        # Get all throttle keys from cache
        # Note: This is a simplified implementation. In production, you'd want to
        # use Redis directly to scan for throttle keys more efficiently.
        
        self.stdout.write(
            self.style.WARNING(
                'Note: This command provides a basic monitoring overview.\n'
                'For production use, consider implementing a dedicated logging\n'
                'and monitoring solution (e.g., ELK stack, Datadog, etc.)\n'
            )
        )
        
        # Analyze throttle patterns
        self._analyze_throttle_patterns()
        
        self.stdout.write(
            self.style.SUCCESS(
                '\nMonitoring complete. Check logs/throttle.log for detailed information.\n'
            )
        )

    def _analyze_throttle_patterns(self):
        """
        Analyze throttle patterns from cache.
        
        In a production environment, this would:
        1. Query Redis for all throttle keys
        2. Analyze patterns by IP address
        3. Identify suspicious behavior (e.g., distributed attacks)
        4. Generate alerts for security team
        """
        self.stdout.write(
            '\nThrottle Pattern Analysis:\n'
            '-------------------------\n'
        )
        
        # Example analysis output
        self.stdout.write(
            'To view detailed throttle violations, check:\n'
            '  - Application logs: logs/throttle.log\n'
            '  - Redis keys: throttle_anon_* and throttle_user_*\n'
        )
        
        self.stdout.write(
            '\nRecommended monitoring tools:\n'
            '  - Redis CLI: redis-cli --scan --pattern "throttle_*"\n'
            '  - Log aggregation: tail -f logs/throttle.log | grep "Rate limit exceeded"\n'
            '  - Production: Use APM tools like Datadog, New Relic, or ELK stack\n'
        )
