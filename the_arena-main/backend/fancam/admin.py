from django.contrib import admin
from .models import FanCamContent, FanCamReaction


@admin.register(FanCamContent)
class FanCamContentAdmin(admin.ModelAdmin):
    """Admin interface for FanCamContent model."""
    list_display = ['id', 'user', 'game', 'content_type', 'created_at']
    list_filter = ['content_type', 'created_at', 'game__league']
    search_fields = ['user__username', 'caption', 'game__home_team', 'game__away_team']
    date_hierarchy = 'created_at'
    readonly_fields = ['created_at']
    ordering = ['-created_at']
    
    fieldsets = (
        ('Content Information', {
            'fields': ('user', 'game', 'content_type', 'media_file', 'caption')
        }),
        ('Metadata', {
            'fields': ('created_at',)
        }),
    )


@admin.register(FanCamReaction)
class FanCamReactionAdmin(admin.ModelAdmin):
    """Admin interface for FanCamReaction model."""
    list_display = ['id', 'user', 'content', 'reaction_type', 'created_at']
    list_filter = ['reaction_type', 'created_at']
    search_fields = ['user__username']
    date_hierarchy = 'created_at'
    readonly_fields = ['created_at']
    ordering = ['-created_at']
