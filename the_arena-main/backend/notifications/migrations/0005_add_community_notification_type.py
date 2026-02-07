# Generated migration for community notification type

from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("notifications", "0004_add_mini_league_notification_type"),
    ]

    operations = [
        migrations.AlterField(
            model_name="notification",
            name="notification_type",
            field=models.CharField(
                choices=[
                    ("badge", "Badge Earned"),
                    ("gameweek", "New Game Week"),
                    ("comment", "New Comment"),
                    ("follow", "New Follower"),
                    ("engagement", "Post Engagement"),
                    ("mini_league", "Mini-League"),
                    ("community", "Community"),
                ],
                max_length=20,
            ),
        ),
    ]
