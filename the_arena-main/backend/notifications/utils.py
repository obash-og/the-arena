"""
Utility functions for creating and managing notifications.
"""
from django.core.mail import send_mail
from django.conf import settings
from django.core.files.base import ContentFile
from .models import Notification, NotificationTemplate
from users.services.email_template import EmailTemplateService
from PIL import Image, ImageDraw, ImageFont
import io
import os
import logging

logger = logging.getLogger(__name__)


def create_notification(user, notification_type, title, message, link=''):
    """
    Create a notification for a user.

    Args:
        user: User instance to receive the notification
        notification_type: Type of notification (badge, gameweek, comment, follow, engagement)
        title: Notification title
        message: Notification message
        link: Optional link to related content

    Returns:
        Notification instance
    """
    notification = Notification.objects.create(
        user=user,
        notification_type=notification_type,
        title=title,
        message=message,
        link=link
    )
    return notification


def send_templated_notification(user, template_type, context_dict, send_email=False):
    """
    Create a notification using a template with variable substitution.

    Args:
        user: User to receive the notification
        template_type: Type of template to use
        context_dict: Dictionary of variables for template rendering
        send_email: Whether to also send an email notification

    Returns:
        Notification instance or None if template not found
    """
    try:
        template = NotificationTemplate.objects.get(
            template_type=template_type,
            is_active=True
        )
    except NotificationTemplate.DoesNotExist:
        logger.error(f"NotificationTemplate '{template_type}' not found or inactive")
        return None

    # Render templates
    rendered = template.render_all(context_dict)

    # Determine notification type based on template type
    notification_type_map = {
        'badge_earned': 'badge',
        'gameweek_winner': 'badge',
        'monthly_top10': 'badge',
        'gameweek_published': 'gameweek',
        'deadline_24h': 'gameweek',
        'deadline_2h': 'gameweek',
    }
    notification_type = notification_type_map.get(template_type, 'badge')

    # Get link from context or use default
    link = context_dict.get('link', context_dict.get('profile_link', ''))

    # Create notification
    notification = Notification.objects.create(
        user=user,
        notification_type=notification_type,
        title=rendered['title'],
        message=rendered['message'],
        link=link
    )

    # Send email if requested
    if send_email and getattr(settings, 'ENABLE_EMAIL_NOTIFICATIONS', False):
        try:
            # Prepare context for email template
            email_context = {
                'username': user.username,
                'title': rendered['title'],
                'message': rendered['message'],
                'email_subject': rendered['email_subject'],
                'link': link,
            }
            
            # Render HTML and text email using template service
            html_content, text_content = EmailTemplateService.render_email(
                'generic_notification',
                email_context
            )
            
            send_mail(
                subject=rendered['email_subject'],
                message=text_content,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                html_message=html_content,
                fail_silently=False,
            )
            logger.info(f"Email notification sent to {user.email} for {template_type}")
        except Exception as e:
            logger.error(f"Failed to send email to {user.email}: {str(e)}")

    return notification


def create_badge_notification(user, badge, send_email=True):
    """
    Create a notification when a user earns a badge using template.

    Args:
        user: User who earned the badge
        badge: Badge instance that was earned
        send_email: Whether to send email notification

    Returns:
        Notification instance
    """
    context = {
        'username': user.username,
        'badge_name': badge.name,
        'badge_tier': badge.tier,
        'points_required': badge.points_required,
        'current_score': user.cumulative_score,
        'profile_link': f'/profile/{user.id}',
        'link': f'/profile/{user.id}',
    }

    return send_templated_notification(
        user=user,
        template_type='badge_earned',
        context_dict=context,
        send_email=send_email
    )


def create_gameweek_winner_notification(user, game_week, points_earned, correct_predictions, send_email=True):
    """
    Create a notification when a user wins a game week.

    Args:
        user: User who won the game week
        game_week: GameWeek instance that was won
        points_earned: Points earned in the game week
        correct_predictions: Number of correct predictions
        send_email: Whether to send email notification

    Returns:
        Notification instance
    """
    accuracy = (correct_predictions / 15 * 100) if correct_predictions else 0

    context = {
        'username': user.username,
        'week_number': game_week.week_number,
        'points_earned': points_earned,
        'correct_predictions': correct_predictions,
        'accuracy': f'{accuracy:.1f}',
        'profile_link': f'/profile/{user.id}',
        'link': f'/profile/{user.id}',
    }

    return send_templated_notification(
        user=user,
        template_type='gameweek_winner',
        context_dict=context,
        send_email=send_email
    )


