from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from .models import Badge, UserPreferences, UsernameChangeHistory, UserFollow
from communities.models import League
from core.serializers import OptimizedImageSerializer

User = get_user_model()


class BadgeSerializer(serializers.ModelSerializer):
    """
    Serializer for Badge model.
    Provides badge information including tier, points required, and icon.
    """
    class Meta:
        model = Badge
        fields = ['id', 'name', 'tier',
                  'points_required', 'icon', 'description']
        read_only_fields = ['id']


class PublicUserSerializer(serializers.ModelSerializer):
    """
    Serializer for public user data.
    Used when other users view a profile or in public contexts.
    Excludes sensitive information like email.
    """
    optimized_profile_picture = OptimizedImageSerializer(read_only=True)
    current_badge_details = serializers.SerializerMethodField()
    follower_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    posts_count = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'bio', 'optimized_profile_picture', 'profile_picture',
            'total_cumulative_score', 'current_badge', 'current_badge_details',
            'follower_count', 'following_count', 'posts_count',
            'is_following', 'is_staff', 'is_community_manager',
            'created_at', 'first_name', 'last_name', 'full_name'
        ]
        read_only_fields = fields

    def get_current_badge_details(self, obj):
        """Return detailed information about the user's current badge."""
        if obj.current_badge:
            try:
                badge = Badge.objects.get(tier=obj.current_badge)
                return BadgeSerializer(badge).data
            except Badge.DoesNotExist:
                return None
        return None

    def get_follower_count(self, obj):
        """Return the number of followers for this user."""
        return obj.followers.count()

    def get_following_count(self, obj):
        """Return the number of users this user is following."""
        return obj.following.count()

    def get_posts_count(self, obj):
        """Return the number of posts created by this user."""
        return obj.posts.count()

    def get_is_following(self, obj):
        """Check if the current user is following this user."""
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False

        if request.user.id == obj.id:
            return False  # Can't follow yourself

        from .models import UserFollow
        return UserFollow.objects.filter(
            follower=request.user,
            followed=obj
        ).exists()

    def get_full_name(self, obj):
        """Return the full name of the user."""
        return f"{obj.first_name} {obj.last_name}".strip()


class SelfUserSerializer(serializers.ModelSerializer):
    """
    Serializer for user's own profile data.
    Used when a user views their own profile.
    Includes sensitive information like email and username change info.

    For profile picture updates, clients should:
    1. First upload image via /api/images/upload/ endpoint with image_type='profile'
    2. Then update user with optimized_profile_picture_id
    """
    optimized_profile_picture = OptimizedImageSerializer(read_only=True)
    optimized_profile_picture_id = serializers.IntegerField(
        write_only=True, required=False, allow_null=True)
    follower_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    posts_count = serializers.SerializerMethodField()
    current_badge_details = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()
    can_change_username = serializers.SerializerMethodField()
    next_username_change_available = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'bio', 'optimized_profile_picture',
            'optimized_profile_picture_id', 'profile_picture',
            'total_cumulative_score', 'current_badge', 'theme_preference',
            'follower_count', 'following_count', 'posts_count',
            'current_badge_details', 'is_following', 'is_staff',
            'is_community_manager', 'created_at', 'onboarding_completed',
            'onboarding_step', 'first_name', 'last_name', 'full_name',
            'last_username_change', 'username_change_count',
            'can_change_username', 'next_username_change_available',
            'notify_mini_league_member_join', 'notify_mini_league_results',
            'notify_mini_league_rank_change', 'notify_mini_league_admin_actions'
        ]
        read_only_fields = [
            'id', 'username', 'email', 'total_cumulative_score', 'current_badge',
            'is_staff', 'is_community_manager', 'created_at',
            'onboarding_completed', 'onboarding_step', 'full_name',
            'last_username_change', 'username_change_count',
            'can_change_username', 'next_username_change_available'
        ]

    def get_follower_count(self, obj):
        """Return the number of followers for this user."""
        return obj.followers.count()

    def get_following_count(self, obj):
        """Return the number of users this user is following."""
        return obj.following.count()

    def get_posts_count(self, obj):
        """Return the number of posts created by this user."""
        return obj.posts.count()

    def get_current_badge_details(self, obj):
        """Return detailed information about the user's current badge."""
        if obj.current_badge:
            try:
                badge = Badge.objects.get(tier=obj.current_badge)
                return BadgeSerializer(badge).data
            except Badge.DoesNotExist:
                return None
        return None

    def get_is_following(self, obj):
        """Check if the current user is following this user."""
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False

        if request.user.id == obj.id:
            return False  # Can't follow yourself

        from .models import UserFollow
        return UserFollow.objects.filter(
            follower=request.user,
            followed=obj
        ).exists()

    def get_full_name(self, obj):
        """Return the full name of the user."""
        return f"{obj.first_name} {obj.last_name}".strip()

    def get_can_change_username(self, obj):
        """Check if user can change their username (30-day cooldown)."""
        from datetime import timedelta
        from django.utils import timezone

        if not obj.last_username_change:
            return True

        days_since_change = (timezone.now() - obj.last_username_change).days
        return days_since_change >= 30

    def get_next_username_change_available(self, obj):
        """Return the date when user can next change their username."""
        from datetime import timedelta

        if not obj.last_username_change:
            return None

        next_change_date = obj.last_username_change + timedelta(days=30)
        return next_change_date.isoformat()

    def validate_optimized_profile_picture_id(self, value):
        """Validate optimized profile picture ID."""
        if value is not None:
            from core.models import OptimizedImage
            if not OptimizedImage.objects.filter(id=value, image_type='profile').exists():
                raise serializers.ValidationError(
                    'Invalid optimized image ID or image type mismatch. Must be a profile image.'
                )
        return value

    def update(self, instance, validated_data):
        """Update user and link optimized profile picture if provided."""
        optimized_profile_picture_id = validated_data.pop(
            'optimized_profile_picture_id', None)

        # Update user fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        # Link optimized profile picture if provided
        if optimized_profile_picture_id is not None:
            from core.models import OptimizedImage
            try:
                optimized_image = OptimizedImage.objects.get(
                    id=optimized_profile_picture_id)
                instance.optimized_profile_picture = optimized_image
            except OptimizedImage.DoesNotExist:
                pass  # Already validated, shouldn't happen

        instance.save()
        return instance


