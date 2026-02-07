from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import (
    User, UserFollow, Badge, UserBadge, UserPreferences, 
    UsernameChangeHistory, EmailVerificationToken, EmailVerificationAttempt
)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    """Admin interface for User model."""
    list_display = ['username', 'email', 'is_email_verified', 'is_community_manager', 'total_cumulative_score', 'current_badge', 'username_change_count', 'onboarding_completed', 'is_staff']
    list_filter = ['is_staff', 'is_superuser', 'is_active', 'is_email_verified', 'is_community_manager', 'current_badge', 'onboarding_completed', 'theme_preference']
    search_fields = ['username', 'email', 'first_name', 'last_name']
    ordering = ['-total_cumulative_score']

    fieldsets = BaseUserAdmin.fieldsets + (
        ('Profile Information', {
            'fields': ('bio', 'profile_picture', 'optimized_profile_picture', 'theme_preference')
        }),
        ('Gamification', {
            'fields': ('total_cumulative_score', 'current_badge')
        }),
        ('Permissions & Roles', {
            'fields': ('is_community_manager',)
        }),
        ('Username Management', {
            'fields': ('last_username_change', 'username_change_count')
        }),
        ('Email Verification', {
            'fields': ('is_email_verified', 'email_verified_at')
        }),
        ('Onboarding', {
            'fields': ('onboarding_completed', 'onboarding_step')
        }),
        ('Notification Preferences', {
            'fields': (
                'notify_mini_league_member_join',
                'notify_mini_league_results',
                'notify_mini_league_rank_change',
                'notify_mini_league_admin_actions'
            ),
            'classes': ('collapse',)
        }),
    )


@admin.register(UserFollow)
class UserFollowAdmin(admin.ModelAdmin):
    """Admin interface for UserFollow model."""
    list_display = ['follower', 'followed', 'created_at']
    list_filter = ['created_at']
    search_fields = ['follower__username', 'followed__username']
    date_hierarchy = 'created_at'


@admin.register(UsernameChangeHistory)
class UsernameChangeHistoryAdmin(admin.ModelAdmin):
    """Admin interface for UsernameChangeHistory model."""
    list_display = ['user', 'old_username', 'new_username', 'changed_at', 'ip_address']
    list_filter = ['changed_at']
    search_fields = ['user__username', 'user__email', 'old_username', 'new_username']
    date_hierarchy = 'changed_at'
    readonly_fields = ['user', 'old_username', 'new_username', 'changed_at', 'ip_address']
    
    def has_add_permission(self, request):
        """Prevent manual creation of username change history."""
        return False
    
    def has_delete_permission(self, request, obj=None):
        """Prevent deletion of username change history for audit purposes."""
        return False


@admin.register(Badge)
class BadgeAdmin(admin.ModelAdmin):
    """Admin interface for Badge model."""
    list_display = ['name', 'tier', 'points_required']
    list_filter = ['tier']
    ordering = ['points_required']


@admin.register(UserBadge)
class UserBadgeAdmin(admin.ModelAdmin):
    """Admin interface for UserBadge model."""
    list_display = ['user', 'badge', 'earned_at']
    list_filter = ['badge', 'earned_at']
    search_fields = ['user__username', 'badge__name']
    date_hierarchy = 'earned_at'


@admin.register(UserPreferences)
class UserPreferencesAdmin(admin.ModelAdmin):
    """Admin interface for UserPreferences model."""
    list_display = ['user', 'get_favorite_leagues_count', 'get_favorite_teams_count', 'created_at']
    list_filter = ['created_at', 'updated_at']
    search_fields = ['user__username', 'user__email']
    filter_horizontal = ['favorite_leagues']
    date_hierarchy = 'created_at'

    def get_favorite_leagues_count(self, obj):
        """Return the count of favorite leagues."""
        return obj.favorite_leagues.count()
    get_favorite_leagues_count.short_description = 'Favorite Leagues'

    def get_favorite_teams_count(self, obj):
        """Return the count of favorite teams."""
        return len(obj.favorite_teams) if obj.favorite_teams else 0
    get_favorite_teams_count.short_description = 'Favorite Teams'



@admin.register(EmailVerificationToken)
class EmailVerificationTokenAdmin(admin.ModelAdmin):
    """Admin interface for EmailVerificationToken model."""
    list_display = ['user', 'created_at', 'expires_at', 'is_used', 'used_at', 'ip_address']
    list_filter = ['is_used', 'created_at', 'expires_at']
    search_fields = ['user__username', 'user__email', 'token_hash']
    date_hierarchy = 'created_at'
    readonly_fields = ['user', 'token_hash', 'created_at', 'expires_at', 'is_used', 'used_at', 'ip_address']
    
    def has_add_permission(self, request):
        """Prevent manual creation of verification tokens."""
        return False
    
    def has_change_permission(self, request, obj=None):
        """Prevent modification of verification tokens."""
        return False


@admin.register(EmailVerificationAttempt)
class EmailVerificationAttemptAdmin(admin.ModelAdmin):
    """Admin interface for EmailVerificationAttempt model."""
    list_display = ['email', 'attempt_type', 'success', 'created_at', 'ip_address']
    list_filter = ['attempt_type', 'success', 'created_at']
    search_fields = ['email', 'ip_address', 'error_message']
    date_hierarchy = 'created_at'
    readonly_fields = ['email', 'ip_address', 'attempt_type', 'success', 'error_message', 'created_at']
    
    def has_add_permission(self, request):
        """Prevent manual creation of verification attempts."""
        return False
    
    def has_change_permission(self, request, obj=None):
        """Prevent modification of verification attempts."""
        return False
    
    def has_delete_permission(self, request, obj=None):
        """Prevent deletion of verification attempts for audit purposes."""
        return False
