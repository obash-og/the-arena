"""
Check Celery Beat schedule configuration.
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.conf import settings

print("\n" + "=" * 80)
print("  CELERY BEAT SCHEDULE")
print("=" * 80 + "\n")

schedule = settings.CELERY_BEAT_SCHEDULE

for task_name, task_config in schedule.items():
    print(f"Task: {task_name}")
    print(f"  Function: {task_config['task']}")
    print(f"  Schedule: {task_config['schedule']}")
    print()

print(f"Total scheduled tasks: {len(schedule)}")

# Check if our new task is in the schedule
if 'lock-game-week-selections' in schedule:
    print("\n✓ lock-game-week-selections task is properly scheduled!")
    print(f"  Task: {schedule['lock-game-week-selections']['task']}")
    print(f"  Schedule: {schedule['lock-game-week-selections']['schedule']}")
else:
    print("\n✗ lock-game-week-selections task is NOT in the schedule!")
