from django.contrib import admin
from django.utils.html import format_html
from .models import Page


@admin.register(Page)
class PageAdmin(admin.ModelAdmin):
    """Admin interface for Page model."""
    list_display = ['title', 'slug', 'published_status', 'updated_at']
    list_filter = ['is_published', 'created_at']
    search_fields = ['title', 'content']
    readonly_fields = ['created_at', 'updated_at']
    prepopulated_fields = {'slug': ('title',)}
    ordering = ['-updated_at']
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('title', 'slug', 'content')
        }),
        ('SEO', {
            'fields': ('meta_description',)
        }),
        ('Publishing', {
            'fields': ('is_published',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def published_status(self, obj):
        """Display published status with color coding"""
        if obj.is_published:
            return format_html('<span style="color: green;">✓ Published</span>')
        return format_html('<span style="color: orange;">✗ Draft</span>')
    published_status.short_description = 'Status'
    
    actions = ['mark_as_published', 'mark_as_unpublished']
    
    def mark_as_published(self, request, queryset):
        """Admin action to publish selected pages"""
        updated = queryset.update(is_published=True)
        self.message_user(request, f"Published {updated} page(s).")
    mark_as_published.short_description = "Publish selected pages"
    
    def mark_as_unpublished(self, request, queryset):
        """Admin action to unpublish selected pages"""
        updated = queryset.update(is_published=False)
        self.message_user(request, f"Unpublished {updated} page(s).")
    mark_as_unpublished.short_description = "Unpublish selected pages"
