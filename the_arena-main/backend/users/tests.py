import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from .models import Badge, UserFollow

User = get_user_model()


@pytest.fixture
def api_client():
    """Fixture to provide API client."""
    return APIClient()


@pytest.fixture
def test_user(db):
    """Fixture to create a test user."""
    user = User.objects.create_user(
        email='test@example.com',
        password='TestPass123!'
    )
    # Mark user as email verified for backward compatibility with existing tests
    user.is_email_verified = True
    user.save()
    return user


@pytest.fixture
def authenticated_client(api_client, test_user):
    """Fixture to provide authenticated API client."""
    api_client.force_authenticate(user=test_user)
    return api_client


@pytest.mark.django_db
class TestUserRegistration:
    """Test cases for user registration."""

    def test_register_with_valid_data(self, api_client):
        """Test user registration with valid data."""
        url = reverse('users:register')
        data = {
            'username': 'newuser',
            'email': 'newuser@example.com',
            'password': 'SecurePass123!',
            'password_confirm': 'SecurePass123!'
        }

        response = api_client.post(url, data, format='json')

        assert response.status_code == status.HTTP_201_CREATED
        assert 'user' in response.data
        assert 'tokens' in response.data
        assert response.data['user']['username'] == 'newuser'
        assert User.objects.filter(username='newuser').exists()

    def test_register_with_duplicate_username(self, api_client, test_user):
        """Test registration with duplicate username."""
        url = reverse('users:register')
        data = {
            'username': 'testuser',  # Already exists
            'email': 'another@example.com',
            'password': 'SecurePass123!',
            'password_confirm': 'SecurePass123!'
        }

        response = api_client.post(url, data, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_with_duplicate_email(self, api_client, test_user):
        """Test registration with duplicate email."""
        url = reverse('users:register')
        data = {
            'username': 'anotheruser',
            'email': 'test@example.com',  # Already exists
            'password': 'SecurePass123!',
            'password_confirm': 'SecurePass123!'
        }

        response = api_client.post(url, data, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_with_weak_password(self, api_client):
        """Test registration with weak password."""
        url = reverse('users:register')
        data = {
            'username': 'newuser',
            'email': 'newuser@example.com',
            'password': '123',  # Too short
            'password_confirm': '123'
        }

        response = api_client.post(url, data, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_with_mismatched_passwords(self, api_client):
        """Test registration with mismatched passwords."""
        url = reverse('users:register')
        data = {
            'username': 'newuser',
            'email': 'newuser@example.com',
            'password': 'SecurePass123!',
            'password_confirm': 'DifferentPass123!'
        }

        response = api_client.post(url, data, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_with_invalid_username(self, api_client):
        """Test registration with invalid username format."""
        url = reverse('users:register')
        data = {
            'username': 'ab',  # Too short
            'email': 'newuser@example.com',
            'password': 'SecurePass123!',
            'password_confirm': 'SecurePass123!'
        }

        response = api_client.post(url, data, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
class TestUserLogin:
    """Test cases for user login."""

    def test_login_with_valid_credentials(self, api_client, test_user):
        """Test login with valid email and password."""
        url = reverse('users:login')
        data = {
            'email': 'test@example.com',
            'password': 'TestPass123!'
        }

        response = api_client.post(url, data, format='json')

        assert response.status_code == status.HTTP_200_OK
        assert 'user' in response.data
        assert 'tokens' in response.data
        assert response.data['user']['username'] == 'test'

    def test_login_with_email(self, api_client, test_user):
        """Test login with email and password."""
        url = reverse('users:login')
        data = {
            'email': 'test@example.com',
            'password': 'TestPass123!'
        }

        response = api_client.post(url, data, format='json')

        assert response.status_code == status.HTTP_200_OK
        assert response.data['user']['username'] == 'test'

    def test_login_with_invalid_password(self, api_client, test_user):
        """Test login with invalid password."""
        url = reverse('users:login')
        data = {
            'email': 'test@example.com',
            'password': 'WrongPassword123!'
        }

        response = api_client.post(url, data, format='json')

        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_login_with_nonexistent_user(self, api_client):
        """Test login with non-existent email."""
        url = reverse('users:login')
        data = {
            'email': 'nonexistent@example.com',
            'password': 'SomePassword123!'
        }

        response = api_client.post(url, data, format='json')

        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_login_with_unverified_email(self, api_client, db):
        """Test login with unverified email is rejected."""
        # Create unverified user
        User = get_user_model()
        user = User.objects.create_user(
            email='unverified@example.com',
            password='TestPass123!'
        )
        user.is_email_verified = False
        user.save()

        url = reverse('users:login')
        data = {
            'email': 'unverified@example.com',
            'password': 'TestPass123!'
        }

        response = api_client.post(url, data, format='json')

        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert 'error' in response.data
        assert response.data['error'] == 'Email not verified'
        assert response.data['code'] == 'EMAIL_NOT_VERIFIED'
        assert 'next_steps' in response.data
        assert 'email' in response.data
        assert response.data['email'] == 'unverified@example.com'


@pytest.mark.django_db
class TestPasswordReset:
    """Test cases for password reset flow."""

    def test_password_reset_request_with_valid_email(self, api_client, test_user):
        """Test password reset request with valid email."""
        url = reverse('users:password-reset')
        data = {
            'email': 'test@example.com'
        }

        response = api_client.post(url, data, format='json')

        assert response.status_code == status.HTTP_200_OK
        assert 'message' in response.data

    def test_password_reset_request_with_invalid_email(self, api_client):
        """Test password reset request with non-existent email."""
        url = reverse('users:password-reset')
        data = {
            'email': 'nonexistent@example.com'
        }

        response = api_client.post(url, data, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
class TestUserProfile:
    """Test cases for user profile operations."""

    def test_get_current_user_profile(self, authenticated_client, test_user):
        """Test getting current user profile."""
        url = reverse('users:current-user-profile')

        response = authenticated_client.get(url)

        assert response.status_code == status.HTTP_200_OK
        assert response.data['username'] == 'testuser'
        assert response.data['email'] == 'test@example.com'

    def test_update_user_profile(self, authenticated_client, test_user):
        """Test updating user profile."""
        url = reverse('users:current-user-profile')
        data = {
            'bio': 'Updated bio',
            'theme_preference': 'dark'
        }

        response = authenticated_client.put(url, data, format='json')

        assert response.status_code == status.HTTP_200_OK
        assert response.data['bio'] == 'Updated bio'
        assert response.data['theme_preference'] == 'dark'

        # Verify database update
        test_user.refresh_from_db()
        assert test_user.bio == 'Updated bio'
        assert test_user.theme_preference == 'dark'

    def test_get_user_profile_unauthenticated(self, api_client):
        """Test getting profile without authentication."""
        url = reverse('users:current-user-profile')

        response = api_client.get(url)

        assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.django_db
class TestUserFollow:
    """Test cases for user follow functionality."""

    def test_follow_user_with_confirmation(self, authenticated_client, test_user, db):
        """Test following another user."""
        other_user = User.objects.create_user(
            email='other@example.com',
            password='OtherPass123!'
        )

        url = reverse('users:user-follow', kwargs={'pk': other_user.id})

        response = authenticated_client.post(url, format='json')

        assert response.status_code == status.HTTP_201_CREATED
        assert 'message' in response.data
        assert response.data['message'] == 'You are now following this user.'

        follow = UserFollow.objects.get(
            follower=test_user,
            followed=other_user
        )
        assert follow is not None

    def test_follow_user_without_confirmation(self, authenticated_client, test_user, db):
        """Test that following without confirmation succeeds."""
        other_user = User.objects.create_user(
            email='other@example.com',
            password='OtherPass123!'
        )

        url = reverse('users:user-follow', kwargs={'pk': other_user.id})

        response = authenticated_client.post(url, {}, format='json')

        assert response.status_code == status.HTTP_201_CREATED
        assert UserFollow.objects.filter(
            follower=test_user,
            followed=other_user
        ).exists()

    def test_cannot_follow_self(self, authenticated_client, test_user):
        """Test that user cannot follow themselves."""
        url = reverse('users:user-follow', kwargs={'pk': test_user.id})

        response = authenticated_client.post(url, {}, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_cannot_follow_twice(self, authenticated_client, test_user, db):
        """Test that user cannot follow the same user twice."""
        other_user = User.objects.create_user(
            email='other@example.com',
            password='OtherPass123!'
        )

        # First follow
        UserFollow.objects.create(
            follower=test_user,
            followed=other_user
        )

        url = reverse('users:user-follow', kwargs={'pk': other_user.id})

        response = authenticated_client.post(url, {}, format='json')

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert 'already following' in response.data['error'].lower()

    def test_can_unfollow_relationship(self, authenticated_client, test_user, db):
        """Test that follow relationships can be unfollowed."""
        other_user = User.objects.create_user(
            email='other@example.com',
            password='OtherPass123!'
        )

        # Create follow relationship
        UserFollow.objects.create(
            follower=test_user,
            followed=other_user
        )

        url = reverse('users:user-unfollow', kwargs={'pk': other_user.id})

        response = authenticated_client.delete(url)

        assert response.status_code == status.HTTP_200_OK
        assert not UserFollow.objects.filter(
            follower=test_user,
            followed=other_user
        ).exists()

    def test_get_user_followers(self, authenticated_client, test_user, db):
        """Test getting list of user followers."""
        follower1 = User.objects.create_user(
            email='follower1@example.com',
            password='Pass123!'
        )
        follower2 = User.objects.create_user(
            email='follower2@example.com',
            password='Pass123!'
        )

        UserFollow.objects.create(follower=follower1, followed=test_user)
        UserFollow.objects.create(follower=follower2, followed=test_user)

        url = reverse('users:user-followers', kwargs={'pk': test_user.id})

        response = authenticated_client.get(url)

        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 2

    def test_get_user_following(self, authenticated_client, test_user, db):
        """Test getting list of users being followed."""
        followed1 = User.objects.create_user(
            email='followed1@example.com',
            password='Pass123!'
        )
        followed2 = User.objects.create_user(
            email='followed2@example.com',
            password='Pass123!'
        )

        UserFollow.objects.create(follower=test_user, followed=followed1)
        UserFollow.objects.create(follower=test_user, followed=followed2)

        url = reverse('users:user-following', kwargs={'pk': test_user.id})

        response = authenticated_client.get(url)

        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 2


@pytest.mark.django_db
class TestUsernameChangeFlow:
    """Integration tests for username change flow."""

    def test_complete_username_change_flow(self, authenticated_client, test_user, db):
        """Test complete username change flow from check to update."""
        from .models import UsernameChangeHistory

        # Get the original username (auto-generated from email)
        original_username = test_user.username

        # Step 1: Check username availability
        check_url = reverse('users:username-check')
        response = authenticated_client.get(f'{check_url}?username=newusername')

        assert response.status_code == status.HTTP_200_OK
        assert response.data['available'] is True
        assert 'message' in response.data

        # Step 2: Update username
        update_url = reverse('users:username-update')
        response = authenticated_client.patch(
            update_url,
            {'username': 'newusername'},
            format='json'
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.data['username'] == 'newusername'
        assert 'next_change_available' in response.data

        # Step 3: Verify username updated in database
        test_user.refresh_from_db()
        assert test_user.username == 'newusername'
        assert test_user.username_change_count == 1
        assert test_user.last_username_change is not None

        # Step 4: Verify history was recorded
        history = UsernameChangeHistory.objects.filter(user=test_user).first()
        assert history is not None
        assert history.old_username == original_username
        assert history.new_username == 'newusername'

        # Step 5: Verify username appears in profile endpoint
        profile_url = reverse('users:current-user-profile')
        response = authenticated_client.get(profile_url)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['username'] == 'newusername'

    def test_username_change_rate_limit(self, authenticated_client, test_user, db):
        """Test that username cannot be changed again within 30 days."""
        from datetime import timedelta
        from django.utils import timezone

        # First change
        update_url = reverse('users:username-update')
        response = authenticated_client.patch(
            update_url,
            {'username': 'firstchange'},
            format='json'
        )
        assert response.status_code == status.HTTP_200_OK

        # Try to change again immediately
        response = authenticated_client.patch(
            update_url,
            {'username': 'secondchange'},
            format='json'
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert 'USERNAME_CHANGE_TOO_SOON' in response.data['code']
        assert 'next_change_available' in response.data
        assert 'days_remaining' in response.data
        assert response.data['days_remaining'] > 0

        # Verify username didn't change
        test_user.refresh_from_db()
        assert test_user.username == 'firstchange'
        assert test_user.username_change_count == 1

    def test_username_availability_check_for_taken_username(self, authenticated_client, test_user, db):
        """Test checking availability for already taken username."""
        other_user = User.objects.create_user(
            email='other@example.com',
            password='Pass123!'
        )

        check_url = reverse('users:username-check')
        response = authenticated_client.get(f'{check_url}?username={other_user.username}')

        assert response.status_code == status.HTTP_200_OK
        assert response.data['available'] is False
        assert 'already taken' in response.data['message'].lower()

    def test_username_validation_errors(self, authenticated_client, test_user, db):
        """Test username validation for invalid formats."""
        update_url = reverse('users:username-update')

        # Too short
        response = authenticated_client.patch(
            update_url,
            {'username': 'ab'},
            format='json'
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

        # Too long
        response = authenticated_client.patch(
            update_url,
            {'username': 'a' * 31},
            format='json'
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

        # Invalid characters
        response = authenticated_client.patch(
            update_url,
            {'username': 'user@name'},
            format='json'
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_username_history_tracking(self, authenticated_client, test_user, db):
        """Test that username changes are properly tracked in history."""
        from .models import UsernameChangeHistory

        # Get the original username (auto-generated from email)
        original_username = test_user.username

        update_url = reverse('users:username-update')

        # First change
        authenticated_client.patch(
            update_url,
            {'username': 'username1'},
            format='json'
        )

        # Verify history entry
        history_entries = UsernameChangeHistory.objects.filter(user=test_user)
        assert history_entries.count() == 1
        assert history_entries.first().old_username == original_username
        assert history_entries.first().new_username == 'username1'


@pytest.mark.django_db
class TestEmailPrivacyFlow:
    """Integration tests for email privacy."""

    def test_user_sees_own_email_in_profile(self, authenticated_client, test_user, db):
        """Test that user can see their own email in their profile."""
        url = reverse('users:current-user-profile')
        response = authenticated_client.get(url)

        assert response.status_code == status.HTTP_200_OK
        assert 'email' in response.data
        assert response.data['email'] == test_user.email

    def test_other_user_cannot_see_email(self, authenticated_client, test_user, db):
        """Test that other users cannot see email in public profile."""
        other_user = User.objects.create_user(
            email='other@example.com',
            password='Pass123!'
        )

        url = reverse('users:user-detail', kwargs={'pk': other_user.id})
        response = authenticated_client.get(url)

        assert response.status_code == status.HTTP_200_OK
        assert 'email' not in response.data
        assert response.data['username'] == other_user.username

    def test_email_excluded_from_user_list(self, authenticated_client, test_user, db):
        """Test that email is excluded from user search results."""
        User.objects.create_user(
            email='user1@example.com',
            password='Pass123!'
        )
        User.objects.create_user(
            email='user2@example.com',
            password='Pass123!'
        )

        url = reverse('users:user-search')
        response = authenticated_client.get(url)

        assert response.status_code == status.HTTP_200_OK
        for user_data in response.data['results']:
            assert 'email' not in user_data

    def test_email_excluded_from_followers_list(self, authenticated_client, test_user, db):
        """Test that email is excluded from followers list."""
        follower = User.objects.create_user(
            email='follower@example.com',
            password='Pass123!'
        )
        UserFollow.objects.create(follower=follower, followed=test_user)

        url = reverse('users:user-followers', kwargs={'pk': test_user.id})
        response = authenticated_client.get(url)

        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) > 0
        for user_data in response.data:
            assert 'email' not in user_data

    def test_email_excluded_from_following_list(self, authenticated_client, test_user, db):
        """Test that email is excluded from following list."""
        followed = User.objects.create_user(
            email='followed@example.com',
            password='Pass123!'
        )
        UserFollow.objects.create(follower=test_user, followed=followed)

        url = reverse('users:user-following', kwargs={'pk': test_user.id})
        response = authenticated_client.get(url)

        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) > 0
        for user_data in response.data:
            assert 'email' not in user_data

    def test_admin_can_view_username_history(self, api_client, test_user, db):
        """Test that admin can view username change history."""
        from .models import UsernameChangeHistory

        # Create admin user
        admin_user = User.objects.create_superuser(
            email='admin@example.com',
            password='AdminPass123!'
        )
        api_client.force_authenticate(user=admin_user)

        # Create some history
        UsernameChangeHistory.objects.create(
            user=test_user,
            old_username='oldname',
            new_username='newname'
        )

        url = reverse('users:username-history', kwargs={'pk': test_user.id})
        response = api_client.get(url)

        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) > 0
        assert response.data['results'][0]['old_username'] == 'oldname'
        assert response.data['results'][0]['new_username'] == 'newname'

    def test_non_admin_cannot_view_username_history(self, authenticated_client, test_user, db):
        """Test that non-admin users cannot view username history."""
        other_user = User.objects.create_user(
            email='other@example.com',
            password='Pass123!'
        )

        url = reverse('users:username-history', kwargs={'pk': other_user.id})
        response = authenticated_client.get(url)

        assert response.status_code == status.HTTP_403_FORBIDDEN


@pytest.mark.django_db
class TestPermanentFollowingFlow:
    """Integration tests for permanent following system."""

    def test_complete_follow_flow_with_confirmation(self, authenticated_client, test_user, db):
        """Test complete follow flow from button click to follow relationship."""
        other_user = User.objects.create_user(
            email='other@example.com',
            password='Pass123!'
        )

        # Step 1: Follow the user
        follow_url = reverse('users:user-follow', kwargs={'pk': other_user.id})
        response = authenticated_client.post(follow_url, format='json')

        assert response.status_code == status.HTTP_201_CREATED
        assert 'message' in response.data
        assert response.data['message'] == 'You are now following this user.'

        # Step 2: Verify follow relationship in database
        follow = UserFollow.objects.get(
            follower=test_user,
            followed=other_user
        )
        assert follow is not None

        # Step 3: Verify following status in user detail
        user_detail_url = reverse('users:user-detail', kwargs={'pk': other_user.id})
        response = authenticated_client.get(user_detail_url)
        assert response.status_code == status.HTTP_200_OK
        assert response.data['is_following'] is True

        # Step 4: Unfollow the user
        unfollow_url = reverse('users:user-unfollow', kwargs={'pk': other_user.id})
        response = authenticated_client.delete(unfollow_url)

        assert response.status_code == status.HTTP_200_OK

        # Step 5: Verify follow relationship no longer exists
        assert not UserFollow.objects.filter(
            follower=test_user,
            followed=other_user
        ).exists()

    def test_follow_without_confirmation_succeeds(self, authenticated_client, test_user, db):
        """Test that following succeeds."""
        other_user = User.objects.create_user(
            email='other@example.com',
            password='Pass123!'
        )

        follow_url = reverse('users:user-follow', kwargs={'pk': other_user.id})

        response = authenticated_client.post(follow_url, {}, format='json')

        assert response.status_code == status.HTTP_201_CREATED

        # Verify follow relationship was created
        assert UserFollow.objects.filter(
            follower=test_user,
            followed=other_user
        ).exists()

    def test_unfollow_succeeds(self, authenticated_client, test_user, db):
        """Test that unfollow API succeeds for follow relationships."""
        other_user = User.objects.create_user(
            email='other@example.com',
            password='Pass123!'
        )

        # Create follow
        UserFollow.objects.create(
            follower=test_user,
            followed=other_user
        )

        unfollow_url = reverse('users:user-unfollow', kwargs={'pk': other_user.id})
        response = authenticated_client.delete(unfollow_url)

        assert response.status_code == status.HTTP_200_OK

        # Verify follow relationship was deleted
        assert not UserFollow.objects.filter(
            follower=test_user,
            followed=other_user
        ).exists()

    def test_follow_button_state_after_following(self, authenticated_client, test_user, db):
        """Test that follow button state changes after following."""
        other_user = User.objects.create_user(
            email='other@example.com',
            password='Pass123!'
        )

        # Before following
        user_detail_url = reverse('users:user-detail', kwargs={'pk': other_user.id})
        response = authenticated_client.get(user_detail_url)
        assert response.data['is_following'] is False

        # Follow user
        follow_url = reverse('users:user-follow', kwargs={'pk': other_user.id})
        authenticated_client.post(follow_url, {}, format='json')

        # After following
        response = authenticated_client.get(user_detail_url)
        assert response.data['is_following'] is True

    def test_following_list_shows_follows(self, authenticated_client, test_user, db):
        """Test that following list includes follow relationships."""
        followed1 = User.objects.create_user(
            email='followed1@example.com',
            password='Pass123!'
        )
        followed2 = User.objects.create_user(
            email='followed2@example.com',
            password='Pass123!'
        )

        # Create follows
        UserFollow.objects.create(
            follower=test_user,
            followed=followed1
        )
        UserFollow.objects.create(
            follower=test_user,
            followed=followed2
        )

        url = reverse('users:user-following', kwargs={'pk': test_user.id})
        response = authenticated_client.get(url)

        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 2

    def test_cannot_follow_same_user_twice(self, authenticated_client, test_user, db):
        """Test that attempting to follow the same user twice fails."""
        other_user = User.objects.create_user(
            email='other@example.com',
            password='Pass123!'
        )

        follow_url = reverse('users:user-follow', kwargs={'pk': other_user.id})

        # First follow
        response = authenticated_client.post(follow_url, {}, format='json')
        assert response.status_code == status.HTTP_201_CREATED

        # Second follow attempt
        response = authenticated_client.post(follow_url, {}, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert 'already following' in response.data['error'].lower()
