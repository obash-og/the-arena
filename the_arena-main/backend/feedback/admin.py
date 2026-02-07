from django.contrib import admin
from .models import Feedback


@admin.register(Feedback)
class FeedbackAdmin(admin.ModelAdmin):
    """Admin interface for Feedback model."""
    list_display = ['id', 'get_user_display', 'feedback_type', 'subject', 'email', 'phone_number', 'status', 'created_at']
    list_filter = ['feedback_type', 'status', 'created_at']
    search_fields = ['user__username', 'subject', 'message', 'email', 'phone_number']
    date_hierarchy = 'created_at'
    readonly_fields = ['created_at', 'updated_at']
    ordering = ['-created_at']
    
    def get_user_display(self, obj):
        """Display username or 'Anonymous' for null users"""
        return obj.user.username if obj.user else 'Anonymous'
    get_user_display.short_description = 'User'
    get_user_display.admin_order_field = 'user'
    
    fieldsets = (
        ('Feedback Information', {
            'fields': ('user', 'feedback_type', 'subject', 'message')
        }),
        ('Contact Information', {
            'fields': ('email', 'phone_number')
        }),
        ('Status & Response', {
            'fields': ('status', 'admin_response')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at')
        }),
    )
    
    actions = ['mark_as_in_review', 'mark_as_resolved', 'mark_as_closed']
    
    def mark_as_in_review(self, request, queryset):
        """Admin action to mark feedback as in review"""
        updated = queryset.update(status='in_review')
        self.message_user(request, f"{updated} feedback items marked as in review.")
    mark_as_in_review.short_description = "Mark as In Review"
    
    def mark_as_resolved(self, request, queryset):
        """Admin action to mark feedback as resolved"""
        updated = queryset.update(status='resolved')
        self.message_user(request, f"{updated} feedback items marked as resolved.")
    mark_as_resolved.short_description = "Mark as Resolved"
    
    def mark_as_closed(self, request, queryset):
        """Admin action to mark feedback as closed"""
        updated = queryset.update(status='closed')
        self.message_user(request, f"{updated} feedback items marked as closed.")
    mark_as_closed.short_description = "Mark as Closed"
