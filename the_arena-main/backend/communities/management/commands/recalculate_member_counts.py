from django.core.management.base import BaseCommand
from communities.models import Community


class Command(BaseCommand):
    help = 'Recalculate member counts for all communities'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Preview changes without saving to database',
        )

    def handle(self, **options):
        dry_run = options['dry_run']

        if dry_run:
            self.stdout.write(
                self.style.WARNING('DRY RUN MODE - No changes will be saved')
            )

        communities = Community.objects.all()
        total_communities = communities.count()
        updated_count = 0

        self.stdout.write(
            f'Processing {total_communities} communities...\n'  # noqa: E501
        )

        for community in communities:
            # Calculate actual member count
            actual_count = community.memberships.count()
            current_count = community.member_count

            if actual_count != current_count:
                self.stdout.write(
                    f'Community: {community.name}'
                )
                self.stdout.write(
                    f'  Current count: {current_count}'
                )
                self.stdout.write(
                    f'  Actual count: {actual_count}'
                )

                if not dry_run:
                    community.member_count = actual_count
                    community.save(update_fields=['member_count'])
                    self.stdout.write(
                        self.style.SUCCESS('  ✓ Updated\n')
                    )
                else:
                    self.stdout.write(
                        self.style.WARNING('  → Would update\n')
                    )

                updated_count += 1

        if updated_count == 0:
            self.stdout.write(
                self.style.SUCCESS(
                    'All member counts are correct! No updates needed.'
                )
            )
        else:
            if dry_run:
                self.stdout.write(
                    self.style.WARNING(
                        f'\n{updated_count} communities would be updated.'
                    )
                )
                self.stdout.write(
                    'Run without --dry-run to apply changes.'
                )
            else:
                self.stdout.write(
                    self.style.SUCCESS(
                        f'\nSuccessfully updated {updated_count} '
                        f'communities.'
                    )
                )

