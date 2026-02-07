from django.db import models
from django.utils.text import slugify
from django.core.validators import MinValueValidator
from users.models import User


class League(models.Model):
    """
    Model representing football leagues.
    Supports the top 5 European leagues.
    """
    LEAGUE_CHOICES = [
        ('EPL', 'English Premier League'),
        ('LAL', 'La Liga'),
        ('SA', 'Serie A'),
        ('BL', 'Bundesliga'),
        ('L1', 'Ligue 1'),
    ]

    code = models.CharField(
        max_length=3,
        choices=LEAGUE_CHOICES,
        unique=True
    )
    name = models.CharField(max_length=100)
    logo = models.ImageField(upload_to='leagues/', null=True, blank=True)

    class Meta:
        db_table = 'communities_league'
        ordering = ['name']
        indexes = [
            models.Index(fields=['code']),
        ]

    def __str__(self):
        return self.name


class Community(models.Model):
    """
    Model representing community hubs for team-specific and league-specific discussions.
    Each community belongs to a league and has members.
    """
    name = models.CharField(max_length=200)
    slug = models.SlugField(unique=True, max_length=250)
    description = models.TextField(max_length=1000)
    logo = models.ImageField(upload_to='communities/', null=True, blank=True)
    league = models.ForeignKey(
        League,
        on_delete=models.CASCADE,
        related_name='communities'
    )
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_communities'
    )
    member_count = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)]
    )
    is_private = models.BooleanField(
        default=False,
        help_text="If True, community requires approval to join"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'communities_community'
        verbose_name_plural = 'communities'
        ordering = ['-member_count', 'name']
        indexes = [
            models.Index(fields=['slug']),
            models.Index(fields=['league', 'member_count']),
            models.Index(fields=['-member_count']),
            models.Index(fields=['is_private']),
        ]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        """Auto-generate slug from name if not provided"""
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)


class CommunityMembership(models.Model):
    """
    Model representing user membership in communities.
    Tracks when users join communities.
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='community_memberships'
    )
    community = models.ForeignKey(
        Community,
        on_delete=models.CASCADE,
        related_name='memberships'
    )
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'communities_communitymembership'
        unique_together = ('user', 'community')
        ordering = ['-joined_at']
        indexes = [
            models.Index(fields=['user', 'joined_at']),
            models.Index(fields=['community', 'joined_at']),
        ]

    def __str__(self):
        return f"{self.user.username} in {self.community.name}"


class JoinRequest(models.Model):
    """
    Model representing join requests for private communities.
    Tracks user requests to join private communities and their approval status.
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='join_requests'
    )
    community = models.ForeignKey(
        Community,
        on_delete=models.CASCADE,
        related_name='join_requests'
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'communities_joinrequest'
        unique_together = ('user', 'community')
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['community', 'status']),
            models.Index(fields=['user', 'status']),
        ]

    def __str__(self):
        return f"{self.user.username} request to join {self.community.name} ({self.status})"


class CommunityInvite(models.Model):
    """
    Model representing invitations to join private communities.
    Allows community creators to invite users by email.
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('declined', 'Declined'),
        ('expired', 'Expired'),
    ]

    community = models.ForeignKey(
        Community,
        on_delete=models.CASCADE,
        related_name='invites'
    )
    invited_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='sent_invites'
    )
    email = models.EmailField()
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='received_invites',
        null=True,
        blank=True,
        help_text="Set when the invited email matches a registered user"
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )
    token = models.CharField(
        max_length=100,
        unique=True,
        help_text="Unique token for invite link"
    )
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'communities_communityinvite'
        unique_together = ('community', 'email')
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['community', 'status']),
            models.Index(fields=['email', 'status']),
            models.Index(fields=['user', 'status']),
            models.Index(fields=['token']),
        ]

    def __str__(self):
        return f"Invite to {self.community.name} for {self.email} ({self.status})"


class CommunityJoinLink(models.Model):
    """
    Model representing shareable join links for private communities.
    Allows community creators to generate links that bypass approval.
    """
    community = models.OneToOneField(
        Community,
        on_delete=models.CASCADE,
        related_name='join_link'
    )
    token = models.CharField(
        max_length=100,
        unique=True,
        help_text="Unique token for join link"
    )
    is_active = models.BooleanField(
        default=True,
        help_text="Whether the link is currently active"
    )
    max_uses = models.IntegerField(
        null=True,
        blank=True,
        help_text="Maximum number of times the link can be used (null = unlimited)"
    )
    use_count = models.IntegerField(
        default=0,
        help_text="Number of times the link has been used"
    )
    expires_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text="When the link expires (null = never)"
    )
    created_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='created_join_links'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'communities_communityjoinlink'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['token']),
            models.Index(fields=['community', 'is_active']),
        ]

    def __str__(self):
        return f"Join link for {self.community.name}"

    def is_valid(self):
        """Check if the link is still valid"""
        if not self.is_active:
            return False
        if self.max_uses and self.use_count >= self.max_uses:
            return False
        if self.expires_at and self.expires_at < models.timezone.now():
            return False
        return True
