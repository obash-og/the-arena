from django.contrib import admin
from .models import Post, Comment, Hashtag, PostEngagement, SavedPost, QuotePost, QuotePostEngagement, QuotePostComment


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    """Admin interface for Post model."""
    list_display = ['id', 'author', 'post_type', 'community', 'engagement_count', 'created_at']
    list_filter = ['post_type', 'created_at', 'community', 'league_tags']
    search_fields = ['content', 'author__username', 'author__email']
    date_hierarchy = 'created_at'
    readonly_fields = ['created_at', 'updated_at', 'engagement_count', 'comment_count']
    filter_horizontal = ['league_tags', 'hashtags']
    ordering = ['-created_at']
    
    fieldsets = (
        ('Author & Community', {
            'fields': ('author', 'community')
        }),
        ('Content', {
            'fields': ('post_type', 'content', 'image', 'video_url')
        }),
        ('Tags', {
            'fields': ('league_tags', 'hashtags')
        }),
        ('Statistics', {
            'fields': ('engagement_count', 'comment_count', 'created_at', 'updated_at')
        }),
    )
    
    def engagement_count(self, obj):
        """Display total engagement count"""
        return obj.engagements.count()
    engagement_count.short_description = 'Engagements'
    
    def comment_count(self, obj):
        """Display comment count"""
        return obj.comments.count()
    comment_count.short_description = 'Comments'


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    """Admin interface for Comment model."""
    list_display = ['id', 'author', 'post', 'content_preview', 'created_at']
    list_filter = ['created_at']
    search_fields = ['content', 'author__username', 'post__content']
    date_hierarchy = 'created_at'
    readonly_fields = ['created_at', 'updated_at']
    ordering = ['-created_at']
    
    def content_preview(self, obj):
        """Display first 50 characters of comment"""
        return obj.content[:50] + '...' if len(obj.content) > 50 else obj.content
    content_preview.short_description = 'Content'


@admin.register(Hashtag)
class HashtagAdmin(admin.ModelAdmin):
    """Admin interface for Hashtag model."""
    list_display = ['id', 'tag', 'usage_count', 'post_count', 'created_at']
    search_fields = ['tag']
    readonly_fields = ['usage_count', 'created_at', 'updated_at', 'post_count']
    ordering = ['-usage_count', 'tag']
    
    actions = ['recalculate_usage_count']
    
    def post_count(self, obj):
        """Display number of posts using this hashtag"""
        return obj.posts.count()
    post_count.short_description = 'Posts'
    
    def recalculate_usage_count(self, request, queryset):
        """Admin action to recalculate usage counts"""
        for hashtag in queryset:
            hashtag.usage_count = hashtag.posts.count()
            hashtag.save()
        self.message_user(request, f"Updated usage counts for {queryset.count()} hashtags.")
    recalculate_usage_count.short_description = "Recalculate usage counts"


@admin.register(PostEngagement)
class PostEngagementAdmin(admin.ModelAdmin):
    """Admin interface for PostEngagement model."""
    list_display = ['id', 'user', 'post', 'engagement_type', 'created_at']
    list_filter = ['engagement_type', 'created_at']
    search_fields = ['user__username']
    readonly_fields = ['created_at']


@admin.register(SavedPost)
class SavedPostAdmin(admin.ModelAdmin):
    """Admin interface for SavedPost model."""
    list_display = ['id', 'user', 'post', 'saved_at']
    list_filter = ['saved_at']
    search_fields = ['user__username']
    readonly_fields = ['saved_at']


@admin.register(QuotePost)
class QuotePostAdmin(admin.ModelAdmin):
    """Admin interface for QuotePost model."""
    list_display = ['id', 'author', 'original_post', 'created_at', 'engagement_count', 'comment_count']
    list_filter = ['created_at']
    search_fields = ['author__username', 'commentary']
    readonly_fields = ['created_at', 'updated_at', 'engagement_count', 'comment_count']
    date_hierarchy = 'created_at'
    
    def engagement_count(self, obj):
        """Display engagement count"""
        return obj.engagements.count()
    engagement_count.short_description = 'Engagements'
    
    def comment_count(self, obj):
        """Display comment count"""
        return obj.comments.count()
    comment_count.short_description = 'Comments'


@admin.register(QuotePostEngagement)
class QuotePostEngagementAdmin(admin.ModelAdmin):
    """Admin interface for QuotePostEngagement model."""
    list_display = ['id', 'user', 'quote_post', 'engagement_type', 'created_at']
    list_filter = ['engagement_type', 'created_at']
    search_fields = ['user__username']
    readonly_fields = ['created_at']


@admin.register(QuotePostComment)
class QuotePostCommentAdmin(admin.ModelAdmin):
    """Admin interface for QuotePostComment model."""
    list_display = ['id', 'author', 'quote_post', 'content_preview', 'created_at']
    list_filter = ['created_at']
    search_fields = ['author__username', 'content']
    readonly_fields = ['created_at', 'updated_at']
    
    def content_preview(self, obj):
        """Display first 50 characters of content"""
        return obj.content[:50] + '...' if len(obj.content) > 50 else obj.content
    content_preview.short_description = 'Content'
