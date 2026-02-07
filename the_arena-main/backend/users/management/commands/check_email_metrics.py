"""
Django management command to check email sending metrics and quota status.

This command displays current email sending statistics and Brevo API quota usage.
Useful for monitoring email service health and avoiding quota limits.

Usage:
    python manage.py check_email_metrics

    # Or via docker-compose:
    docker-compose run backend python manage.py check_email_metrics
"""

from django.core.management.base import BaseCommand
from django.utils import timezone
from users.utils import get_email_metrics, get_brevo_dashboard_url, get_brevo_api_docs_url


class Command(BaseCommand):
    help = 'Check email sending metrics and Brevo API quota status'

    def handle(self, *args, **options):
        """
        Display email metrics and quota status.
        """
        self.stdout.write(self.style.SUCCESS(
            '\n=== Email Sending Metrics ===\n'))

        # Get metrics
        metrics = get_email_metrics()

        # Display hourly metrics
        hourly = metrics['hourly']
        self.stdout.write(
            f"Hourly Emails Sent: {hourly['count']}/{hourly['limit']}")
        self.stdout.write(f"  Percentage: {hourly['percentage']:.1%}")
        self.stdout.write(
            f"  Status: {self._format_status(hourly['status'])}\n")

        # Display daily metrics
        daily = metrics['daily']
        self.stdout.write(
            f"Daily Emails Sent: {daily['count']}/{daily['limit']}")
        self.stdout.write(f"  Percentage: {daily['percentage']:.1%}")
        self.stdout.write(
            f"  Status: {self._format_status(daily['status'])}\n")

        # Display monthly metrics
        monthly = metrics['monthly']
        self.stdout.write(f"Monthly Emails Sent: {monthly['count']}")
        self.stdout.write(f"  Note: {monthly['note']}\n")

        # Display failures
        failures = metrics['failures']
        if failures > 0:
            self.stdout.write(self.style.WARNING(
                f"Failed Sends Today: {failures}"
            ))
        else:
            self.stdout.write(self.style.SUCCESS(
                f"Failed Sends Today: {failures}"
            ))

        # Display rate limit hits
        rate_limit_hits = metrics['rate_limit_hits']
        if rate_limit_hits > 0:
            self.stdout.write(self.style.ERROR(
                f"Rate Limit Hits Today: {rate_limit_hits}\n"
            ))
        else:
            self.stdout.write(f"Rate Limit Hits Today: {rate_limit_hits}\n")

        # Display warnings if approaching limits
        if daily['status'] == 'critical':
            self.stdout.write(self.style.ERROR(
                '⚠️  CRITICAL: Daily quota is at 90% or higher!'
            ))
            self.stdout.write(self.style.ERROR(
                '   Consider upgrading your Brevo plan or reducing email volume.\n'
            ))
        elif daily['status'] == 'warning':
            self.stdout.write(self.style.WARNING(
                '⚠️  WARNING: Daily quota is at 80% or higher!'
            ))
            self.stdout.write(self.style.WARNING(
                '   Monitor email sending closely.\n'
            ))

        if hourly['status'] == 'critical':
            self.stdout.write(self.style.ERROR(
                '⚠️  CRITICAL: Hourly rate is at 90% or higher!'
            ))
            self.stdout.write(self.style.ERROR(
                '   Slow down email sending to avoid rate limits.\n'
            ))
        elif hourly['status'] == 'warning':
            self.stdout.write(self.style.WARNING(
                '⚠️  WARNING: Hourly rate is at 80% or higher!'
            ))
            self.stdout.write(self.style.WARNING(
                '   Monitor email sending rate closely.\n'
            ))

        # Display helpful links
        self.stdout.write(self.style.SUCCESS('\n=== Brevo Resources ===\n'))
        self.stdout.write(f"Dashboard: {get_brevo_dashboard_url()}")
        self.stdout.write(f"API Docs: {get_brevo_api_docs_url()}\n")

        # Display timestamp
        self.stdout.write(
            f"Checked at: {timezone.now().strftime('%Y-%m-%d %H:%M:%S %Z')}\n")

    def _format_status(self, status: str) -> str:
        """
        Format status with appropriate styling.

        Args:
            status: Status string ('ok', 'warning', 'critical')

        Returns:
            Styled status string
        """
        if status == 'ok':
            return self.style.SUCCESS('✓ OK')
        elif status == 'warning':
            return self.style.WARNING('⚠ WARNING')
        elif status == 'critical':
            return self.style.ERROR('✗ CRITICAL')
        else:
            return status
