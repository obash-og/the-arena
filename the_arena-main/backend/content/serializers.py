"""
Serializers for content management.
"""
from rest_framework import serializers
from .models import Post, Comment, Hashtag, PostEngagement, SavedPost, QuotePost, ShareAction, QuotePostEngagement, QuotePostComment
from users.serializers import PublicUserSerializer
from communities.serializers import CommunitySerializer, LeagueSerializer
from core.serializers import OptimizedImageSerializer


class HashtagSerializer(serializers.ModelSerializer):
    """Serializer for Hashtag model."""
    
    class Meta:
        model = Hashtag
        fields = ['id', 'tag', 'usage_count']
        read_only_fields = ['id', 'usage_count']


class PostEngagementSerializer(serializers.ModelSerializer):
    """Serializer for PostEngagement model."""
    
    class Meta:
        model = PostEngagement
        fields = ['id', 'user', 'post', 'engagement_type', 'created_at']
        read_only_fields = ['id', 'created_at']


class CommentSerializer(serializers.ModelSerializer):
    """Serializer for Comment model with nested author data."""
    author = PublicUserSerializer(read_only=True)
    
    class Meta:
        model = Comment
        fields = ['id', 'post', 'author', 'content', 'created_at', 'updated_at']
        read_only_fields = ['id', 'post', 'author', 'created_at', 'updated_at']


class PostSerializer(serializers.ModelSerializer):
    """
    Serializer for Post model with nested author and community data.
    Includes engagement counts and user engagement status.
    """
    author = PublicUserSerializer(read_only=True)
    community = CommunitySerializer(read_only=True)
    league_tags = LeagueSerializer(many=True, read_only=True)
    hashtags = HashtagSerializer(many=True, read_only=True)
    optimized_image = OptimizedImageSerializer(read_only=True)
    comment_count = serializers.SerializerMethodField()
    upvote_count = serializers.SerializerMethodField()
    downvote_count = serializers.SerializerMethodField()
    like_count = serializers.SerializerMethodField()
    user_engagement = serializers.SerializerMethodField()
    user_has_upvoted = serializers.SerializerMethodField()
    user_has_downvoted = serializers.SerializerMethodField()
    user_has_liked = serializers.SerializerMethodField()
    user_has_saved = serializers.SerializerMethodField()
    user_has_shared = serializers.SerializerMethodField()
    is_saved = serializers.SerializerMethodField()
    is_member = serializers.SerializerMethodField()
    join_request_status = serializers.SerializerMethodField()
    
    class Meta:
        model = Post
        fields = [
            'id', 'author', 'community', 'post_type', 'content',
            'optimized_image', 'image', 'video_url', 'league_tags', 'hashtags',
            'comment_count', 'upvote_count', 'downvote_count', 'like_count',
            'share_count', 'allow_sharing', 'allow_quoting',
            'user_engagement', 'user_has_upvoted', 'user_has_downvoted', 
            'user_has_liked', 'user_has_saved', 'user_has_shared', 'is_saved', 
            'is_member', 'join_request_status',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'author', 'share_count', 'created_at', 'updated_at']
    
    def get_comment_count(self, obj):
        """Get total number of comments on the post."""
        return obj.comments.count()
    
    def get_upvote_count(self, obj):
        """Get total number of upvotes."""
        return obj.engagements.filter(engagement_type='upvote').count()
    
    def get_downvote_count(self, obj):
        """Get total number of downvotes."""
        return obj.engagements.filter(engagement_type='downvote').count()
    
    def get_like_count(self, obj):
        """Get total number of likes."""
        return obj.engagements.filter(engagement_type='like').count()
    
    def get_user_engagement(self, obj):
        """Get current user's engagement with the post."""
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return None
        
        engagements = obj.engagements.filter(user=request.user).values_list('engagement_type', flat=True)
        return list(engagements) if engagements else None
    
    def get_is_saved(self, obj):
        """Check if current user has saved this post."""
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        
        return SavedPost.objects.filter(user=request.user, post=obj).exists()
    
    def get_user_has_upvoted(self, obj):
        """Check if current user has upvoted this post."""
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        
        return obj.engagements.filter(
            user=request.user, 
            engagement_type='upvote'
        ).exists()
    
    def get_user_has_downvoted(self, obj):
        """Check if current user has downvoted this post."""
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        
        return obj.engagements.filter(
            user=request.user, 
            engagement_type='downvote'
        ).exists()
    
    def get_user_has_liked(self, obj):
        """Check if current user has liked this post."""
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        
        return obj.engagements.filter(
            user=request.user, 
            engagement_type='like'
        ).exists()
    
    def get_user_has_saved(self, obj):
        """Check if current user has saved this post (alias for is_saved)."""
        return self.get_is_saved(obj)
    
    def get_user_has_shared(self, obj):
        """Check if current user has shared this post internally."""
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        
        return ShareAction.objects.filter(
            user=request.user,
            post=obj,
            share_type='internal'
        ).exists()
    
    def get_is_member(self, obj):
        """Check if current user is a member of the post's community."""
        # Return None if post has no community
        if not obj.community:
            return None
        
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        
        # Use prefetched data if available to avoid N+1 queries
        if hasattr(obj, '_user_community_memberships'):
            return obj.community.id in obj._user_community_memberships
        
        # Fallback to direct query
        from communities.models import CommunityMembership
        return CommunityMembership.objects.filter(
            user=request.user,
            community=obj.community
        ).exists()
    
    def get_join_request_status(self, obj):
        """Get status of user's join request for the post's community if exists."""
        # Return None if post has no community or community is not private
        if not obj.community or not obj.community.is_private:
            return None
        
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return None
        
        # Use prefetched data if available to avoid N+1 queries
        if hasattr(obj, '_user_join_requests'):
            return obj._user_join_requests.get(obj.community.id)
        
        # Fallback to direct query
        from communities.models import JoinRequest
        join_request = JoinRequest.objects.filter(
            user=request.user,
            community=obj.community
        ).first()
        
        return join_request.status if join_request else None


class PostCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for post creation with validation.
    Handles text, image, and video post types.
    
    For image posts, clients should:
    1. First upload image via /api/images/upload/ endpoint
    2. Then create post with optimized_image_id
    
    Legacy image field is still supported for backward compatibility.
    """
    league_tag_codes = serializers.ListField(
        child=serializers.CharField(max_length=3),
        write_only=True,
        required=False,
        allow_empty=True
    )
    optimized_image_id = serializers.IntegerField(
        write_only=True,
        required=False,
        allow_null=True
    )
    
    class Meta:
        model = Post
        fields = [
            'id', 'community', 'post_type', 'content',
            'optimized_image_id', 'image', 'video_url', 'league_tag_codes',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def validate(self, data):
        """Validate post data based on post type."""
        post_type = data.get('post_type')
        content = data.get('content', '').strip()
        optimized_image_id = data.get('optimized_image_id')
        image = data.get('image')
        video_url = data.get('video_url')
        
        # Validate content is not empty
        if not content:
            raise serializers.ValidationError({
                'content': 'Content cannot be empty.'
            })
        
        # Validate based on post type
        if post_type == 'text':
            # Text posts don't need additional validation
            pass
        
        elif post_type == 'image':
            # Check for either optimized_image_id or legacy image field
            if not optimized_image_id and not image:
                raise serializers.ValidationError({
                    'image': 'Image is required for image posts. Please upload via /api/images/upload/ first and provide optimized_image_id, or use the legacy image field.'
                })
            
            # If using optimized_image_id, validate it exists
            if optimized_image_id:
                from core.models import OptimizedImage
                if not OptimizedImage.objects.filter(id=optimized_image_id, image_type='post').exists():
                    raise serializers.ValidationError({
                        'optimized_image_id': 'Invalid optimized image ID or image type mismatch.'
                    })
            
            # If using legacy image field, validate it
            if image:
                # Validate image file size (max 10MB)
                if image.size > 10 * 1024 * 1024:
                    raise serializers.ValidationError({
                        'image': 'Image file size cannot exceed 10MB.'
                    })
                
                # Validate image file type
                allowed_types = ['image/jpeg', 'image/png', 'image/gif']
                if hasattr(image, 'content_type') and image.content_type not in allowed_types:
                    raise serializers.ValidationError({
                        'image': 'Only JPEG, PNG, and GIF images are allowed.'
                    })
        
        elif post_type == 'video':
            if not video_url:
                raise serializers.ValidationError({
                    'video_url': 'Video URL is required for video posts.'
                })
            
            # Validate video URL is from supported platforms
            supported_domains = ['youtube.com', 'youtu.be', 'vimeo.com']
            if not any(domain in video_url.lower() for domain in supported_domains):
                raise serializers.ValidationError({
                    'video_url': 'Only YouTube and Vimeo videos are supported.'
                })
        
        else:
            raise serializers.ValidationError({
                'post_type': 'Invalid post type. Must be text, image, or video.'
            })
        
        return data
    
    def validate_content(self, value):
        """Validate content length."""
        if len(value) > 5000:
            raise serializers.ValidationError('Content cannot exceed 5000 characters.')
        return value
    
    def validate_league_tag_codes(self, value):
        """Validate league tag codes."""
        from communities.models import League
        
        valid_codes = League.objects.values_list('code', flat=True)
        invalid_codes = [code for code in value if code not in valid_codes]
        
        if invalid_codes:
            raise serializers.ValidationError(
                f"Invalid league codes: {', '.join(invalid_codes)}"
            )
        
        return value
    
    def create(self, validated_data):
        """Create post and link optimized image if provided."""
        optimized_image_id = validated_data.pop('optimized_image_id', None)
        league_tag_codes = validated_data.pop('league_tag_codes', [])
        
        # Create the post
        post = Post.objects.create(**validated_data)
        
        # Link optimized image if provided
        if optimized_image_id:
            from core.models import OptimizedImage
            try:
                optimized_image = OptimizedImage.objects.get(id=optimized_image_id)
                post.optimized_image = optimized_image
                post.save(update_fields=['optimized_image'])
            except OptimizedImage.DoesNotExist:
                pass  # Already validated, shouldn't happen
        
        # Add league tags
        if league_tag_codes:
            from communities.models import League
            leagues = League.objects.filter(code__in=league_tag_codes)
            post.league_tags.set(leagues)
        
        return post



class QuotePostSerializer(serializers.ModelSerializer):
    """
    Serializer for QuotePost model with nested original post data.
    Handles deleted original posts gracefully.
    """
    author = PublicUserSerializer(read_only=True)
    original_post = PostSerializer(read_only=True)
    comment_count = serializers.SerializerMethodField()
    upvote_count = serializers.SerializerMethodField()
    downvote_count = serializers.SerializerMethodField()
    like_count = serializers.SerializerMethodField()
    user_engagement = serializers.SerializerMethodField()
    user_has_upvoted = serializers.SerializerMethodField()
    user_has_downvoted = serializers.SerializerMethodField()
    user_has_liked = serializers.SerializerMethodField()
    
    class Meta:
        model = QuotePost
        fields = [
            'id', 'author', 'original_post', 'commentary', 
            'comment_count', 'upvote_count', 'downvote_count', 'like_count',
            'user_engagement', 'user_has_upvoted', 'user_has_downvoted', 'user_has_liked',
            'share_count', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'author', 'share_count', 'created_at', 'updated_at']
    
    def get_comment_count(self, obj):
        """Get total number of comments on the quote post."""
        return obj.comments.count()
    
    def get_upvote_count(self, obj):
        """Get total number of upvotes."""
        return obj.engagements.filter(engagement_type='upvote').count()
    
    def get_downvote_count(self, obj):
        """Get total number of downvotes."""
        return obj.engagements.filter(engagement_type='downvote').count()
    
    def get_like_count(self, obj):
        """Get total number of likes."""
        return obj.engagements.filter(engagement_type='like').count()
    
    def get_user_engagement(self, obj):
        """Get current user's engagement type (if any)."""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            engagement = obj.engagements.filter(user=request.user).first()
            return engagement.engagement_type if engagement else None
        return None
    
    def get_user_has_upvoted(self, obj):
        """Check if current user has upvoted."""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.engagements.filter(user=request.user, engagement_type='upvote').exists()
        return False
    
    def get_user_has_downvoted(self, obj):
        """Check if current user has downvoted."""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.engagements.filter(user=request.user, engagement_type='downvote').exists()
        return False
    
    def get_user_has_liked(self, obj):
        """Check if current user has liked."""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.engagements.filter(user=request.user, engagement_type='like').exists()
        return False
    
    def validate_commentary(self, value):
        """Validate commentary length (max 5000 chars)."""
        if len(value) > 5000:
            raise serializers.ValidationError('Commentary cannot exceed 5000 characters.')
        return value
    
    def to_representation(self, instance):
        """
        Handle deleted original posts gracefully by returning None
        instead of raising an error.
        """
        representation = super().to_representation(instance)
        
        # If original_post is None (deleted), set it to None in representation
        if instance.original_post is None:
            representation['original_post'] = None
        
        return representation


