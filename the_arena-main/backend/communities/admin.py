from django.contrib import admin
from django.utils.html import format_html
from .models import League, Community, CommunityMembership, JoinRequest, CommunityInvite, CommunityJoinLink


@admin.register(League)
class LeagueAdmin(admin.ModelAdmin):
    """Admin interface for League model."""
    list_display = ['code', 'name']
    search_fields = ['name', 'code']
    ordering = ['name']


@admin.register(Community)
class CommunityAdmin(admin.ModelAdmin):
    """Admin interface for Community model."""
    list_display = ['name', 'league', 'privacy_status', 'member_count', 'created_by', 'created_at']
    list_filter = ['league', 'is_private', 'created_at']
    search_fields = ['name', 'description', 'slug']
    prepopulated_fields = {'slug': ('name',)}
    readonly_fields = ['member_count', 'created_at', 'updated_at']
    ordering = ['-member_count', 'name']
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('name', 'slug', 'description', 'logo')
        }),
        ('Association', {
            'fields': ('league', 'created_by')
        }),
        ('Privacy', {
            'fields': ('is_private',)
        }),
        ('Statistics', {
            'fields': ('member_count', 'created_at', 'updated_at')
        }),
    )
    
    def privacy_status(self, obj):
        """Display privacy status with color coding"""
        if obj.is_private:
            return format_html('<span style="color: orange;">🔒 Private</span>')
        return format_html('<span style="color: green;">🌐 Public</span>')
    privacy_status.short_description = 'Privacy'
    
    actions = ['reset_member_count']
    
    def reset_member_count(self, request, queryset):
        """Admin action to recalculate member counts"""
        for community in queryset:
            community.member_count = community.memberships.count()
            community.save()
        self.message_user(request, f"Updated member counts for {queryset.count()} communities.")
    reset_member_count.short_description = "Recalculate member counts"


@admin.register(CommunityMembership)
class CommunityMembershipAdmin(admin.ModelAdmin):
    """Admin interface for CommunityMembership model."""
    list_display = ['user', 'community', 'joined_at']
    list_filter = ['community', 'joined_at']
    search_fields = ['user__username', 'community__name']
    date_hierarchy = 'joined_at'
    readonly_fields = ['joined_at']
    ordering = ['-joined_at']


@admin.register(JoinRequest)
class JoinRequestAdmin(admin.ModelAdmin):
    """Admin interface for JoinRequest model."""
    list_display = ['user', 'community', 'status', 'created_at', 'updated_at']
    list_filter = ['status', 'community', 'created_at']
    search_fields = ['user__username', 'community__name']
    date_hierarchy = 'created_at'
    readonly_fields = ['created_at', 'updated_at']
    ordering = ['-created_at']
    
    fieldsets = (
        ('Request Information', {
            'fields': ('user', 'community', 'status')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at')
        }),
    )
    
    actions = ['approve_requests', 'reject_requests']
    
    def approve_requests(self, request, queryset):
        """Admin action to approve pending join requests"""
        from .models import CommunityMembership
        
        approved_count = 0
        for join_request in queryset.filter(status='pending'):
            # Update status
            join_request.status = 'approved'
            join_request.save()
            
            # Create membership
            CommunityMembership.objects.get_or_create(
                user=join_request.user,
                community=join_request.community
            )
            
            # Increment member count
            join_request.community.member_count += 1
            join_request.community.save(update_fields=['member_count'])
            
            approved_count += 1
        
        self.message_user(request, f"Approved {approved_count} join request(s).")
    approve_requests.short_description = "Approve selected join requests"
    
    def reject_requests(self, request, queryset):
        """Admin action to reject pending join requests"""
        updated = queryset.filter(status='pending').update(status='rejected')
        self.message_user(request, f"Rejected {updated} join request(s).")
    reject_requests.short_description = "Reject selected join requests"


