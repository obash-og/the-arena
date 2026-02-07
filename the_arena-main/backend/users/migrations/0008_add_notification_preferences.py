# Generated migration for adding notification preferences

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0007_update_existing_follows_permanent'),
    ]

    operations = [
        migrations.AddField(
            model_name='user',
            name='notify_mini_league_member_join',
            field=models.BooleanField(
                default=True,
                help_text='Receive notifications when someone joins your mini-league'
            ),
        ),
        migrations.AddField(
            model_name='user',
            name='notify_mini_league_results',
            field=models.BooleanField(
                default=True,
                help_text='Receive notifications when game week results are available'
            ),
        ),
        migrations.AddField(
            model_name='user',
            name='notify_mini_league_rank_change',
            field=models.BooleanField(
                default=True,
                help_text='Receive notifications when your rank changes significantly'
            ),
        ),
        migrations.AddField(
            model_name='user',
            name='notify_mini_league_admin_actions',
            field=models.BooleanField(
                default=True,
                help_text='Receive notifications for admin actions (removal, league deletion)'
            ),
        ),
    ]
