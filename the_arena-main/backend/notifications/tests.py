import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from .models import Notification
from .utils import (
    create_notification,
    create_badge_notification,
    create_gameweek_notification,
    create_comment_notification,
    create_follow_notification,
    create_engagement_notification
)
from users.models import Badge
from gamification.models import GameWeek
from content.models import Post
from communities.models import League

User = get_user_model()


@pytest.mark.django_db
class TestNotificationModel:
    """Test Notification model"""

    def test_create_notification(self):
        """Test creating a notification"""
        user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )

        notification = Notification.objects.create(
            user=user,
            notification_type='badge',
            title='Test Notification',
            message='This is a test notification',
            link='/test'
        )

        assert notification.user == user
        assert notification.notification_type == 'badge'
        assert notification.title == 'Test Notification'
        assert notification.message == 'This is a test notification'
        assert notification.link == '/test'
        assert notification.is_read is False

    def test_notification_ordering(self):
        """Test notifications are ordered by created_at descending"""
        user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )

        notification1 = Notification.objects.create(
            user=user,
            notification_type='badge',
            title='First',
            message='First notification'
        )

        notification2 = Notification.objects.create(
            user=user,
            notification_type='comment',
            title='Second',
            message='Second notification'
        )

        notifications = Notification.objects.filter(user=user)
        assert notifications[0] == notification2
        assert notifications[1] == notification1


@pytest.mark.django_db
class TestNotificationUtils:
    """Test notification utility functions"""

    def test_create_notification_util(self):
        """Test create_notification utility function"""
        user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )

        notification = create_notification(
            user=user,
            notification_type='badge',
            title='Test',
            message='Test message',
            link='/test'
        )

        assert notification.user == user
        assert notification.notification_type == 'badge'
        assert Notification.objects.filter(user=user).count() == 1

    def test_create_badge_notification(self):
        """Test creating badge notification"""
        user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )

        badge = Badge.objects.create(
            name='Bronze Expert',
            tier='bronze',
            points_required=100,
            description='Test badge'
        )

        notification = create_badge_notification(user, badge)

        assert notification.notification_type == 'badge'
        assert 'Bronze Expert' in notification.message
        assert notification.user == user

    def test_create_comment_notification(self):
        """Test creating comment notification"""
        author = User.objects.create_user(
            username='author',
            email='author@example.com',
            password='testpass123'
        )

        commenter = User.objects.create_user(
            username='commenter',
            email='commenter@example.com',
            password='testpass123'
        )

        post = Post.objects.create(
            author=author,
            post_type='text',
            content='Test post'
        )

        notification = create_comment_notification(author, commenter, post)

        assert notification.notification_type == 'comment'
        assert notification.user == author
        assert 'commenter' in notification.message

    def test_create_comment_notification_self_comment(self):
        """Test that no notification is created when user comments on own post"""
        user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )

        post = Post.objects.create(
            author=user,
            post_type='text',
            content='Test post'
        )

        notification = create_comment_notification(user, user, post)

        assert notification is None

    def test_create_follow_notification(self):
        """Test creating follow notification"""
        followed = User.objects.create_user(
            username='followed',
            email='followed@example.com',
            password='testpass123'
        )

        follower = User.objects.create_user(
            username='follower',
            email='follower@example.com',
            password='testpass123'
        )

        notification = create_follow_notification(followed, follower)

        assert notification.notification_type == 'follow'
        assert notification.user == followed
        assert 'follower' in notification.message

    def test_create_engagement_notification(self):
        """Test creating engagement notification"""
        author = User.objects.create_user(
            username='author',
            email='author@example.com',
            password='testpass123'
        )

        engager = User.objects.create_user(
            username='engager',
            email='engager@example.com',
            password='testpass123'
        )

        post = Post.objects.create(
            author=author,
            post_type='text',
            content='Test post'
        )

        notification = create_engagement_notification(author, engager, post, 'upvote')

        assert notification.notification_type == 'engagement'
        assert notification.user == author
        assert 'upvoted' in notification.message

    def test_create_engagement_notification_self_engagement(self):
        """Test that no notification is created when user engages with own post"""
        user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )

        post = Post.objects.create(
            author=user,
            post_type='text',
            content='Test post'
        )

        notification = create_engagement_notification(user, user, post, 'like')

        assert notification is None