@admin.register(CommunityInvite)
class CommunityInviteAdmin(admin.ModelAdmin):
    """Admin interface for CommunityInvite model."""
    list_display = ['email', 'community', 'invited_by', 'status', 'user_link', 'expires_at', 'created_at']
    list_filter = ['status', 'community', 'created_at', 'expires_at']
    search_fields = ['email', 'community__name', 'invited_by__username', 'user__username']
    date_hierarchy = 'created_at'
    readonly_fields = ['token', 'created_at', 'updated_at', 'invite_link']
    ordering = ['-created_at']
    
    fieldsets = (
        ('Invitation Details', {
            'fields': ('community', 'invited_by', 'email', 'user')
        }),
        ('Status', {
            'fields': ('status', 'expires_at')
        }),
        ('Token & Link', {
            'fields': ('token', 'invite_link'),
            'classes': ('collapse',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at')
        }),
    )
    
    def user_link(self, obj):
        """Display linked user if exists"""
        if obj.user:
            return format_html('<a href="/admin/users/user/{}/change/">{}</a>', obj.user.id, obj.user.username)
        return '-'
    user_link.short_description = 'Registered User'
    
    def invite_link(self, obj):
        """Display the full invite link"""
        link = f'/communities/invites/{obj.token}/accept/'
        return format_html('<a href="{}" target="_blank">{}</a>', link, link)
    invite_link.short_description = 'Invite Link'
    
    actions = ['mark_as_expired', 'resend_invites']
    
    def mark_as_expired(self, request, queryset):
        """Admin action to mark invites as expired"""
        updated = queryset.filter(status='pending').update(status='expired')
        self.message_user(request, f"Marked {updated} invite(s) as expired.")
    mark_as_expired.short_description = "Mark selected invites as expired"
    
    def resend_invites(self, request, queryset):
        """Admin action to resend pending invites"""
        from datetime import timedelta
        from django.utils import timezone
        
        resent_count = 0
        for invite in queryset.filter(status='pending'):
            # Extend expiration
            invite.expires_at = timezone.now() + timedelta(days=7)
            invite.save()
            resent_count += 1
        
        self.message_user(request, f"Extended expiration for {resent_count} invite(s).")
    resend_invites.short_description = "Extend expiration for selected invites"


@admin.register(CommunityJoinLink)
class CommunityJoinLinkAdmin(admin.ModelAdmin):
    """Admin interface for CommunityJoinLink model."""
    list_display = ['community', 'is_active', 'use_count', 'max_uses', 'expires_at', 'created_by', 'is_valid_status']
    list_filter = ['is_active', 'created_at', 'expires_at']
    search_fields = ['community__name', 'created_by__username', 'token']
    date_hierarchy = 'created_at'
    readonly_fields = ['token', 'use_count', 'created_at', 'updated_at', 'join_link_url']
    ordering = ['-created_at']
    
    fieldsets = (
        ('Link Details', {
            'fields': ('community', 'created_by', 'is_active')
        }),
        ('Usage Limits', {
            'fields': ('max_uses', 'use_count', 'expires_at')
        }),
        ('Token & URL', {
            'fields': ('token', 'join_link_url'),
            'classes': ('collapse',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at')
        }),
    )
    
    def is_valid_status(self, obj):
        """Display whether the link is currently valid"""
        if obj.is_valid():
            return format_html('<span style="color: green;">✓ Valid</span>')
        return format_html('<span style="color: red;">✗ Invalid</span>')
    is_valid_status.short_description = 'Status'
    
    def join_link_url(self, obj):
        """Display the full join link URL"""
        link = f'/communities/join/{obj.token}/'
        return format_html('<a href="{}" target="_blank">{}</a>', link, link)
    join_link_url.short_description = 'Join Link URL'
    
    actions = ['activate_links', 'deactivate_links', 'reset_usage']
    
    def activate_links(self, request, queryset):
        """Admin action to activate join links"""
        updated = queryset.update(is_active=True)
        self.message_user(request, f"Activated {updated} join link(s).")
    activate_links.short_description = "Activate selected join links"
    
    def deactivate_links(self, request, queryset):
        """Admin action to deactivate join links"""
        updated = queryset.update(is_active=False)
        self.message_user(request, f"Deactivated {updated} join link(s).")
    deactivate_links.short_description = "Deactivate selected join links"
    
    def reset_usage(self, request, queryset):
        """Admin action to reset usage count"""
        updated = queryset.update(use_count=0)
        self.message_user(request, f"Reset usage count for {updated} join link(s).")
    reset_usage.short_description = "Reset usage count"
