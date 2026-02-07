from django.core.management.base import BaseCommand
from users.models import Badge


class Command(BaseCommand):
    """
    Management command to create initial badge records.
    Badges are awarded based on total cumulative score thresholds.
    """
    help = 'Creates initial badge records for The Arena Hive platform'

    def handle(self, *args, **options):
        badges_data = [
            {
                'name': 'Bronze Expert',
                'tier': 'bronze',
                'points_required': 100,
                'description': 'Awarded for reaching 100 cumulative points. Shows initial skill and consistency in participation.'
            },
            {
                'name': 'Silver Expert',
                'tier': 'silver',
                'points_required': 500,
                'description': 'Awarded for reaching 500 cumulative points. Demonstrates solid, sustained level of prediction accuracy.'
            },
            {
                'name': 'Gold Master',
                'tier': 'gold',
                'points_required': 1000,
                'description': 'Awarded for reaching 1000 cumulative points. Reserved for high-achieving predictors with significant cumulative success.'
            },
            {
                'name': 'Platinum Oracle',
                'tier': 'platinum',
                'points_required': 2500,
                'description': 'Awarded for reaching 2500 cumulative points. Top tier, reserved for highly elite and accurate long-term players.'
            },
        ]

        created_count = 0
        updated_count = 0

        for badge_data in badges_data:
            badge, created = Badge.objects.update_or_create(
                tier=badge_data['tier'],
                defaults={
                    'name': badge_data['name'],
                    'points_required': badge_data['points_required'],
                    'description': badge_data['description'],
                    # Note: icon field will need to be populated manually or via admin
                }
            )
            
            if created:
                created_count += 1
                self.stdout.write(
                    self.style.SUCCESS(f'Created badge: {badge.name}')
                )
            else:
                updated_count += 1
                self.stdout.write(
                    self.style.WARNING(f'Updated badge: {badge.name}')
                )

        self.stdout.write(
            self.style.SUCCESS(
                f'\nBadge creation complete: {created_count} created, {updated_count} updated'
            )
        )
        self.stdout.write(
            self.style.WARNING(
                '\nNote: Badge icons need to be uploaded via Django admin or updated manually.'
            )
        )
