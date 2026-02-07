# Generated migration for community visibility control feature

from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ('communities', '0001_initial'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        # Add is_private field to Community model
        migrations.AddField(
            model_name='community',
            name='is_private',
            field=models.BooleanField(
                default=False,
                help_text='If True, community requires approval to join'
            ),
        ),
        # Add index for is_private field
        migrations.AddIndex(
            model_name='community',
            index=models.Index(fields=['is_private'], name='communities_is_priv_idx'),
        ),
        # Create JoinRequest model
        migrations.CreateModel(
            name='JoinRequest',
            fields=[
                (
                    'id',
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name='ID',
                    ),
                ),
                (
                    'status',
                    models.CharField(
                        choices=[
                            ('pending', 'Pending'),
                            ('approved', 'Approved'),
                            ('rejected', 'Rejected'),
                        ],
                        default='pending',
                        max_length=20,
                    ),
                ),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                (
                    'community',
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='join_requests',
                        to='communities.community',
                    ),
                ),
                (
                    'user',
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='join_requests',
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                'db_table': 'communities_joinrequest',
                'ordering': ['-created_at'],
            },
        ),
        # Add unique constraint for (user, community)
        migrations.AddConstraint(
            model_name='joinrequest',
            constraint=models.UniqueConstraint(
                fields=['user', 'community'],
                name='unique_user_community_join_request'
            ),
        ),
        # Add index for (community, status)
        migrations.AddIndex(
            model_name='joinrequest',
            index=models.Index(
                fields=['community', 'status'],
                name='communities_communi_status_idx'
            ),
        ),
        # Add index for (user, status)
        migrations.AddIndex(
            model_name='joinrequest',
            index=models.Index(
                fields=['user', 'status'],
                name='communities_user_status_idx'
            ),
        ),
    ]
