from django.db import models
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.core.validators import MinValueValidator
from django.utils import timezone
from datetime import timedelta
from core.models import OptimizedImage


class UserManager(BaseUserManager):
    """
    Custom user manager for email-based authentication.
    Handles user creation with email as the primary identifier.
    """

    def create_user(self, email, password=None, **extra_fields):
        """
        Create and save a user with the given email and password.
        Auto-generates username from email.
        """
        if not email:
            raise ValueError('Email is required')

        email = self.normalize_email(email)

        # Auto-generate username from email
        base_username = email.split('@')[0]
        username = base_username
        counter = 1

        # Ensure username uniqueness
        while self.model.objects.filter(username=username).exists():
            username = f"{base_username}{counter}"
            counter += 1

        user = self.model(email=email, username=username, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        """
        Create and save a superuser with the given email and password.
        """
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)

        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')

        return self.create_user(email, password, **extra_fields)


class User(AbstractUser):
    """
    Extended user model with additional fields for THE ARENA platform.
    Extends Django's AbstractUser to include profile information and gamification data.
    Uses email as the primary authentication field (USERNAME_FIELD).
    """
    # Set email as the username field for authentication
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []  # Remove username from required fields

    # Override email field to ensure it's unique
    email = models.EmailField(unique=True)

    # Override first_name and last_name to make them optional with max_length
    first_name = models.CharField(max_length=50, blank=True)
    last_name = models.CharField(max_length=50, blank=True)

    bio = models.TextField(max_length=500, blank=True)
    optimized_profile_picture = models.ForeignKey(
        OptimizedImage,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='user_profiles'
    )
    # Legacy field - kept for backward compatibility during migration
    profile_picture = models.ImageField(
        upload_to='profiles/',
        null=True,
        blank=True
    )
    total_cumulative_score = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)]
    )
    current_badge = models.CharField(max_length=50, null=True, blank=True)
    theme_preference = models.CharField(
        max_length=10,
        default='light',
        choices=[('light', 'Light'), ('dark', 'Dark')]
    )
    is_community_manager = models.BooleanField(
        default=False,
        help_text='Designates whether the user can manage communities.'
    )

    # Onboarding fields
    onboarding_completed = models.BooleanField(
        default=False,
        help_text='Indicates whether the user has completed the onboarding flow.'
    )
    onboarding_step = models.IntegerField(
        default=0,
        help_text='Tracks the current step in the onboarding process.'
    )

    # Username change tracking fields
    last_username_change = models.DateTimeField(
        null=True,
        blank=True,
        help_text='Timestamp of last username change'
    )
    username_change_count = models.IntegerField(
        default=0,
        help_text='Total number of username changes'
    )

    # Email verification fields
    is_email_verified = models.BooleanField(
        default=False,
        help_text='Indicates whether the user has verified their email address'
    )
    email_verified_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text='Timestamp when email was verified'
    )

    # Notification preferences for mini-leagues
    notify_mini_league_member_join = models.BooleanField(
        default=True,
        help_text='Receive notifications when someone joins your mini-league'
    )
    notify_mini_league_results = models.BooleanField(
        default=True,
        help_text='Receive notifications when game week results are available'
    )
    notify_mini_league_rank_change = models.BooleanField(
        default=True,
        help_text='Receive notifications when your rank changes significantly'
    )
    notify_mini_league_admin_actions = models.BooleanField(
        default=True,
        help_text='Receive notifications for admin actions (removal, league deletion)'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # Use custom manager
    objects = UserManager()

    class Meta:
        db_table = 'users_user'
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['username']),
            models.Index(fields=['total_cumulative_score']),
        ]

    def save(self, *args, **kwargs):
        """
        Override save to auto-generate username from email if needed.
        Ensures username is always unique and derived from email.
        """
        if not self.username or '@' in self.username:
            # Auto-generate username from email
            base_username = self.email.split('@')[0]
            username = base_username
            counter = 1

            # Ensure username uniqueness (exclude current instance)
            while User.objects.filter(username=username).exclude(pk=self.pk).exists():
                username = f"{base_username}{counter}"
                counter += 1

            self.username = username

        super().save(*args, **kwargs)

    def __str__(self):
        return self.email