class QuotePostCommentSerializer(serializers.ModelSerializer):
    """Serializer for QuotePostComment model."""
    author = PublicUserSerializer(read_only=True)
    
    class Meta:
        model = QuotePostComment
        fields = ['id', 'quote_post', 'author', 'content', 'created_at', 'updated_at']
        read_only_fields = ['id', 'author', 'created_at', 'updated_at']
    
    def validate_content(self, value):
        """Validate comment content is not empty and within length limit."""
        if not value or not value.strip():
            raise serializers.ValidationError('Comment content cannot be empty.')
        if len(value) > 1000:
            raise serializers.ValidationError('Comment content cannot exceed 1000 characters.')
        return value.strip()


class ShareActionSerializer(serializers.ModelSerializer):
    """
    Serializer for ShareAction model for tracking shares.
    """
    user = PublicUserSerializer(read_only=True)
    
    class Meta:
        model = ShareAction
        fields = ['id', 'user', 'post', 'share_type', 'created_at']
        read_only_fields = ['id', 'user', 'created_at']
    
    def validate_share_type(self, value):
        """Validate share_type against allowed choices."""
        allowed_types = [choice[0] for choice in ShareAction.SHARE_TYPE_CHOICES]
        if value not in allowed_types:
            raise serializers.ValidationError(
                f"Invalid share type. Must be one of: {', '.join(allowed_types)}"
            )
        return value