@pytest.mark.django_db
class TestNotificationAPI:
    """Test Notification API endpoints"""

    def test_get_notifications(self):
        """Test GET /api/notifications/"""
        user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )

        # Create some notifications
        Notification.objects.create(
            user=user,
            notification_type='badge',
            title='Badge Earned',
            message='You earned a badge'
        )

        Notification.objects.create(
            user=user,
            notification_type='comment',
            title='New Comment',
            message='Someone commented on your post'
        )

        client = APIClient()
        client.force_authenticate(user=user)

        response = client.get('/api/notifications/')

        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 2

    def test_get_notifications_only_own(self):
        """Test that users only see their own notifications"""
        user1 = User.objects.create_user(
            username='user1',
            email='user1@example.com',
            password='testpass123'
        )

        user2 = User.objects.create_user(
            username='user2',
            email='user2@example.com',
            password='testpass123'
        )

        Notification.objects.create(
            user=user1,
            notification_type='badge',
            title='User 1 Notification',
            message='For user 1'
        )

        Notification.objects.create(
            user=user2,
            notification_type='badge',
            title='User 2 Notification',
            message='For user 2'
        )

        client = APIClient()
        client.force_authenticate(user=user1)

        response = client.get('/api/notifications/')

        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 1
        assert response.data[0]['title'] == 'User 1 Notification'

    def test_mark_notification_as_read(self):
        """Test PUT /api/notifications/{id}/read/"""
        user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )

        notification = Notification.objects.create(
            user=user,
            notification_type='badge',
            title='Test',
            message='Test message'
        )

        assert notification.is_read is False

        client = APIClient()
        client.force_authenticate(user=user)

        response = client.put(f'/api/notifications/{notification.id}/read/')

        assert response.status_code == status.HTTP_200_OK
        
        notification.refresh_from_db()
        assert notification.is_read is True

    def test_mark_all_notifications_as_read(self):
        """Test PUT /api/notifications/read-all/"""
        user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )

        # Create multiple unread notifications
        for i in range(3):
            Notification.objects.create(
                user=user,
                notification_type='badge',
                title=f'Notification {i}',
                message=f'Message {i}'
            )

        client = APIClient()
        client.force_authenticate(user=user)

        response = client.put('/api/notifications/read-all/')

        assert response.status_code == status.HTTP_200_OK
        assert response.data['updated_count'] == 3

        # Verify all notifications are marked as read
        unread_count = Notification.objects.filter(user=user, is_read=False).count()
        assert unread_count == 0

    def test_delete_notification(self):
        """Test DELETE /api/notifications/{id}/"""
        user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )

        notification = Notification.objects.create(
            user=user,
            notification_type='badge',
            title='Test',
            message='Test message'
        )

        client = APIClient()
        client.force_authenticate(user=user)

        response = client.delete(f'/api/notifications/{notification.id}/')

        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert Notification.objects.filter(id=notification.id).count() == 0

    def test_cannot_access_other_user_notification(self):
        """Test that users cannot access other users' notifications"""
        user1 = User.objects.create_user(
            username='user1',
            email='user1@example.com',
            password='testpass123'
        )

        user2 = User.objects.create_user(
            username='user2',
            email='user2@example.com',
            password='testpass123'
        )

        notification = Notification.objects.create(
            user=user2,
            notification_type='badge',
            title='User 2 Notification',
            message='For user 2'
        )

        client = APIClient()
        client.force_authenticate(user=user1)

        # Try to mark user2's notification as read
        response = client.put(f'/api/notifications/{notification.id}/read/')

        assert response.status_code == status.HTTP_404_NOT_FOUND

    def test_unauthenticated_access_denied(self):
        """Test that unauthenticated users cannot access notifications"""
        client = APIClient()

        response = client.get('/api/notifications/')

        assert response.status_code == status.HTTP_401_UNAUTHORIZED