class UsernameChangeHistory(models.Model):
    """
    Model tracking username change history for audit and abuse prevention.
    Records all username changes with timestamps and IP addresses.
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='username_history'
    )
    old_username = models.CharField(max_length=150)
    new_username = models.CharField(max_length=150)
    changed_at = models.DateTimeField(auto_now_add=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)

    class Meta:
        db_table = 'users_usernamechangehistory'
        ordering = ['-changed_at']
        indexes = [
            models.Index(fields=['user', '-changed_at']),
            models.Index(fields=['old_username']),
            models.Index(fields=['new_username']),
        ]

    def __str__(self):
        return f"{self.old_username} → {self.new_username} ({self.changed_at})"


class UserFollow(models.Model):
    """
    Model representing follower/following relationships between users.
    Implements a many-to-many relationship with directional following.
    """
    follower = models.ForeignKey(
        User,
        related_name='following',
        on_delete=models.CASCADE
    )
    followed = models.ForeignKey(
        User,
        related_name='followers',
        on_delete=models.CASCADE
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'users_userfollow'
        unique_together = ('follower', 'followed')
        indexes = [
            models.Index(fields=['follower', 'created_at']),
            models.Index(fields=['followed', 'created_at']),
        ]

    def __str__(self):
        return f"{self.follower.username} follows {self.followed.username}"


class Badge(models.Model):
    """
    Model representing achievement badges that users can earn.
    Badges are awarded based on total cumulative score thresholds.
    """
    TIER_CHOICES = [
        ('bronze', 'Bronze Expert'),
        ('silver', 'Silver Expert'),
        ('gold', 'Gold Master'),
        ('platinum', 'Platinum Oracle'),
    ]

    name = models.CharField(max_length=100)
    tier = models.CharField(max_length=50, choices=TIER_CHOICES, unique=True)
    points_required = models.IntegerField(validators=[MinValueValidator(0)])
    icon = models.ImageField(upload_to='badges/')
    description = models.TextField()

    class Meta:
        db_table = 'users_badge'
        ordering = ['points_required']
        indexes = [
            models.Index(fields=['points_required']),
        ]

    def __str__(self):
        return f"{self.name} ({self.points_required} points)"


class UserBadge(models.Model):
    """
    Model tracking badge achievements for users.
    Records when a user earned a specific badge.
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='earned_badges'
    )
    badge = models.ForeignKey(
        Badge,
        on_delete=models.CASCADE,
        related_name='user_achievements'
    )
    earned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'users_userbadge'
        unique_together = ('user', 'badge')
        ordering = ['-earned_at']
        indexes = [
            models.Index(fields=['user', 'earned_at']),
        ]

    def __str__(self):
        return f"{self.user.username} earned {self.badge.name}"


class UserPreferences(models.Model):
    """
    Model storing user preferences for onboarding and personalization.
    Tracks favorite leagues and teams selected during onboarding.
    """
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='preferences'
    )
    favorite_leagues = models.ManyToManyField(
        'communities.League',
        blank=True,
        related_name='favorited_by'
    )
    favorite_teams = models.JSONField(
        default=list,
        blank=True,
        help_text='List of favorite team names selected by the user.'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'users_userpreferences'
        verbose_name_plural = 'user preferences'

    def __str__(self):
        return f"Preferences for {self.user.username}"


class EmailVerificationToken(models.Model):
    """
    Model for storing email verification tokens.
    Tokens are single-use and expire after 24 hours.

    Security features:
    - Tokens are stored as SHA-256 hashes
    - Single-use only (is_used flag)
    - Time-limited (24 hour expiration)
    - User-bound (cannot be used for different user)
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='verification_tokens'
    )
    token_hash = models.CharField(
        max_length=255,
        unique=True,
        db_index=True,
        help_text='SHA-256 hash of the verification token'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(
        help_text='Token expiration timestamp (24 hours from creation)'
    )
    is_used = models.BooleanField(
        default=False,
        help_text='Whether the token has been used for verification'
    )
    used_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text='Timestamp when token was used'
    )
    ip_address = models.GenericIPAddressField(
        null=True,
        blank=True,
        help_text='IP address that requested the token'
    )

    class Meta:
        db_table = 'users_emailverificationtoken'
        indexes = [
            models.Index(fields=['token_hash']),
            models.Index(fields=['user', 'created_at']),
            models.Index(fields=['expires_at', 'is_used']),
        ]
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        """
        Override save to automatically set expires_at to 24 hours from creation.
        """
        if not self.expires_at:
            self.expires_at = timezone.now() + timedelta(hours=24)
        super().save(*args, **kwargs)

    def is_expired(self):
        """Check if the token has expired."""
        return timezone.now() > self.expires_at

    def is_valid(self):
        """Check if the token is valid (not used and not expired)."""
        return not self.is_used and not self.is_expired()

    def __str__(self):
        return f"Token for {self.user.email} (created: {self.created_at})"


class EmailVerificationAttempt(models.Model):
    """
    Model for logging email verification attempts.
    Tracks both email sending and token validation attempts for monitoring and debugging.
    """
    ATTEMPT_TYPE_CHOICES = [
        ('send', 'Email Send'),
        ('verify', 'Token Verification'),
    ]

    email = models.EmailField(
        db_index=True,
        help_text='Email address associated with the attempt'
    )
    ip_address = models.GenericIPAddressField(
        help_text='IP address of the request'
    )
    attempt_type = models.CharField(
        max_length=20,
        choices=ATTEMPT_TYPE_CHOICES,
        help_text='Type of attempt: send or verify'
    )
    success = models.BooleanField(
        help_text='Whether the attempt was successful'
    )
    error_message = models.TextField(
        null=True,
        blank=True,
        help_text='Error details if the attempt failed'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'users_emailverificationattempt'
        indexes = [
            models.Index(fields=['email', '-created_at']),
            models.Index(fields=['attempt_type', '-created_at']),
            models.Index(fields=['success', '-created_at']),
        ]
        ordering = ['-created_at']

    def __str__(self):
        status = 'Success' if self.success else 'Failed'
        return f"{self.get_attempt_type_display()} for {self.email} - {status}"
