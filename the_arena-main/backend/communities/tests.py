import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from .models import League, Community, CommunityMembership

User = get_user_model()


@pytest.fixture
def api_client():
    """Fixture to provide API client."""
    return APIClient()


@pytest.fixture
def test_user(db):
    """Fixture to create a test user."""
    return User.objects.create_user(
        username='testuser',
        email='test@example.com',
        password='TestPass123!'
    )


@pytest.fixture
def admin_user(db):
    """Fixture to create an admin user."""
    return User.objects.create_superuser(
        username='admin',
        email='admin@example.com',
        password='AdminPass123!'
    )


@pytest.fixture
def authenticated_client(api_client, test_user):
    """Fixture to provide authenticated API client."""
    api_client.force_authenticate(user=test_user)
    return api_client


@pytest.fixture
def admin_client(api_client, admin_user):
    """Fixture to provide admin authenticated API client."""
    api_client.force_authenticate(user=admin_user)
    return api_client


@pytest.fixture
def test_league(db):
    """Fixture to create a test league."""
    return League.objects.create(
        code='EPL',
        name='English Premier League'
    )


@pytest.fixture
def test_community(db, test_league, admin_user):
    """Fixture to create a test community."""
    return Community.objects.create(
        name='Manchester United Fans',
        slug='manchester-united-fans',
        description='Community for Manchester United supporters',
        league=test_league,
        created_by=admin_user,
        member_count=0
    )


@pytest.mark.django_db
class TestCommunityListing:
    """Test cases for community listing and filtering."""

    def test_list_all_communities(self, api_client, test_community):
        """Test listing all communities."""
        url = reverse('communities:community-list-create')
        
        response = api_client.get(url)
        
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 1
        assert response.data['results'][0]['name'] == 'Manchester United Fans'

    def test_filter_communities_by_league(self, api_client, test_league, admin_user, db):
        """Test filtering communities by league."""
        # Create communities in different leagues
        Community.objects.create(
            name='Real Madrid Fans',
            slug='real-madrid-fans',
            description='Community for Real Madrid supporters',
            league=test_league,
            created_by=admin_user
        )
        
        other_league = League.objects.create(code='LAL', name='La Liga')
        Community.objects.create(
            name='Barcelona Fans',
            slug='barcelona-fans',
            description='Community for Barcelona supporters',
            league=other_league,
            created_by=admin_user
        )
        
        url = reverse('communities:community-list-create')
        
        # Filter by EPL
        response = api_client.get(url, {'league': 'EPL'})
        
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 1
        assert response.data['results'][0]['league']['code'] == 'EPL'

    def test_search_communities(self, api_client, test_league, admin_user, db):
        """Test searching communities by name."""
        Community.objects.create(
            name='Arsenal Fans',
            slug='arsenal-fans',
            description='Community for Arsenal supporters',
            league=test_league,
            created_by=admin_user
        )
        Community.objects.create(
            name='Chelsea Fans',
            slug='chelsea-fans',
            description='Community for Chelsea supporters',
            league=test_league,
            created_by=admin_user
        )
        
        url = reverse('communities:community-list-create')
        
        response = api_client.get(url, {'search': 'Arsenal'})
        
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 1
        assert 'Arsenal' in response.data['results'][0]['name']


@pytest.mark.django_db
class TestCommunityCreation:
    """Test cases for community creation."""

    def test_create_community_as_admin(self, admin_client, test_league):
        """Test creating a community as admin."""
        url = reverse('communities:community-list-create')
        data = {
            'name': 'Liverpool Fans',
            'description': 'Community for Liverpool supporters',
            'league_id': test_league.id
        }
        
        response = admin_client.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['name'] == 'Liverpool Fans'
        assert response.data['slug'] == 'liverpool-fans'
        assert Community.objects.filter(slug='liverpool-fans').exists()

    def test_create_community_as_regular_user(self, authenticated_client, test_league):
        """Test that regular users cannot create communities."""
        url = reverse('communities:community-list-create')
        data = {
            'name': 'Test Community',
            'description': 'Test description',
            'league_id': test_league.id
        }
        
        response = authenticated_client.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_403_FORBIDDEN

    def test_create_community_unauthenticated(self, api_client, test_league):
        """Test that unauthenticated users cannot create communities."""
        url = reverse('communities:community-list-create')
        data = {
            'name': 'Test Community',
            'description': 'Test description',
            'league_id': test_league.id
        }
        
        response = api_client.post(url, data, format='json')
        
        assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.django_db
