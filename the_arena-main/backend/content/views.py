"""
Views for content management.
"""
from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.views import APIView
from rest_framework.throttling import UserRateThrottle
from django.db.models import Q, Count
from django.utils import timezone
from django.views.decorators.cache import cache_page
from django.utils.decorators import method_decorator
from django.core.cache import cache
from django.shortcuts import render, get_object_or_404
from django.views import View
from datetime import timedelta
from .models import Post, Comment, Hashtag, PostEngagement, SavedPost, QuotePost, QuotePostEngagement, QuotePostComment
from .serializers import (
    PostSerializer, PostCreateSerializer, CommentSerializer,
    HashtagSerializer, PostEngagementSerializer, QuotePostSerializer, QuotePostCommentSerializer
)
from .utils import link_hashtags_to_post
from communities.models import League, Community
from users.models import User
from users.permissions import AllowReadOnly
from users.throttles import (
    PublicEndpointAnonThrottle,
    PublicEndpointUserThrottle,
    PublicSearchAnonThrottle,
    PublicSearchUserThrottle,
    BurstAnonThrottle,
    BurstUserThrottle
)


class PostViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Post CRUD operations.
    Supports filtering by league, network, hashtag, and community.
    """
    permission_classes = [AllowReadOnly]
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ['created_at']
    ordering = ['-created_at']

    def get_queryset(self):
        """
        Get queryset with filters applied.
        Supports filtering by:
        - league: Filter by league code(s) (comma-separated for OR)
        - network: Show posts from followed users and communities
        - hashtag: Filter by hashtag
        - community: Filter by community slug
        - author: Filter by author user ID
        - search: Search in content, author email, and hashtags

        Automatically filters out posts from private communities for non-members.
        """
        queryset = Post.objects.select_related(
            'author', 'community', 'community__league'
        ).prefetch_related(
            'league_tags', 'hashtags', 'engagements', 'comments'
        )

        # Filter posts from private communities for non-members
        # Show posts from public communities OR communities user has joined
        if self.request.user.is_authenticated:
            # Show posts with no community OR from public communities OR from communities user is a member of
            queryset = queryset.filter(
                Q(community__isnull=True) |
                Q(community__is_private=False) |
                Q(community__memberships__user=self.request.user)
            ).distinct()
        else:
            # Show only posts with no community OR from public communities for unauthenticated users
            queryset = queryset.filter(
                Q(community__isnull=True) | Q(community__is_private=False)
            )

        # Filter by league (supports comma-separated codes for OR filtering)
        league_code = self.request.query_params.get('league')
        if league_code:
            # Split comma-separated league codes for OR filtering
            league_codes = [code.strip() for code in league_code.split(',')]
            queryset = queryset.filter(
                league_tags__code__in=league_codes
            ).distinct()

        # Filter by network (followed users and communities)
        network = self.request.query_params.get('network')
        if network == 'true' and self.request.user.is_authenticated:
            # Get followed users
            followed_users = self.request.user.following.values_list(
                'followed_id', flat=True)
            # Get joined communities
            joined_communities = self.request.user.community_memberships.values_list(
                'community_id', flat=True)

            queryset = queryset.filter(
                Q(author_id__in=followed_users) | Q(
                    community_id__in=joined_communities)
            ).distinct()

        # Filter by hashtag
        hashtag = self.request.query_params.get('hashtag')
        if hashtag:
            queryset = queryset.filter(
                hashtags__tag=hashtag.lower()).distinct()

        # Filter by community
        community_slug = self.request.query_params.get('community')
        if community_slug:
            queryset = queryset.filter(community__slug=community_slug)

        # Filter by author
        author_id = self.request.query_params.get('author')
        if author_id:
            queryset = queryset.filter(author_id=author_id)

        # Filter by search query
        search_query = self.request.query_params.get('search')
        if search_query:
            queryset = queryset.filter(
                Q(content__icontains=search_query) |
                Q(author__email__icontains=search_query) |
                Q(hashtags__tag__icontains=search_query)
            ).distinct()

        return queryset

    def list(self, request, *args, **kwargs):
        """
        List posts with optimized queries for community membership and join requests.
        Annotates posts with user membership data to avoid N+1 queries.
        """
        queryset = self.filter_queryset(self.get_queryset())

        # Optimize queries for authenticated users
        if request.user.is_authenticated:
            # Get all community IDs from the queryset
            community_ids = queryset.filter(
                community__isnull=False
            ).values_list('community_id', flat=True).distinct()

            if community_ids:
                # Fetch user's memberships for these communities
                from communities.models import CommunityMembership, JoinRequest
                user_memberships = set(
                    CommunityMembership.objects.filter(
                        user=request.user,
                        community_id__in=community_ids
                    ).values_list('community_id', flat=True)
                )

                # Fetch user's join requests for these communities
                user_join_requests = dict(
                    JoinRequest.objects.filter(
                        user=request.user,
                        community_id__in=community_ids
                    ).values_list('community_id', 'status')
                )

                # Annotate each post with membership data
                for post in queryset:
                    post._user_community_memberships = user_memberships
                    post._user_join_requests = user_join_requests

        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def retrieve(self, request, *args, **kwargs):
        """
        Retrieve a single post with optimized queries for community membership.
        """
        instance = self.get_object()

        # Optimize queries for authenticated users
        if request.user.is_authenticated and instance.community:
            from communities.models import CommunityMembership, JoinRequest

            # Check membership
            user_memberships = set(
                CommunityMembership.objects.filter(
                    user=request.user,
                    community_id=instance.community.id
                ).values_list('community_id', flat=True)
            )

            # Check join request
            user_join_requests = dict(
                JoinRequest.objects.filter(
                    user=request.user,
                    community_id=instance.community.id
                ).values_list('community_id', 'status')
            )

            # Annotate post with membership data
            instance._user_community_memberships = user_memberships
            instance._user_join_requests = user_join_requests

        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    def get_serializer_class(self):
        """Return appropriate serializer based on action."""
        if self.action in ['create', 'update', 'partial_update']:
            return PostCreateSerializer
        return PostSerializer

    def create(self, request, *args, **kwargs):
        """Create post and return full post data with author information."""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Extract league tag codes
        league_tag_codes = serializer.validated_data.pop(
            'league_tag_codes', [])

        # Save post with current user as author
        post = serializer.save(author=request.user)

        # Link league tags
        if league_tag_codes:
            leagues = League.objects.filter(code__in=league_tag_codes)
            post.league_tags.set(leagues)

        # Extract and link hashtags
        link_hashtags_to_post(post)

        # Return full post data using PostSerializer
        response_serializer = PostSerializer(
            post, context={'request': request})
        headers = self.get_success_headers(response_serializer.data)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def perform_update(self, serializer):
        """Update post and re-link hashtags."""
        # Extract league tag codes
        league_tag_codes = serializer.validated_data.pop(
            'league_tag_codes', [])

        # Update post
        post = serializer.save()

        # Update league tags
        if league_tag_codes:
            leagues = League.objects.filter(code__in=league_tag_codes)
            post.league_tags.set(leagues)

        # Re-extract and link hashtags
        link_hashtags_to_post(post)

    def destroy(self, request, *args, **kwargs):
        """Delete post (only by author)."""
        post = self.get_object()

        # Check if user is the author
        if post.author != request.user:
            return Response(
                {'error': 'You can only delete your own posts.'},
                status=status.HTTP_403_FORBIDDEN
            )

        self.perform_destroy(post)
        return Response(status=status.HTTP_204_NO_CONTENT)

    def update(self, request, *args, **kwargs):
        """Update post (only by author)."""
        post = self.get_object()

        # Check if user is the author
        if post.author != request.user:
            return Response(
                {'error': 'You can only edit your own posts.'},
                status=status.HTTP_403_FORBIDDEN
            )

        return super().update(request, *args, **kwargs)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def upvote(self, request, pk=None):
        """
        Upvote a post. Toggle logic: remove upvote if already upvoted.
        """
        post = self.get_object()
        user = request.user

        # Check if user already upvoted
        existing_upvote = PostEngagement.objects.filter(
            user=user,
            post=post,
            engagement_type='upvote'
        ).first()

        if existing_upvote:
            # Remove upvote
            existing_upvote.delete()
            return Response(
                {'message': 'Upvote removed.'},
                status=status.HTTP_200_OK
            )
        else:
            # Remove any other engagement types first
            PostEngagement.objects.filter(user=user, post=post).delete()

            # Add upvote
            PostEngagement.objects.create(
                user=user,
                post=post,
                engagement_type='upvote'
            )

            # Create notification for post author
            from notifications.utils import create_engagement_notification
            create_engagement_notification(post.author, user, post, 'upvote')

            return Response(
                {'message': 'Post upvoted.'},
                status=status.HTTP_201_CREATED
            )

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def downvote(self, request, pk=None):
        """
        Downvote a post. Toggle logic: remove downvote if already downvoted.
        """
        post = self.get_object()
        user = request.user

        # Check if user already downvoted
        existing_downvote = PostEngagement.objects.filter(
            user=user,
            post=post,
            engagement_type='downvote'
        ).first()

        if existing_downvote:
            # Remove downvote
            existing_downvote.delete()
            return Response(
                {'message': 'Downvote removed.'},
                status=status.HTTP_200_OK
            )
        else:
            # Remove any other engagement types first
            PostEngagement.objects.filter(user=user, post=post).delete()

            # Add downvote
            PostEngagement.objects.create(
                user=user,
                post=post,
                engagement_type='downvote'
            )
            return Response(
                {'message': 'Post downvoted.'},
                status=status.HTTP_201_CREATED
            )

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def like(self, request, pk=None):
        """
        Like a post. Toggle logic: remove like if already liked.
        """
        post = self.get_object()
        user = request.user

        # Check if user already liked
        existing_like = PostEngagement.objects.filter(
            user=user,
            post=post,
            engagement_type='like'
        ).first()

        if existing_like:
            # Remove like
            existing_like.delete()
            return Response(
                {'message': 'Like removed.'},
                status=status.HTTP_200_OK
            )
        else:
            # Add like (don't remove other engagements for likes)
            PostEngagement.objects.create(
                user=user,
                post=post,
                engagement_type='like'
            )

            # Create notification for post author
            from notifications.utils import create_engagement_notification
            create_engagement_notification(post.author, user, post, 'like')

            return Response(
                {'message': 'Post liked.'},
                status=status.HTTP_201_CREATED
            )

    @action(detail=True, methods=['get', 'post'], permission_classes=[IsAuthenticatedOrReadOnly])
    def comments(self, request, pk=None):
        """
        Get comments for a post or add a new comment.
        GET: Retrieve all comments for the post
        POST: Add a new comment to the post
        """
        post = self.get_object()

        if request.method == 'GET':
            # Get all comments for the post
            comments = post.comments.select_related('author').all()
            serializer = CommentSerializer(comments, many=True)
            return Response(serializer.data)

        elif request.method == 'POST':
            # Add a new comment
            serializer = CommentSerializer(data=request.data)
            if serializer.is_valid():
                comment = serializer.save(author=request.user, post=post)

                # Create notification for post author
                from notifications.utils import create_comment_notification
                create_comment_notification(post.author, request.user, post)

                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post', 'delete'], permission_classes=[IsAuthenticated])
    def save(self, request, pk=None):
        """
        Save or unsave a post.
        POST: Save a post for later viewing
        DELETE: Unsave a post
        """
        post = self.get_object()
        user = request.user

        if request.method == 'POST':
            # Check if already saved
            saved_post, created = SavedPost.objects.get_or_create(
                user=user,
                post=post
            )

            if created:
                return Response(
                    {'message': 'Post saved.'},
                    status=status.HTTP_201_CREATED
                )
            else:
                return Response(
                    {'message': 'Post already saved.'},
                    status=status.HTTP_200_OK
                )

        elif request.method == 'DELETE':
            # Try to find and delete the saved post
            try:
                saved_post = SavedPost.objects.get(user=user, post=post)
                saved_post.delete()
                return Response(
                    {'message': 'Post unsaved.'},
                    status=status.HTTP_200_OK
                )
            except SavedPost.DoesNotExist:
                return Response(
                    {'message': 'Post was not saved.'},
                    status=status.HTTP_404_NOT_FOUND
                )

    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def saved(self, request):
        """
        Get all saved posts for the current user.
        """
        user = request.user
        saved_posts = SavedPost.objects.filter(
            user=user).select_related('post')

        # Get the post objects
        posts = [saved_post.post for saved_post in saved_posts]

        # Paginate the results
        page = self.paginate_queryset(posts)
        if page is not None:
            serializer = PostSerializer(
                page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)

        serializer = PostSerializer(
            posts, many=True, context={'request': request})
        return Response(serializer.data)

    @action(detail=True, methods=['post', 'delete'], permission_classes=[IsAuthenticated])
    def share(self, request, pk=None):
        """
        Share or unshare a post internally.
        POST: Share a post to user's feed
        DELETE: Unshare a post from user's feed
        """
        from .models import ShareAction
        from django.db import transaction

        post = self.get_object()
        user = request.user

        # Check if sharing is allowed for this post
        if not post.allow_sharing:
            return Response(
                {
                    'error': 'Sharing is disabled for this post',
                    'code': 'SHARING_DISABLED'
                },
                status=status.HTTP_403_FORBIDDEN
            )

        # Check if user can view the post (community membership for private posts)
        if post.community and post.community.is_private:
            from communities.models import CommunityMembership
            is_member = CommunityMembership.objects.filter(
                user=user,
                community=post.community
            ).exists()

            if not is_member:
                return Response(
                    {
                        'error': 'You must be a member of this community to share this post',
                        'code': 'PERMISSION_DENIED'
                    },
                    status=status.HTTP_403_FORBIDDEN
                )

        if request.method == 'POST':
            # Check if already shared by user
            existing_share = ShareAction.objects.filter(
                user=user,
                post=post,
                share_type='internal'
            ).first()

            if existing_share:
                return Response(
                    {
                        'error': 'You have already shared this post',
                        'code': 'ALREADY_SHARED'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Create ShareAction record and increment share_count atomically
            with transaction.atomic():
                ShareAction.objects.create(
                    user=user,
                    post=post,
                    share_type='internal'
                )

                # Increment post share_count
                post.share_count += 1
                post.save(update_fields=['share_count'])

            return Response(
                {
                    'success': True,
                    'share_count': post.share_count,
                    'message': 'Post shared to your feed'
                },
                status=status.HTTP_201_CREATED
            )

        elif request.method == 'DELETE':
            # Find and delete user's ShareAction record
            try:
                share_action = ShareAction.objects.get(
                    user=user,
                    post=post,
                    share_type='internal'
                )

                # Delete ShareAction and decrement share_count atomically
                with transaction.atomic():
                    share_action.delete()

                    # Decrement post share_count (ensure it doesn't go below 0)
                    if post.share_count > 0:
                        post.share_count -= 1
                        post.save(update_fields=['share_count'])

                return Response(
                    {
                        'success': True,
                        'share_count': post.share_count,
                        'message': 'Post removed from your feed'
                    },
                    status=status.HTTP_200_OK
                )
            except ShareAction.DoesNotExist:
                return Response(
                    {
                        'error': 'You have not shared this post',
                        'code': 'NOT_SHARED'
                    },
                    status=status.HTTP_404_NOT_FOUND
                )

    @action(detail=True, methods=['post'], url_path='share/track', permission_classes=[IsAuthenticated])
    def share_track(self, request, pk=None):
        """
        Track external share actions (twitter, facebook, linkedin, whatsapp, copy_link, native).
        Creates a ShareAction record and increments the post's share_count.
        """
        from .models import ShareAction
        from django.db import transaction

        post = self.get_object()
        user = request.user

        # Check if sharing is allowed for this post
        if not post.allow_sharing:
            return Response(
                {
                    'error': 'Sharing is disabled for this post',
                    'code': 'SHARING_DISABLED'
                },
                status=status.HTTP_403_FORBIDDEN
            )

        # Check if user can view the post (community membership for private posts)
        if post.community and post.community.is_private:
            from communities.models import CommunityMembership
            is_member = CommunityMembership.objects.filter(
                user=user,
                community=post.community
            ).exists()

            if not is_member:
                return Response(
                    {
                        'error': 'You must be a member of this community to share this post',
                        'code': 'PERMISSION_DENIED'
                    },
                    status=status.HTTP_403_FORBIDDEN
                )

        # Get share_type from request data
        share_type = request.data.get('share_type')

        # Validate share_type parameter
        if not share_type:
            return Response(
                {
                    'error': 'share_type is required',
                    'code': 'MISSING_SHARE_TYPE'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate share_type against allowed choices (excluding 'internal')
        allowed_external_types = ['twitter', 'facebook',
                                  'linkedin', 'whatsapp', 'copy_link', 'native']
        if share_type not in allowed_external_types:
            return Response(
                {
                    'error': f'Invalid share type. Must be one of: {", ".join(allowed_external_types)}',
                    'code': 'INVALID_SHARE_TYPE'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create ShareAction record and increment share_count atomically
        with transaction.atomic():
            ShareAction.objects.create(
                user=user,
                post=post,
                share_type=share_type
            )

            # Increment post share_count
            post.share_count += 1
            post.save(update_fields=['share_count'])

        return Response(
            {
                'success': True,
                'share_count': post.share_count
            },
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=['get'], url_path='og-metadata', permission_classes=[AllowReadOnly])
    def og_metadata(self, request, pk=None):
        """
        Get Open Graph metadata for a post.
        Returns metadata for rich social media previews.
        Handles private community posts by using generic descriptions.
        """
        # Get post without applying visibility filters (for social crawlers)
        # We'll return generic metadata for private posts instead of 404
        try:
            post = Post.objects.select_related(
                'author', 'community').get(pk=pk)
        except Post.DoesNotExist:
            return Response(
                {'error': 'Post not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if post is from a private community
        is_private_community = post.community and post.community.is_private

        # For private community posts, use generic metadata
        if is_private_community:
            # Use generic description
            og_description = "Join The Arena Hive to see this exclusive community content."

            # Use community logo or default image
            if post.community.logo:
                og_image = request.build_absolute_uri(post.community.logo.url)
            else:
                # Use default platform image
                og_image = request.build_absolute_uri(
                    '/static/images/arena-default-og.jpg')

            # Generic title
            og_title = f"Private Post in {post.community.name} on The Arena Hive"
        else:
            # Generate og:title with author username and platform name
            og_title = f"Post by {post.author.username} on The Arena Hive"

            # Generate og:description from post content (first 200 chars)
            content_preview = post.content[:200]
            if len(post.content) > 200:
                content_preview += '...'
            og_description = content_preview

            # Set og:image to post image or default platform image
            if post.image:
                og_image = request.build_absolute_uri(post.image.url)
            elif post.community and post.community.logo:
                og_image = request.build_absolute_uri(post.community.logo.url)
            else:
                # Use default platform image
                og_image = request.build_absolute_uri(
                    '/static/images/arena-default-og.jpg')

        # Set og:url to post detail URL
        og_url = request.build_absolute_uri(f'/posts/{post.id}')

        # Build Open Graph metadata
        metadata = {
            'og:title': og_title,
            'og:description': og_description,
            'og:image': og_image,
            'og:url': og_url,
            'og:type': 'article',
            'og:site_name': 'The Arena Hive',
            # Twitter card metadata
            'twitter:card': 'summary_large_image',
            'twitter:title': og_title,
            'twitter:description': og_description,
            'twitter:image': og_image,
        }

        # Cache the metadata for 1 hour
        cache_key = f'og_metadata:post:{post.id}'
        cache.set(cache_key, metadata, 3600)

        return Response(metadata, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticatedOrReadOnly])
    def hot_discussions(self, request):
        """
        Get hot discussions based on engagement and time decay.
        Uses a scoring algorithm that considers:
        - Upvotes, downvotes, likes, and comments
        - Time decay (posts become stale over time)
        - Posts older than 7 days are heavily penalized
        """
        import math

        # Get limit from query params (default 5)
        limit = int(request.query_params.get('limit', 5))

        # Time threshold for considering posts (14 days max)
        max_age_days = 14
        time_threshold = timezone.now() - timedelta(days=max_age_days)

        # Get posts with engagement counts
        # Filter posts from private communities for non-members
        posts_queryset = Post.objects.filter(
            created_at__gte=time_threshold
        )

        # Apply visibility filtering
        if request.user.is_authenticated:
            # Show posts with no community OR from public communities OR from communities user is a member of
            posts_queryset = posts_queryset.filter(
                Q(community__isnull=True) |
                Q(community__is_private=False) |
                Q(community__memberships__user=request.user)
            ).distinct()
        else:
            # Show only posts with no community OR from public communities for unauthenticated users
            posts_queryset = posts_queryset.filter(
                Q(community__isnull=True) | Q(community__is_private=False)
            )

        posts = posts_queryset.annotate(
            like_count=Count('engagements', filter=Q(
                engagements__engagement_type='like')),
            total_comments=Count('comments')
        ).select_related(
            'author', 'community', 'community__league'
        ).prefetch_related(
            'league_tags', 'hashtags'
        )

        # Calculate hot score for each post
        scored_posts = []
        current_time = timezone.now()

        for post in posts:
            # Calculate age in hours
            age_hours = (current_time - post.created_at).total_seconds() / 3600

            # Base engagement score
            # Comments are weighted higher for discussions
            engagement_score = (
                # Comments worth 10 points (key for discussions)
                post.total_comments * 10 +
                post.like_count * 2              # Likes worth 2 points
            )

            # Time decay factor using logarithmic decay
            # Posts lose score exponentially as they age
            # After 24 hours, score is reduced by ~50%
            # After 48 hours, score is reduced by ~75%
            # After 7 days, score is reduced by ~95%
            if age_hours < 2:
                # Very recent posts get a boost
                time_decay = 1.0
            else:
                # Logarithmic decay: score decreases as log(age) increases
                # Using base 2 for half-life of ~24 hours
                time_decay = 1.0 / (1 + math.log2(age_hours / 2))

            # Apply additional penalty for posts older than 3 days
            if age_hours > 72:  # 3 days
                days_old = age_hours / 24
                # Reduce by ~10% per day after 3 days
                age_penalty = max(0.1, 1.0 - ((days_old - 3) / 7))
                time_decay *= age_penalty

            # Add a small base score for recency to ensure all posts have some score
            # This ensures posts with no engagement can still appear, prioritizing newer ones
            recency_bonus = max(0.1, 1.0 - (age_hours / (max_age_days * 24)))

            # Calculate final hot score
            # Engagement score is primary, but recency bonus ensures all posts are considered
            hot_score = (engagement_score * time_decay) + recency_bonus

            scored_posts.append({
                'post': post,
                'hot_score': hot_score,
                'engagement_score': engagement_score,
                'time_decay': time_decay,
                'age_hours': age_hours
            })

        # Sort by hot score descending
        scored_posts.sort(key=lambda x: x['hot_score'], reverse=True)

        # Get top N posts
        top_posts = [item['post'] for item in scored_posts[:limit]]

        # Serialize and return
        serializer = PostSerializer(
            top_posts, many=True, context={'request': request})

        return Response({
            'results': serializer.data,
            'count': len(top_posts),
            'algorithm': {
                'description': 'Engagement score with time decay',
                'weights': {
                    'comment': 10,
                    'like': 2
                },
                'time_decay': 'Logarithmic decay with 24h half-life',
                'max_age_days': max_age_days
            }
        })


class CommentViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Comment update and delete operations.
    """
    queryset = Comment.objects.select_related('author', 'post').all()
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated]

    def update(self, request, *args, **kwargs):
        """Update comment (only by author)."""
        comment = self.get_object()

        # Check if user is the author
        if comment.author != request.user:
            return Response(
                {'error': 'You can only edit your own comments.'},
                status=status.HTTP_403_FORBIDDEN
            )

        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        """Delete comment (only by author)."""
        comment = self.get_object()

        # Check if user is the author
        if comment.author != request.user:
            return Response(
                {'error': 'You can only delete your own comments.'},
                status=status.HTTP_403_FORBIDDEN
            )

        self.perform_destroy(comment)
        return Response(status=status.HTTP_204_NO_CONTENT)


class HashtagViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for Hashtag operations.
    Provides trending hashtags grouped by league.
    """
    queryset = Hashtag.objects.all()
    serializer_class = HashtagSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    @action(detail=False, methods=['get'])
    def trending(self, request):
        """
        Get trending hashtags grouped by league.
        Returns top hashtags based on recent usage.
        """
        from django.utils import timezone
        from datetime import timedelta
        from django.db.models import Count, Q

        # Get hashtags from posts in the last 7 days
        seven_days_ago = timezone.now() - timedelta(days=7)

        # Get all leagues
        leagues = League.objects.all()

        trending_data = {}

        for league in leagues:
            # Get hashtags from posts tagged with this league
            hashtags = Hashtag.objects.filter(
                posts__league_tags=league,
                posts__created_at__gte=seven_days_ago
            ).annotate(
                recent_usage=Count('posts', filter=Q(
                    posts__created_at__gte=seven_days_ago))
            ).filter(
                recent_usage__gt=0
            ).order_by('-recent_usage')[:10]

            trending_data[league.code] = HashtagSerializer(
                hashtags, many=True).data

        # Also get global trending (not league-specific)
        global_trending = Hashtag.objects.filter(
            posts__created_at__gte=seven_days_ago
        ).annotate(
            recent_usage=Count('posts', filter=Q(
                posts__created_at__gte=seven_days_ago))
        ).filter(
            recent_usage__gt=0
        ).order_by('-recent_usage')[:20]

        trending_data['global'] = HashtagSerializer(
            global_trending, many=True).data

        return Response(trending_data)


class SearchSuggestionsThrottle(UserRateThrottle):
    """
    Custom throttle for search suggestions endpoint.
    Limits to 10 requests per second per user.
    """
    rate = '10/second'


class SearchSuggestionsView(APIView):
    """
    API endpoint for search suggestions.
    GET /api/search/suggestions/?q=query&limit=5

    Returns categorized search suggestions for:
    - Posts (by title/content)
    - Users (by username/email)
    - Communities (by name)
    - Hashtags (by tag)

    Implements caching for common queries and rate limiting.
    For unauthenticated users, filters results to public content only.
    """
    permission_classes = [AllowReadOnly]

    def get(self, request):
        """
        Get search suggestions based on query parameter.

        Query Parameters:
        - q: Search query string (required)
        - limit: Maximum results per category (optional, default: 5)

        Returns:
        {
            "posts": [...],
            "users": [...],
            "communities": [...],
            "hashtags": [...]
        }
        """
        query = request.query_params.get('q', '').strip()

        # Validate query
        if not query:
            return Response({
                'posts': [],
                'users': [],
                'communities': [],
                'hashtags': []
            }, status=status.HTTP_200_OK)

        # Get limit parameter (default 5, max 10)
        try:
            limit = int(request.query_params.get('limit', 5))
            limit = min(max(limit, 1), 10)  # Clamp between 1 and 10
        except (ValueError, TypeError):
            limit = 5

        # Generate cache key
        cache_key = f'search_suggestions:{query.lower()}:{limit}'

        # Try to get from cache
        cached_results = cache.get(cache_key)
        if cached_results:
            return Response(cached_results, status=status.HTTP_200_OK)

        # Search posts by content (preview first 100 chars)
        posts = Post.objects.filter(
            Q(content__icontains=query)
        ).select_related('author').order_by('-created_at')[:limit]

        posts_data = [
            {
                'id': post.id,
                'title': post.content[:100] + ('...' if len(post.content) > 100 else ''),
                'author': post.author.username,
                'preview': post.content[:150] + ('...' if len(post.content) > 150 else ''),
                'created_at': post.created_at.isoformat()
            }
            for post in posts
        ]

        # Search users by username or email
        users = User.objects.filter(
            Q(username__icontains=query) | Q(email__icontains=query)
        ).order_by('-total_cumulative_score')[:limit]

        users_data = [
            {
                'id': user.id,
                'username': user.username,
                'avatar': request.build_absolute_uri(user.profile_picture.url) if user.profile_picture else None,
                'badge': user.current_badge
            }
            for user in users
        ]

        # Search communities by name
        # Filter private communities for non-members
        communities_queryset = Community.objects.filter(
            name__icontains=query
        ).select_related('league')

        # Apply visibility filtering
        if request.user.is_authenticated:
            # Show public communities OR private communities where user is a member
            communities_queryset = communities_queryset.filter(
                Q(is_private=False) | Q(memberships__user=request.user)
            ).distinct()
        else:
            # Show only public communities for unauthenticated users
            communities_queryset = communities_queryset.filter(
                is_private=False)

        communities = communities_queryset.order_by('-member_count')[:limit]

        communities_data = [
            {
                'id': community.id,
                'name': community.name,
                'slug': community.slug,
                'member_count': community.member_count
            }
            for community in communities
        ]

        # Search hashtags by tag
        hashtags = Hashtag.objects.filter(
            tag__icontains=query
        ).order_by('-usage_count')[:limit]

        hashtags_data = [
            {
                'tag': hashtag.tag,
                'post_count': hashtag.usage_count
            }
            for hashtag in hashtags
        ]

        # Build response
        results = {
            'posts': posts_data,
            'users': users_data,
            'communities': communities_data,
            'hashtags': hashtags_data
        }

        # Cache results for 5 minutes
        cache.set(cache_key, results, 300)

        return Response(results, status=status.HTTP_200_OK)


class QuotePostViewSet(viewsets.ModelViewSet):
    """
    ViewSet for QuotePost CRUD operations.
    Supports creating quote posts with commentary and listing quote posts.
    """
    serializer_class = QuotePostSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ['created_at']
    ordering = ['-created_at']

    def get_queryset(self):
        """
        Get queryset with filters applied.
        Supports filtering by:
        - original_post_id: Filter by original post ID
        - author_id: Filter by author user ID
        """
        queryset = QuotePost.objects.select_related(
            'author', 'original_post', 'original_post__author', 'original_post__community'
        ).prefetch_related(
            'original_post__league_tags', 'original_post__hashtags'
        )

        # Filter by original post
        original_post_id = self.request.query_params.get('original_post_id')
        if original_post_id:
            queryset = queryset.filter(original_post_id=original_post_id)

        # Filter by author
        author_id = self.request.query_params.get('author_id')
        if author_id:
            queryset = queryset.filter(author_id=author_id)

        return queryset

    def create(self, request, *args, **kwargs):
        """
        Create a quote post with commentary.
        Validates original_post_id exists and commentary length.
        Creates notification for original post author.
        """
        # Get original_post_id from request data
        original_post_id = request.data.get('original_post_id')
        commentary = request.data.get('commentary', '').strip()

        # Validate original_post_id exists
        if not original_post_id:
            return Response(
                {'error': 'original_post_id is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate original post exists
        try:
            original_post = Post.objects.get(id=original_post_id)
        except Post.DoesNotExist:
            return Response(
                {'error': 'Original post not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if quoting is allowed for this post
        if not original_post.allow_quoting:
            return Response(
                {'error': 'Quoting is disabled for this post.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Validate commentary is not empty
        if not commentary:
            return Response(
                {'error': 'Commentary cannot be empty.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate commentary length (max 5000 chars)
        if len(commentary) > 5000:
            return Response(
                {'error': 'Commentary cannot exceed 5000 characters.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create QuotePost record
        quote_post = QuotePost.objects.create(
            author=request.user,
            original_post=original_post,
            commentary=commentary
        )

        # Create notification for original post author
        from notifications.utils import create_quote_post_notification
        # Get commentary preview (first 100 chars)
        commentary_preview = commentary[:100] + \
            ('...' if len(commentary) > 100 else '')
        create_quote_post_notification(
            post_author=original_post.author,
            quoter=request.user,
            post=original_post,
            quote_post=quote_post,
            commentary_preview=commentary_preview
        )

        # Return created quote post data
        serializer = self.get_serializer(quote_post)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def destroy(self, request, *args, **kwargs):
        """Delete quote post (only by author)."""
        quote_post = self.get_object()

        # Check if user is the author
        if quote_post.author != request.user:
            return Response(
                {'error': 'You can only delete your own quote posts.'},
                status=status.HTTP_403_FORBIDDEN
            )

        self.perform_destroy(quote_post)
        return Response(status=status.HTTP_204_NO_CONTENT)

    def update(self, request, *args, **kwargs):
        """Update quote post (only by author)."""
        quote_post = self.get_object()

        # Check if user is the author
        if quote_post.author != request.user:
            return Response(
                {'error': 'You can only edit your own quote posts.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Validate commentary length if provided
        commentary = request.data.get('commentary')
        if commentary and len(commentary) > 5000:
            return Response(
                {'error': 'Commentary cannot exceed 5000 characters.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        return super().update(request, *args, **kwargs)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def upvote(self, request, pk=None):
        """Upvote a quote post (toggle on/off)."""
        quote_post = self.get_object()
        user = request.user

        # Check if user already upvoted
        existing_upvote = QuotePostEngagement.objects.filter(
            user=user,
            quote_post=quote_post,
            engagement_type='upvote'
        ).first()

        if existing_upvote:
            # Remove upvote (toggle off)
            existing_upvote.delete()
            return Response({'message': 'Upvote removed'}, status=status.HTTP_200_OK)
        else:
            # Remove any other engagement types first
            QuotePostEngagement.objects.filter(
                user=user, quote_post=quote_post).delete()

            # Add upvote
            QuotePostEngagement.objects.create(
                user=user,
                quote_post=quote_post,
                engagement_type='upvote'
            )
            return Response({'message': 'Quote post upvoted'}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def downvote(self, request, pk=None):
        """Downvote a quote post (toggle on/off)."""
        quote_post = self.get_object()
        user = request.user

        # Check if user already downvoted
        existing_downvote = QuotePostEngagement.objects.filter(
            user=user,
            quote_post=quote_post,
            engagement_type='downvote'
        ).first()

        if existing_downvote:
            # Remove downvote (toggle off)
            existing_downvote.delete()
            return Response({'message': 'Downvote removed'}, status=status.HTTP_200_OK)
        else:
            # Remove any other engagement types first
            QuotePostEngagement.objects.filter(
                user=user, quote_post=quote_post).delete()

            # Add downvote
            QuotePostEngagement.objects.create(
                user=user,
                quote_post=quote_post,
                engagement_type='downvote'
            )
            return Response({'message': 'Quote post downvoted'}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def like(self, request, pk=None):
        """Like a quote post (toggle on/off)."""
        quote_post = self.get_object()
        user = request.user

        # Check if user already liked
        existing_like = QuotePostEngagement.objects.filter(
            user=user,
            quote_post=quote_post,
            engagement_type='like'
        ).first()

        if existing_like:
            # Remove like (toggle off)
            existing_like.delete()
            return Response({'message': 'Like removed'}, status=status.HTTP_200_OK)
        else:
            # Add like (don't remove other engagements for likes)
            QuotePostEngagement.objects.create(
                user=user,
                quote_post=quote_post,
                engagement_type='like'
            )
            return Response({'message': 'Quote post liked'}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'], permission_classes=[])
    def comments(self, request, pk=None):
        """Get all comments for a quote post."""
        quote_post = self.get_object()
        comments = quote_post.comments.select_related(
            'author').order_by('created_at')
        serializer = QuotePostCommentSerializer(
            comments, many=True, context={'request': request})
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def add_comment(self, request, pk=None):
        """Add a comment to a quote post."""
        quote_post = self.get_object()

        # Create a mutable copy of request data and add quote_post
        data = request.data.copy()
        data['quote_post'] = quote_post.id

        serializer = QuotePostCommentSerializer(
            data=data, context={'request': request})
        serializer.is_valid(raise_exception=True)

        comment = serializer.save(author=request.user)

        return Response(
            QuotePostCommentSerializer(
                comment, context={'request': request}).data,
            status=status.HTTP_201_CREATED
        )


class PostDetailView(View):
    """
    Server-side rendered view for post detail pages.
    Renders Open Graph meta tags for social media crawlers.
    Redirects to frontend for regular users.
    """

    @method_decorator(cache_page(3600))  # Cache for 1 hour
    def get(self, request, pk):
        """
        Render post detail page with Open Graph meta tags.
        """
        # Get the post
        post = get_object_or_404(
            Post.objects.select_related('author', 'community'), pk=pk)

        # Check if post is from a private community
        is_private_community = post.community and post.community.is_private

        # For private community posts, use generic metadata
        if is_private_community:
            # Use generic description
            og_description = "Join The Arena Hive to see this exclusive community content."

            # Use community logo or default image
            if post.community.logo:
                og_image = request.build_absolute_uri(post.community.logo.url)
            else:
                # Use default platform image
                og_image = request.build_absolute_uri(
                    '/static/images/arena-default-og.jpg')

            # Generic title
            og_title = f"Private Post in {post.community.name} on The Arena Hive"
        else:
            # Generate og:title with author username and platform name
            og_title = f"Post by {post.author.username} on The Arena Hive"

            # Generate og:description from post content (first 200 chars)
            content_preview = post.content[:200]
            if len(post.content) > 200:
                content_preview += '...'
            og_description = content_preview

            # Set og:image to post image or default platform image
            if post.image:
                og_image = request.build_absolute_uri(post.image.url)
            elif post.community and post.community.logo:
                og_image = request.build_absolute_uri(post.community.logo.url)
            else:
                # Use default platform image
                og_image = request.build_absolute_uri(
                    '/static/images/arena-default-og.jpg')

        # Set og:url to post detail URL
        og_url = request.build_absolute_uri(f'/posts/{post.id}')

        # Frontend URL for redirect
        frontend_url = f'/posts/{post.id}'

        # Build context for template
        context = {
            'og_title': og_title,
            'og_description': og_description,
            'og_image': og_image,
            'og_url': og_url,
            'frontend_url': frontend_url,
        }

        return render(request, 'content/post_detail.html', context)