class UserSerializer(serializers.ModelSerializer):
    """
    Serializer for User profile data.
    Used for displaying user information in profiles and posts.
    Username is read-only and auto-generated from email for backward compatibility.
    DEPRECATED: Use PublicUserSerializer or SelfUserSerializer instead.
    """
    optimized_profile_picture = OptimizedImageSerializer(read_only=True)
    follower_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    posts_count = serializers.SerializerMethodField()
    current_badge_details = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'bio', 'optimized_profile_picture', 'profile_picture',
            'total_cumulative_score', 'current_badge', 'theme_preference',
            'follower_count', 'following_count', 'posts_count',
            'current_badge_details', 'is_following', 'is_staff',
            'is_community_manager', 'created_at', 'onboarding_completed',
            'onboarding_step', 'first_name', 'last_name', 'full_name'
        ]
        read_only_fields = [
            'id', 'username', 'total_cumulative_score', 'current_badge',
            'is_staff', 'is_community_manager', 'created_at',
            'onboarding_completed', 'onboarding_step', 'full_name'
        ]

    def get_follower_count(self, obj):
        """Return the number of followers for this user."""
        return obj.followers.count()

    def get_following_count(self, obj):
        """Return the number of users this user is following."""
        return obj.following.count()

    def get_posts_count(self, obj):
        """Return the number of posts created by this user."""
        return obj.posts.count()

    def get_current_badge_details(self, obj):
        """Return detailed information about the user's current badge."""
        if obj.current_badge:
            try:
                badge = Badge.objects.get(tier=obj.current_badge)
                return BadgeSerializer(badge).data
            except Badge.DoesNotExist:
                return None
        return None

    def get_is_following(self, obj):
        """Check if the current user is following this user."""
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False

        if request.user.id == obj.id:
            return False  # Can't follow yourself

        from .models import UserFollow
        return UserFollow.objects.filter(
            follower=request.user,
            followed=obj
        ).exists()

    def get_full_name(self, obj):
        """Return the full name of the user."""
        return f"{obj.first_name} {obj.last_name}".strip()


class UserRegistrationSerializer(serializers.ModelSerializer):
    """
    Serializer for user registration.
    Includes password validation and confirmation.
    Username is auto-generated from email.
    """
    password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'}
    )
    password_confirm = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'}
    )

    class Meta:
        model = User
        fields = ['email', 'password', 'password_confirm']

    def validate_email(self, value):
        """Validate email format and uniqueness."""
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError(
                "A user with this email already exists."
            )
        return value

    def validate_password(self, value):
        """
        Validate password strength using Django's password validators.
        Minimum 8 characters, at least one uppercase, one lowercase, one number.
        """
        try:
            validate_password(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(list(e.messages))
        return value

    def validate(self, attrs):
        """Validate that passwords match."""
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({
                "password_confirm": "Passwords do not match."
            })
        return attrs

    def create(self, validated_data):
        """Create a new user with hashed password. Username is auto-generated from email."""
        validated_data.pop('password_confirm')
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password']
        )
        return user