def create_monthly_top10_notification(user, rank, month, points_earned, send_email=True):
    """
    Create a notification when a user achieves monthly top 10.

    Args:
        user: User who achieved top 10
        rank: Rank achieved (1-10)
        month: Date object representing the month
        points_earned: Points earned in the month
        send_email: Whether to send email notification

    Returns:
        Notification instance
    """
    context = {
        'username': user.username,
        'rank': rank,
        'month_name': month.strftime('%B %Y'),
        'points_earned': points_earned,
        'profile_link': f'/profile/{user.id}',
        'link': f'/profile/{user.id}',
    }

    return send_templated_notification(
        user=user,
        template_type='monthly_top10',
        context_dict=context,
        send_email=send_email
    )


def create_gameweek_notification(user, game_week, send_email=False):
    """
    Create a notification when a new game week is published.

    Args:
        user: User to notify
        game_week: GameWeek instance that was published
        send_email: Whether to send email notification

    Returns:
        Notification instance
    """
    context = {
        'username': user.username,
        'week_number': game_week.week_number,
        'season': game_week.season,
        'deadline': game_week.prediction_deadline.strftime('%B %d, %Y at %I:%M %p'),
        'predictions_link': '/predictions',
        'link': '/predictions',
    }

    return send_templated_notification(
        user=user,
        template_type='gameweek_published',
        context_dict=context,
        send_email=send_email
    )


def create_comment_notification(post_author, commenter, post):
    """
    Create a notification when someone comments on a user's post.

    Args:
        post_author: User who created the post
        commenter: User who commented
        post: Post instance that received the comment
    """
    # Don't notify if user comments on their own post
    if post_author.id == commenter.id:
        return None

    return create_notification(
        user=post_author,
        notification_type='comment',
        title='New Comment on Your Post',
        message=f'{commenter.username} commented on your post.',
        link=f'/posts/{post.id}'
    )


def create_quote_post_notification(post_author, quoter, post, quote_post, commentary_preview):
    """
    Create a notification when someone quotes a user's post.

    Args:
        post_author: User who created the original post
        quoter: User who quoted the post
        post: Original Post instance that was quoted
        quote_post: QuotePost instance that was created
        commentary_preview: Preview of the quoter's commentary (first 100 chars)

    Returns:
        Notification instance or None if user quotes their own post
    """
    # Don't notify if user quotes their own post
    if post_author.id == quoter.id:
        return None

    # Check if user has a quote notification preference (if it exists)
    # If the preference doesn't exist, default to sending the notification
    if hasattr(post_author, 'notify_quote_posts') and not post_author.notify_quote_posts:
        return None

    return create_notification(
        user=post_author,
        notification_type='engagement',
        title='Your Post Was Quoted',
        message=f'{quoter.username} quoted your post: "{commentary_preview}"',
        link=f'/posts/quote/{quote_post.id}'
    )


def create_follow_notification(followed_user, follower):
    """
    Create a notification when a user gains a new follower.

    Args:
        followed_user: User who was followed
        follower: User who followed
    """
    return create_notification(
        user=followed_user,
        notification_type='follow',
        title='New Follower',
        message=f'{follower.username} started following you.',
        link=f'/profile/{follower.id}'
    )


def create_engagement_notification(post_author, engager, post, engagement_type):
    """
    Create a notification when a post receives engagement (upvote, like).

    Args:
        post_author: User who created the post
        engager: User who engaged with the post
        post: Post instance that received engagement
        engagement_type: Type of engagement (upvote, like)
    """
    # Don't notify if user engages with their own post
    if post_author.id == engager.id:
        return None

    engagement_messages = {
        'upvote': f'{engager.username} upvoted your post.',
        'like': f'{engager.username} liked your post.',
    }

    message = engagement_messages.get(engagement_type, f'{engager.username} engaged with your post.')

    return create_notification(
        user=post_author,
        notification_type='engagement',
        title='Post Engagement',
        message=message,
        link=f'/posts/{post.id}'
    )


def create_deadline_reminder_notification(user, game_week, hours_remaining, predictions_submitted=0, send_email=True):
    """
    Create a deadline reminder notification.

    Args:
        user: User to notify
        game_week: GameWeek instance
        hours_remaining: Hours remaining until deadline (24 or 2)
        predictions_submitted: Number of predictions already submitted
        send_email: Whether to send email notification

    Returns:
        Notification instance
    """
    template_type = 'deadline_24h' if hours_remaining == 24 else 'deadline_2h'

    context = {
        'username': user.username,
        'week_number': game_week.week_number,
        'deadline': game_week.prediction_deadline.strftime('%B %d, %Y at %I:%M %p'),
        'predictions_submitted': predictions_submitted,
        'predictions_link': '/predictions',
        'link': '/predictions',
    }

    return send_templated_notification(
        user=user,
        template_type=template_type,
        context_dict=context,
        send_email=send_email
    )


