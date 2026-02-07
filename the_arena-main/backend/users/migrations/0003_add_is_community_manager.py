# Generated migration for adding is_community_manager field

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0002_email_as_username'),
    ]

    operations = [
        migrations.AddField(
            model_name='user',
            name='is_community_manager',
            field=models.BooleanField(
                default=False,
                help_text='Designates whether the user can manage '
                          'communities.'
            ),
        ),
    ]

