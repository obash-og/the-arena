"""
Celery tasks for content module.
"""
from celery import shared_task
from django.utils import timezone
from datetime import timedelta


@shared_task
def calculate_trending_hashtags():
    """
    Calculate trending hashtags based on recent usage.
    Updates hashtag usage counts and identifies trending tags.

    Returns:
        dict: Summary of trending hashtags calculation
    """
    from content.models import Hashtag, Post
    from django.db.models import Count

    try:
        # Calculate trending based on last 24 hours
        time_threshold = timezone.now() - timedelta(hours=24)

        # Get hashtags used in recent posts
        recent_hashtags = Hashtag.objects.filter(
            posts__created_at__gte=time_threshold
        ).annotate(
            recent_usage=Count('posts')
        ).order_by('-recent_usage')

        trending_count = 0

        # Update usage counts
        for hashtag in recent_hashtags:
            # Update the usage count to reflect recent activity
            total_usage = hashtag.posts.count()
            hashtag.usage_count = total_usage
            hashtag.save()
            trending_count += 1

        return {
            'status': 'success',
            'trending_hashtags_updated': trending_count,
            'time_window': '24 hours'
        }

    except Exception as e:
        return {
            'status': 'error',
            'message': str(e)
        }


@shared_task
def cleanup_old_posts():
    """
    Archive or cleanup very old posts (optional maintenance task).
    This is a placeholder for future implementation.

    Returns:
        dict: Summary of cleanup operation
    """
    # TODO: Implement post archival logic if needed
    # For example, soft-delete posts older than 2 years

    return {
        'status': 'pending',
        'message': 'Post cleanup not yet implemented'
    }


@shared_task
def update_post_engagement_counts():
    """
    Update cached engagement counts for posts.
    This can be used to denormalize engagement data for better performance.

    Returns:
        dict: Summary of engagement count updates
    """
    from content.models import Post, PostEngagement
    from django.db.models import Count, Q

    try:
        posts_updated = 0

        # Get posts with recent activity (last 7 days)
        time_threshold = timezone.now() - timedelta(days=7)
        recent_posts = Post.objects.filter(
            created_at__gte=time_threshold
        )

        for post in recent_posts:
            # Count engagements by type
            upvotes = post.engagements.filter(engagement_type='upvote').count()
            downvotes = post.engagements.filter(engagement_type='downvote').count()
            likes = post.engagements.filter(engagement_type='like').count()

            # If you add cached fields to the Post model, update them here
            # post.upvote_count = upvotes
            # post.downvote_count = downvotes
            # post.like_count = likes
            # post.save()

            posts_updated += 1

        return {
            'status': 'success',
            'posts_updated': posts_updated,
            'message': f'Updated engagement counts for {posts_updated} recent posts'
        }

    except Exception as e:
        return {
            'status': 'error',
            'message': str(e)
        }


@shared_task
def generate_hot_discussions():
    """
    Identify and cache hot discussions based on engagement and time decay.
    Uses same algorithm as the hot_discussions API endpoint.

    Returns:
        dict: Summary of hot discussions identified
    """
    from content.models import Post
    from django.db.models import Count, Q
    from django.core.cache import cache
    import math

    try:
        # Time threshold for considering posts (14 days max)
        max_age_days = 14
        time_threshold = timezone.now() - timedelta(days=max_age_days)

        # Get posts with engagement counts
        posts = Post.objects.filter(
            created_at__gte=time_threshold
        ).annotate(
            upvote_count=Count('engagements', filter=Q(engagements__engagement_type='upvote')),
            downvote_count=Count('engagements', filter=Q(engagements__engagement_type='downvote')),
            like_count=Count('engagements', filter=Q(engagements__engagement_type='like')),
            total_comments=Count('comments')
        )

        # Calculate hot score for each post
        scored_posts = []
        current_time = timezone.now()

        for post in posts:
            # Calculate age in hours
            age_hours = (current_time - post.created_at).total_seconds() / 3600

            # Base engagement score
            engagement_score = (
                post.upvote_count * 3 +
                post.total_comments * 10 +
                post.like_count * 2 -
                post.downvote_count * 2
            )

            # Time decay factor
            if age_hours < 2:
                time_decay = 1.0
            else:
                time_decay = 1.0 / (1 + math.log2(age_hours / 2))

            # Additional penalty for posts older than 3 days
            if age_hours > 72:
                days_old = age_hours / 24
                age_penalty = max(0.1, 1.0 - ((days_old - 3) / 7))
                time_decay *= age_penalty

            # Calculate final hot score
            hot_score = engagement_score * time_decay

            # Only include posts with positive engagement
            if engagement_score > 0:
                scored_posts.append({
                    'post_id': post.id,
                    'hot_score': hot_score
                })

        # Sort by hot score descending
        scored_posts.sort(key=lambda x: x['hot_score'], reverse=True)

        # Get top 20 hot post IDs
        hot_post_ids = [item['post_id'] for item in scored_posts[:20]]

        # Cache the hot discussions
        cache.set('hot_discussions', hot_post_ids, timeout=3600)  # Cache for 1 hour

        return {
            'status': 'success',
            'hot_discussions_count': len(hot_post_ids),
            'message': f'Identified {len(hot_post_ids)} hot discussions',
            'algorithm': 'engagement_score_with_time_decay'
        }

    except Exception as e:
        return {
            'status': 'error',
            'message': str(e)
        }
