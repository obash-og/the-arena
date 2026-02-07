from django.db import models
from django.conf import settings
from gamification.models import Game
from core.models import OptimizedImage


class FanCamContent(models.Model):
    """Fan-cam content model for live match reactions"""
    CONTENT_TYPES = [
        ('photo', 'Photo'),
        ('video', 'Video'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='fancam_content'
    )
    game = models.ForeignKey(
        Game,
        on_delete=models.CASCADE,
        related_name='fancam_content'
    )
    content_type = models.CharField(max_length=10, choices=CONTENT_TYPES)
    optimized_image = models.ForeignKey(
        OptimizedImage,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='fancam_content'
    )
    # Legacy field - kept for backward compatibility during migration
    media_file = models.FileField(upload_to='fancam/')
    caption = models.TextField(max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['-created_at']),
            models.Index(fields=['game', '-created_at']),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.content_type} - {self.game}"


class FanCamReaction(models.Model):
    """Reactions to fan-cam content"""
    REACTION_TYPES = [
        ('fire', 'Fire'),
        ('heart', 'Heart'),
        ('laugh', 'Laugh'),
        ('wow', 'Wow'),
        ('sad', 'Sad'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE
    )
    content = models.ForeignKey(
        FanCamContent,
        on_delete=models.CASCADE,
        related_name='reactions'
    )
    reaction_type = models.CharField(max_length=10, choices=REACTION_TYPES)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'content', 'reaction_type')
        indexes = [
            models.Index(fields=['content', 'reaction_type']),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.reaction_type} - {self.content.id}"