def notify_all_users_gameweek(game_week, send_email=False):
    """
    Create game week notifications for all users.

    Args:
        game_week: GameWeek instance that was published
        send_email: Whether to send email notifications

    Returns:
        Number of notifications created
    """
    from django.contrib.auth import get_user_model
    User = get_user_model()

    users = User.objects.filter(is_active=True)
    count = 0

    for user in users:
        notification = create_gameweek_notification(user, game_week, send_email=send_email)
        if notification:
            count += 1

    return count



def generate_badge_share_image(user, badge, achievement_date=None):
    """
    Generate a shareable image for a badge achievement.

    Args:
        user: User who earned the badge
        badge: Badge instance
        achievement_date: Date when badge was earned (optional)

    Returns:
        Path to the generated image file relative to MEDIA_ROOT
    """
    # Image dimensions
    width = 1200
    height = 630  # Standard social media share image size

    # Create image with gradient background
    image = Image.new('RGB', (width, height), color='#1a1a2e')
    draw = ImageDraw.Draw(image)

    # Draw gradient background (simple two-color gradient)
    for y in range(height):
        # Gradient from dark blue to purple
        r = int(26 + (138 - 26) * (y / height))
        g = int(26 + (43 - 26) * (y / height))
        b = int(46 + (226 - 46) * (y / height))
        draw.rectangle([(0, y), (width, y + 1)], fill=(r, g, b))

    # Try to load custom fonts, fall back to default if not available
    try:
        title_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 80)
        subtitle_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 50)
        detail_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 40)
    except:
        # Fall back to default font
        title_font = ImageFont.load_default()
        subtitle_font = ImageFont.load_default()
        detail_font = ImageFont.load_default()

    # Draw badge icon/emoji (using text as placeholder for actual badge icon)
    badge_emoji_map = {
        'Bronze': '🥉',
        'Silver': '🥈',
        'Gold': '🥇',
        'Platinum': '💎',
    }
    badge_emoji = badge_emoji_map.get(badge.tier, '🏆')

    # Draw large emoji/icon in center-left
    try:
        emoji_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 200)
    except:
        emoji_font = ImageFont.load_default()

    draw.text((150, height // 2 - 100), badge_emoji, fill='white', font=emoji_font)

    # Draw "ACHIEVEMENT UNLOCKED" text
    achievement_text = "ACHIEVEMENT UNLOCKED"
    draw.text((500, 100), achievement_text, fill='#FFD700', font=detail_font)

    # Draw badge name
    badge_name = badge.name.upper()
    draw.text((500, 200), badge_name, fill='white', font=title_font)

    # Draw badge tier
    tier_text = f"{badge.tier} Badge"
    draw.text((500, 300), tier_text, fill='#B8B8B8', font=subtitle_font)

    # Draw username
    username_text = f"Earned by @{user.username}"
    draw.text((500, 400), username_text, fill='white', font=detail_font)

    # Draw points
    points_text = f"{badge.points_required} Points Required"
    draw.text((500, 470), points_text, fill='#B8B8B8', font=detail_font)

    # Draw date if provided
    if achievement_date:
        date_text = achievement_date.strftime('%B %d, %Y')
        draw.text((500, 530), date_text, fill='#888888', font=detail_font)

    # Draw "The Arena Hive" branding at bottom
    branding_text = "The Arena Hive"
    draw.text((width // 2 - 150, height - 80), branding_text, fill='white', font=subtitle_font)

    # Save image to BytesIO
    image_io = io.BytesIO()
    image.save(image_io, format='PNG', quality=95)
    image_io.seek(0)

    # Generate filename
    filename = f'badge_shares/{user.id}_{badge.id}_{badge.tier.lower()}.png'

    # Save to media storage
    from django.core.files.storage import default_storage

    # Ensure directory exists
    directory = os.path.dirname(filename)
    if directory and not default_storage.exists(directory):
        os.makedirs(os.path.join(settings.MEDIA_ROOT, directory), exist_ok=True)

    # Save file
    file_path = default_storage.save(filename, ContentFile(image_io.getvalue()))

    logger.info(f"Generated badge share image: {file_path}")

    return file_path


def get_badge_share_url(user, badge, achievement_date=None):
    """
    Get or generate the URL for a badge share image.

    Args:
        user: User who earned the badge
        badge: Badge instance
        achievement_date: Date when badge was earned (optional)

    Returns:
        Full URL to the badge share image
    """
    try:
        file_path = generate_badge_share_image(user, badge, achievement_date)
        return f"{settings.MEDIA_URL}{file_path}"
    except Exception as e:
        logger.error(f"Failed to generate badge share image: {str(e)}")
        return None


def create_mini_league_member_join_notification(league_creator, new_member, league):
    """
    Create a notification when a new member joins a mini-league.

    Args:
        league_creator: User who created the league
        new_member: User who joined the league
        league: MiniLeague instance

    Returns:
        Notification instance or None if user has disabled this notification
    """
    # Check if user has enabled this notification type
    if not league_creator.notify_mini_league_member_join:
        return None

    return create_notification(
        user=league_creator,
        notification_type='mini_league',
        title='New Member Joined Your Mini-League',
        message=f'{new_member.username} has joined your mini-league "{league.name}".',
        link=f'/mini-leagues/{league.id}'
    )


def create_mini_league_member_removed_notification(removed_member, league):
    """
    Create a notification when a member is removed from a mini-league.

    Args:
        removed_member: User who was removed
        league: MiniLeague instance

    Returns:
        Notification instance or None if user has disabled this notification
    """
    # Check if user has enabled this notification type
    if not removed_member.notify_mini_league_admin_actions:
        return None

    return create_notification(
        user=removed_member,
        notification_type='mini_league',
        title='Removed from Mini-League',
        message=f'You have been removed from the mini-league "{league.name}" by the creator.',
        link='/mini-leagues'
    )


def create_mini_league_deleted_notification(member, league_name):
    """
    Create a notification when a mini-league is deleted.

    Args:
        member: User who was a member of the league
        league_name: Name of the deleted league

    Returns:
        Notification instance or None if user has disabled this notification
    """
    # Check if user has enabled this notification type
    if not member.notify_mini_league_admin_actions:
        return None

    return create_notification(
        user=member,
        notification_type='mini_league',
        title='Mini-League Deleted',
        message=f'The mini-league "{league_name}" has been deleted by its creator.',
        link='/mini-leagues'
    )


def create_join_request_notification(community_creator, requester, community):
    """
    Create a notification when a user requests to join a private community.

    Args:
        community_creator: User who created the community
        requester: User who requested to join
        community: Community instance

    Returns:
        Notification instance
    """
    return create_notification(
        user=community_creator,
        notification_type='community',
        title='New Join Request',
        message=f'{requester.username} has requested to join your community "{community.name}".',
        link=f'/communities/{community.slug}/manage'
    )


def create_join_request_approved_notification(requester, community):
    """
    Create a notification when a join request is approved.

    Args:
        requester: User whose request was approved
        community: Community instance

    Returns:
        Notification instance
    """
    return create_notification(
        user=requester,
        notification_type='community',
        title='Join Request Approved',
        message=f'Your request to join "{community.name}" has been approved!',
        link=f'/communities/{community.slug}'
    )


def create_join_request_rejected_notification(requester, community):
    """
    Create a notification when a join request is rejected.

    Args:
        requester: User whose request was rejected
        community: Community instance

    Returns:
        Notification instance
    """
    return create_notification(
        user=requester,
        notification_type='community',
        title='Join Request Rejected',
        message=f'Your request to join "{community.name}" was not approved.',
        link=f'/communities/{community.slug}'
    )


def create_mini_league_results_notification(member, league, game_week):
    """
    Create a notification when game week results are available for a mini-league.

    Args:
        member: User who is a member of the league
        league: MiniLeague instance
        game_week: GameWeek instance that was completed

    Returns:
        Notification instance or None if user has disabled this notification
    """
    # Check if user has enabled this notification type
    if not member.notify_mini_league_results:
        return None

    return create_notification(
        user=member,
        notification_type='mini_league',
        title='Game Week Results Available',
        message=f'Game Week {game_week.week_number} results are now available for "{league.name}". Check your ranking!',
        link=f'/mini-leagues/{league.id}'
    )


def create_mini_league_rank_change_notification(member, league, old_rank, new_rank):
    """
    Create a notification when a user's rank changes significantly in a mini-league.
    Only notifies for significant changes (moved up 3+ positions or entered top 3).

    Args:
        member: User whose rank changed
        league: MiniLeague instance
        old_rank: Previous rank position
        new_rank: New rank position

    Returns:
        Notification instance or None if change not significant or user has disabled notifications
    """
    # Check if user has enabled this notification type
    if not member.notify_mini_league_rank_change:
        return None

    # Only notify for significant changes
    rank_improvement = old_rank - new_rank

    # Notify if moved up 3+ positions or entered top 3
    if rank_improvement >= 3 or (new_rank <= 3 and old_rank > 3):
        if new_rank == 1:
            message = f'🏆 You\'re now #1 in "{league.name}"! Keep up the great predictions!'
        elif new_rank <= 3:
            message = f'🎉 You moved up to #{new_rank} in "{league.name}"! You\'re in the top 3!'
        else:
            message = f'📈 You moved up {rank_improvement} positions to #{new_rank} in "{league.name}"!'

        return create_notification(
            user=member,
            notification_type='mini_league',
            title='Rank Update',
            message=message,
            link=f'/mini-leagues/{league.id}'
        )

    return None