class TestCommunityDetail:
    """Test cases for community detail view."""

    def test_get_community_detail(self, api_client, test_community):
        """Test getting community details."""
        url = reverse('communities:community-detail', kwargs={'slug': test_community.slug})
        
        response = api_client.get(url)
        
        assert response.status_code == status.HTTP_200_OK
        assert response.data['name'] == test_community.name
        assert response.data['slug'] == test_community.slug
        assert 'league' in response.data
        assert 'recent_members' in response.data

    def test_get_nonexistent_community(self, api_client):
        """Test getting details of non-existent community."""
        url = reverse('communities:community-detail', kwargs={'slug': 'nonexistent'})
        
        response = api_client.get(url)
        
        assert response.status_code == status.HTTP_404_NOT_FOUND

    def test_update_community_as_admin(self, admin_client, test_community):
        """Test updating community as admin."""
        url = reverse('communities:community-detail', kwargs={'slug': test_community.slug})
        data = {
            'name': 'Updated Community Name',
            'description': 'Updated description',
            'league_id': test_community.league.id
        }
        
        response = admin_client.put(url, data, format='json')
        
        assert response.status_code == status.HTTP_200_OK
        assert response.data['name'] == 'Updated Community Name'

    def test_update_community_as_regular_user(self, authenticated_client, test_community):
        """Test that regular users cannot update communities."""
        url = reverse('communities:community-detail', kwargs={'slug': test_community.slug})
        data = {
            'name': 'Updated Name',
            'description': 'Updated description',
            'league_id': test_community.league.id
        }
        
        response = authenticated_client.put(url, data, format='json')
        
        assert response.status_code == status.HTTP_403_FORBIDDEN


@pytest.mark.django_db
class TestCommunityMembership:
    """Test cases for joining and leaving communities."""

    def test_join_community(self, authenticated_client, test_user, test_community):
        """Test joining a community."""
        url = reverse('communities:community-join', kwargs={'slug': test_community.slug})
        
        response = authenticated_client.post(url)
        
        assert response.status_code == status.HTTP_201_CREATED
        assert CommunityMembership.objects.filter(
            user=test_user,
            community=test_community
        ).exists()
        
        # Verify member count increased
        test_community.refresh_from_db()
        assert test_community.member_count == 1

    def test_join_community_unauthenticated(self, api_client, test_community):
        """Test that unauthenticated users cannot join communities."""
        url = reverse('communities:community-join', kwargs={'slug': test_community.slug})
        
        response = api_client.post(url)
        
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_join_nonexistent_community(self, authenticated_client):
        """Test joining a non-existent community."""
        url = reverse('communities:community-join', kwargs={'slug': 'nonexistent'})
        
        response = authenticated_client.post(url)
        
        assert response.status_code == status.HTTP_404_NOT_FOUND

    def test_join_community_twice(self, authenticated_client, test_user, test_community):
        """Test that user cannot join the same community twice."""
        # Join first time
        CommunityMembership.objects.create(user=test_user, community=test_community)
        test_community.member_count = 1
        test_community.save()
        
        url = reverse('communities:community-join', kwargs={'slug': test_community.slug})
        
        response = authenticated_client.post(url)
        
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_leave_community(self, authenticated_client, test_user, test_community):
        """Test leaving a community."""
        # First join the community
        CommunityMembership.objects.create(user=test_user, community=test_community)
        test_community.member_count = 1
        test_community.save()
        
        url = reverse('communities:community-leave', kwargs={'slug': test_community.slug})
        
        response = authenticated_client.delete(url)
        
        assert response.status_code == status.HTTP_200_OK
        assert not CommunityMembership.objects.filter(
            user=test_user,
            community=test_community
        ).exists()
        
        # Verify member count decreased
        test_community.refresh_from_db()
        assert test_community.member_count == 0

    def test_leave_community_not_member(self, authenticated_client, test_community):
        """Test leaving a community when not a member."""
        url = reverse('communities:community-leave', kwargs={'slug': test_community.slug})
        
        response = authenticated_client.delete(url)
        
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_leave_nonexistent_community(self, authenticated_client):
        """Test leaving a non-existent community."""
        url = reverse('communities:community-leave', kwargs={'slug': 'nonexistent'})
        
        response = authenticated_client.delete(url)
        
        assert response.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.django_db