class UserLoginSerializer(serializers.Serializer):
    """
    Serializer for user login.
    Accepts email and password for authentication.
    """
    email = serializers.EmailField(required=True)
    password = serializers.CharField(
        required=True,
        write_only=True,
        style={'input_type': 'password'}
    )

    def validate(self, attrs):
        """Validate login credentials."""
        email = attrs.get('email')
        password = attrs.get('password')

        if not email or not password:
            raise serializers.ValidationError(
                "Both email and password are required."
            )

        return attrs


class PasswordResetSerializer(serializers.Serializer):
    """
    Serializer for password reset request.
    Accepts email address to send reset link.
    """
    email = serializers.EmailField(required=True)

    def validate_email(self, value):
        """Validate that email exists in the system."""
        if not User.objects.filter(email=value).exists():
            raise serializers.ValidationError(
                "No user found with this email address."
            )
        return value


class PasswordResetConfirmSerializer(serializers.Serializer):
    """
    Serializer for password reset confirmation.
    Accepts new password and confirmation.
    """
    new_password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'}
    )
    new_password_confirm = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'}
    )

    def validate_new_password(self, value):
        """Validate new password strength."""
        try:
            validate_password(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(list(e.messages))
        return value

    def validate(self, attrs):
        """Validate that new passwords match."""
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({
                "new_password_confirm": "Passwords do not match."
            })
        return attrs


class OnboardingStatusSerializer(serializers.Serializer):
    """
    Serializer for user onboarding status.
    Provides information about the user's progress through the onboarding flow.
    """
    onboarding_completed = serializers.BooleanField()
    current_step = serializers.IntegerField(source='onboarding_step')
    completed_steps = serializers.SerializerMethodField()
    user_data = serializers.SerializerMethodField()

    def get_completed_steps(self, obj):
        """
        Return list of completed step identifiers based on user data.
        Steps are considered complete if the relevant data exists.
        """
        completed = []

        # Step 0: Welcome (always completed if user is past it)
        if obj.onboarding_step > 0:
            completed.append('welcome')

        # Step 1: Username (completed if username is set and not auto-generated)
        if obj.username and '@' not in obj.username:
            completed.append('username')

        # Step 2: Profile picture (completed if profile picture exists)
        if obj.profile_picture:
            completed.append('profile_picture')

        # Step 3: Full name (completed if first_name or last_name exists)
        if obj.first_name or obj.last_name:
            completed.append('full_name')

        # Step 4: Leagues (completed if user has preferences with leagues)
        try:
            if hasattr(obj, 'preferences') and obj.preferences.favorite_leagues.exists():
                completed.append('leagues')
        except UserPreferences.DoesNotExist:
            pass

        return completed

    def get_user_data(self, obj):
        """
        Return user profile data for display in onboarding.
        """
        return {
            'username': obj.username,
            'email': obj.email,
            'first_name': obj.first_name,
            'last_name': obj.last_name,
            'profile_picture': obj.profile_picture.url if obj.profile_picture else None,
        }


class UserPreferencesSerializer(serializers.ModelSerializer):
    """
    Serializer for UserPreferences model.
    Handles favorite leagues and teams for user personalization.
    """
    from communities.serializers import LeagueSerializer

    favorite_leagues = LeagueSerializer(many=True, read_only=True)
    favorite_league_ids = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=League.objects.all(),
        source='favorite_leagues',
        write_only=True,
        required=False
    )
    favorite_teams = serializers.ListField(
        child=serializers.CharField(max_length=100),
        required=False,
        allow_empty=True
    )

    class Meta:
        model = UserPreferences
        fields = [
            'favorite_leagues',
            'favorite_league_ids',
            'favorite_teams',
            'created_at',
            'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']


class UsernameChangeHistorySerializer(serializers.ModelSerializer):
    """
    Serializer for UsernameChangeHistory model.
    Used by admins to view username change history.
    """
    class Meta:
        model = UsernameChangeHistory
        fields = [
            'id',
            'old_username',
            'new_username',
            'changed_at',
            'ip_address'
        ]
        read_only_fields = fields


class UserFollowSerializer(serializers.ModelSerializer):
    """
    Serializer for UserFollow model.
    Represents a follow relationship between users.
    """
    follower = PublicUserSerializer(read_only=True)
    followed = PublicUserSerializer(read_only=True)
    message = serializers.SerializerMethodField()

    class Meta:
        model = UserFollow
        fields = [
            'id',
            'follower',
            'followed',
            'created_at',
            'message'
        ]
        read_only_fields = ['id', 'follower', 'followed', 'created_at']

    def get_message(self, obj):
        """Return message about following."""
        return "You are now following this user."
