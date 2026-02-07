from django.contrib import admin
from .models import Notification, NotificationTemplate


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    """Admin interface for Notification model"""
    list_display = ['id', 'user', 'notification_type', 'title', 'is_read', 'celebration_viewed', 'created_at']
    list_filter = ['notification_type', 'is_read', 'celebration_viewed', 'created_at']
    search_fields = ['user__username', 'title', 'message']
    readonly_fields = ['created_at']
    ordering = ['-created_at']
    
    fieldsets = (
        ('Notification Info', {
            'fields': ('user', 'notification_type', 'title', 'message', 'link')
        }),
        ('Status', {
            'fields': ('is_read', 'celebration_viewed', 'created_at')
        }),
    )


@admin.register(NotificationTemplate)
class NotificationTemplateAdmin(admin.ModelAdmin):
    """Admin interface for NotificationTemplate model"""
    list_display = ['template_type', 'is_active', 'updated_at']
    list_filter = ['template_type', 'is_active']
    search_fields = ['template_type', 'title_template', 'message_template']
    readonly_fields = ['created_at', 'updated_at']
    ordering = ['template_type']
    
    fieldsets = (
        ('Template Info', {
            'fields': ('template_type', 'is_active')
        }),
        ('In-App Notification Templates', {
            'fields': ('title_template', 'message_template'),
            'description': 'Use Django template syntax for variables, e.g., {{ username }}, {{ badge_name }}'
        }),
        ('Email Templates', {
            'fields': ('email_subject_template', 'email_body_template'),
            'description': 'Email templates (optional, defaults to in-app templates if empty)'
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at')
        }),
    )
