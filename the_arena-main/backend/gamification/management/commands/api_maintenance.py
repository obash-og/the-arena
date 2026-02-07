"""
Management command for controlling API maintenance mode and health status.

Usage:
    # Enable maintenance mode
    python manage.py api_maintenance enable --reason "Database upgrade" --end-time "2024-01-15T18:00:00"
    
    # Disable maintenance mode
    python manage.py api_maintenance disable
    
    # Check status
    python manage.py api_maintenance status
    
    # Set API health
    python manage.py api_maintenance health --status healthy
    python manage.py api_maintenance health --status unhealthy --reason "Database connection issues"
"""

from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import datetime
from gamification.availability_middleware import MaintenanceMode, APIHealthChecker


class Command(BaseCommand):
    help = 'Manage API maintenance mode and health status'
    
    def add_arguments(self, parser):
        subparsers = parser.add_subparsers(dest='action', help='Action to perform')
        
        # Enable maintenance mode
        enable_parser = subparsers.add_parser('enable', help='Enable maintenance mode')
        enable_parser.add_argument(
            '--reason',
            type=str,
            help='Reason for maintenance'
        )
        enable_parser.add_argument(
            '--end-time',
            type=str,
            help='Estimated end time (ISO format: YYYY-MM-DDTHH:MM:SS)'
        )
        
        # Disable maintenance mode
        subparsers.add_parser('disable', help='Disable maintenance mode')
        
        # Check status
        subparsers.add_parser('status', help='Check current status')
        
        # Set health status
        health_parser = subparsers.add_parser('health', help='Set API health status')
        health_parser.add_argument(
            '--status',
            type=str,
            choices=['healthy', 'unhealthy'],
            required=True,
            help='Health status'
        )
        health_parser.add_argument(
            '--reason',
            type=str,
            help='Reason for unhealthy status'
        )
    
    def handle(self, *args, **options):
        action = options.get('action')
        
        if action == 'enable':
            self.enable_maintenance(options)
        elif action == 'disable':
            self.disable_maintenance()
        elif action == 'status':
            self.show_status()
        elif action == 'health':
            self.set_health(options)
        else:
            self.stdout.write(self.style.ERROR('Invalid action. Use enable, disable, status, or health.'))
    
    def enable_maintenance(self, options):
        """Enable maintenance mode"""
        reason = options.get('reason')
        end_time_str = options.get('end_time')
        
        end_time = None
        if end_time_str:
            try:
                end_time = datetime.fromisoformat(end_time_str)
            except ValueError:
                self.stdout.write(
                    self.style.ERROR(f'Invalid end time format: {end_time_str}. Use ISO format.')
                )
                return
        
        MaintenanceMode.enable(reason=reason, estimated_end_time=end_time)
        
        self.stdout.write(self.style.SUCCESS('Maintenance mode enabled'))
        if reason:
            self.stdout.write(f'Reason: {reason}')
        if end_time:
            self.stdout.write(f'Estimated end time: {end_time}')
    
    def disable_maintenance(self):
        """Disable maintenance mode"""
        MaintenanceMode.disable()
        self.stdout.write(self.style.SUCCESS('Maintenance mode disabled'))
    
    def show_status(self):
        """Show current status"""
        maintenance_info = MaintenanceMode.get_info()
        health_status = APIHealthChecker.get_status()
        
        self.stdout.write(self.style.SUCCESS('=== API Status ==='))
        
        # Maintenance mode
        self.stdout.write('\nMaintenance Mode:')
        if maintenance_info['enabled']:
            self.stdout.write(self.style.WARNING('  Status: ENABLED'))
            if maintenance_info['reason']:
                self.stdout.write(f"  Reason: {maintenance_info['reason']}")
            if maintenance_info['start_time']:
                self.stdout.write(f"  Started: {maintenance_info['start_time']}")
            if maintenance_info['estimated_end_time']:
                self.stdout.write(f"  Estimated end: {maintenance_info['estimated_end_time']}")
        else:
            self.stdout.write(self.style.SUCCESS('  Status: DISABLED'))
        
        # Health status
        self.stdout.write('\nAPI Health:')
        if health_status['status'] == 'healthy':
            self.stdout.write(self.style.SUCCESS(f"  Status: {health_status['status'].upper()}"))
        else:
            self.stdout.write(self.style.ERROR(f"  Status: {health_status['status'].upper()}"))
        
        if health_status['last_check']:
            self.stdout.write(f"  Last check: {health_status['last_check']}")
    
    def set_health(self, options):
        """Set API health status"""
        health_status = options.get('status')
        reason = options.get('reason')
        
        if health_status == 'healthy':
            APIHealthChecker.set_healthy()
            self.stdout.write(self.style.SUCCESS('API health set to: HEALTHY'))
        else:
            APIHealthChecker.set_unhealthy(reason=reason)
            self.stdout.write(self.style.WARNING('API health set to: UNHEALTHY'))
            if reason:
                self.stdout.write(f'Reason: {reason}')