class TestMemberCountUpdates:
    """Test cases for member count updates."""

    def test_member_count_increases_on_join(self, authenticated_client, test_user, test_community):
        """Test that member count increases when user joins."""
        initial_count = test_community.member_count
        
        url = reverse('communities:community-join', kwargs={'slug': test_community.slug})
        authenticated_client.post(url)
        
        test_community.refresh_from_db()
        assert test_community.member_count == initial_count + 1

    def test_member_count_decreases_on_leave(self, authenticated_client, test_user, test_community):
        """Test that member count decreases when user leaves."""
        # Setup: user is already a member
        CommunityMembership.objects.create(user=test_user, community=test_community)
        test_community.member_count = 5
        test_community.save()
        
        url = reverse('communities:community-leave', kwargs={'slug': test_community.slug})
        authenticated_client.delete(url)
        
        test_community.refresh_from_db()
        assert test_community.member_count == 4

    def test_member_count_with_multiple_users(self, api_client, test_community, db):
        """Test member count with multiple users joining."""
        users = []
        for i in range(3):
            user = User.objects.create_user(
                username=f'user{i}',
                email=f'user{i}@example.com',
                password='Pass123!'
            )
            users.append(user)
        
        # All users join
        for user in users:
            api_client.force_authenticate(user=user)
            url = reverse('communities:community-join', kwargs={'slug': test_community.slug})
            api_client.post(url)
        
        test_community.refresh_from_db()
        assert test_community.member_count == 3
        
        # One user leaves
        api_client.force_authenticate(user=users[0])
        url = reverse('communities:community-leave', kwargs={'slug': test_community.slug})
        api_client.delete(url)
        
        test_community.refresh_from_db()
        assert test_community.member_count == 2


@pytest.mark.django_db
class TestUserCommunities:
    """Test cases for getting user's communities."""

    def test_get_user_communities(self, authenticated_client, test_user, test_league, admin_user, db):
        """Test getting list of user's joined communities."""
        # Create multiple communities
        community1 = Community.objects.create(
            name='Community 1',
            slug='community-1',
            description='Description 1',
            league=test_league,
            created_by=admin_user
        )
        community2 = Community.objects.create(
            name='Community 2',
            slug='community-2',
            description='Description 2',
            league=test_league,
            created_by=admin_user
        )
        
        # User joins both communities
        CommunityMembership.objects.create(user=test_user, community=community1)
        CommunityMembership.objects.create(user=test_user, community=community2)
        
        url = reverse('communities:user-communities')
        
        response = authenticated_client.get(url)
        
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 2

    def test_get_user_communities_empty(self, authenticated_client):
        """Test getting user's communities when not a member of any."""
        url = reverse('communities:user-communities')
        
        response = authenticated_client.get(url)
        
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 0

    def test_get_user_communities_unauthenticated(self, api_client):
        """Test that unauthenticated users cannot get user communities."""
        url = reverse('communities:user-communities')
        
        response = api_client.get(url)
        
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
