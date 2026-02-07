from django.db import models
from django.core.validators import MinValueValidator
from users.models import User
from communities.models import Community, League
from core.models import OptimizedImage


class Hashtag(models.Model):
    """
    Model representing hashtags for content discovery.
    Tracks usage count for trending calculations.
    """
    tag = models.CharField(max_length=100, unique=True, db_index=True)
    usage_count = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)]
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'content_hashtag'
        ordering = ['-usage_count', 'tag']
        indexes = [
            models.Index(fields=['-usage_count']),
            models.Index(fields=['tag']),
        ]

    def __str__(self):
        return f"#{self.tag}"


class Post(models.Model):
    """
    Base post model for user-generated content.
    Supports text, image, and video post types.
    """
    POST_TYPE_CHOICES = [
        ('text', 'Text'),
        ('image', 'Image'),
        ('video', 'Video'),
    ]

    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='posts'
    )
    community = models.ForeignKey(
        Community,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='posts'
    )
    post_type = models.CharField(
        max_length=10,
        choices=POST_TYPE_CHOICES
    )
    content = models.TextField(max_length=5000)
    optimized_image = models.ForeignKey(
        OptimizedImage,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='posts'
    )
    # Legacy field - kept for backward compatibility during migration
    image = models.ImageField(
        upload_to='posts/images/',
        null=True,
        blank=True
    )
    video_url = models.URLField(
        null=True,
        blank=True
    )
    league_tags = models.ManyToManyField(
        League,
        blank=True,
        related_name='posts'
    )
    hashtags = models.ManyToManyField(
        Hashtag,
        blank=True,
        related_name='posts'
    )
    # Share tracking fields
    share_count = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)]
    )
    allow_sharing = models.BooleanField(default=True)
    allow_quoting = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'content_post'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['author', '-created_at']),
            models.Index(fields=['community', '-created_at']),
            models.Index(fields=['-created_at']),
        ]

    def __str__(self):
        return f"{self.author.username} - {self.post_type} post ({self.created_at.strftime('%Y-%m-%d')})"


class PostEngagement(models.Model):
    """
    Model tracking user engagement with posts (upvotes, downvotes, likes).
    """
    ENGAGEMENT_TYPE_CHOICES = [
        ('upvote', 'Upvote'),
        ('downvote', 'Downvote'),
        ('like', 'Like'),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='post_engagements'
    )
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name='engagements'
    )
    engagement_type = models.CharField(
        max_length=10,
        choices=ENGAGEMENT_TYPE_CHOICES
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'content_postengagement'
        unique_together = ('user', 'post', 'engagement_type')
        indexes = [
            models.Index(fields=['post', 'engagement_type']),
            models.Index(fields=['user', 'post']),
        ]

    def __str__(self):
        return f"{self.user.username} {self.engagement_type}d post {self.post.id}"


class Comment(models.Model):
    """
    Model representing comments on posts.
    """
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name='comments'
    )
    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='comments'
    )
    content = models.TextField(max_length=1000)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'content_comment'
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['post', 'created_at']),
            models.Index(fields=['author', '-created_at']),
        ]

    def __str__(self):
        return f"Comment by {self.author.username} on post {self.post.id}"


class SavedPost(models.Model):
    """
    Model tracking posts saved by users.
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='saved_posts'
    )
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name='saved_by'
    )
    saved_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'content_savedpost'
        unique_together = ('user', 'post')
        ordering = ['-saved_at']
        indexes = [
            models.Index(fields=['user', '-saved_at']),
        ]

    def __str__(self):
        return f"{self.user.username} saved post {self.post.id}"


class QuotePost(models.Model):
    """
    Model representing a quote post that embeds another post with commentary.
    """
    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='quote_posts'
    )
    original_post = models.ForeignKey(
        Post,
        on_delete=models.SET_NULL,
        null=True,
        related_name='quoted_by'
    )
    commentary = models.TextField(max_length=5000)
    share_count = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)]
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'content_quotepost'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['author', '-created_at']),
            models.Index(fields=['original_post', '-created_at']),
        ]

    def __str__(self):
        original_id = self.original_post.id if self.original_post else 'deleted'
        return f"{self.author.username} quoted post {original_id}"


class QuotePostEngagement(models.Model):
    """
    Model tracking user engagement with quote posts (upvotes, downvotes, likes).
    """
    ENGAGEMENT_TYPE_CHOICES = [
        ('upvote', 'Upvote'),
        ('downvote', 'Downvote'),
        ('like', 'Like'),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='quote_post_engagements'
    )
    quote_post = models.ForeignKey(
        QuotePost,
        on_delete=models.CASCADE,
        related_name='engagements'
    )
    engagement_type = models.CharField(
        max_length=10,
        choices=ENGAGEMENT_TYPE_CHOICES
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'content_quotepostengagement'
        unique_together = ('user', 'quote_post', 'engagement_type')
        indexes = [
            models.Index(fields=['quote_post', 'engagement_type']),
            models.Index(fields=['user', 'quote_post']),
        ]

    def __str__(self):
        return f"{self.user.username} {self.engagement_type}d quote post {self.quote_post.id}"


class QuotePostComment(models.Model):
    """
    Model representing comments on quote posts.
    """
    quote_post = models.ForeignKey(
        QuotePost,
        on_delete=models.CASCADE,
        related_name='comments'
    )
    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='quote_post_comments'
    )
    content = models.TextField(max_length=1000)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'content_quotepostcomment'
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['quote_post', 'created_at']),
            models.Index(fields=['author', '-created_at']),
        ]

    def __str__(self):
        return f"Comment by {self.author.username} on quote post {self.quote_post.id}"


class ShareAction(models.Model):
    """
    Model tracking share actions for analytics.
    """
    SHARE_TYPE_CHOICES = [
        ('internal', 'Internal Share'),
        ('twitter', 'Twitter/X'),
        ('facebook', 'Facebook'),
        ('linkedin', 'LinkedIn'),
        ('whatsapp', 'WhatsApp'),
        ('copy_link', 'Copy Link'),
        ('native', 'Native Share'),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='share_actions'
    )
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name='share_actions'
    )
    share_type = models.CharField(
        max_length=20,
        choices=SHARE_TYPE_CHOICES
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'content_shareaction'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['post', '-created_at']),
            models.Index(fields=['user', '-created_at']),
            models.Index(fields=['share_type', '-created_at']),
        ]

    def __str__(self):
        return f"{self.user.username} shared post {self.post.id} via {self.share_type}"
