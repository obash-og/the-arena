import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient
from rest_framework import status
from django.contrib.auth import get_user_model
from .models import FanCamContent, FanCamReaction
from gamification.models import GameWeek, Game, League

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def user(db):
    return User.objects.create_user(
        username='testuser',
        email='test@example.com',
        password='testpass123'
    )


@pytest.fixture
def other_user(db):
    return User.objects.create_user(
        username='otheruser',
        email='other@example.com',
        password='testpass123'
    )


@pytest.fixture
def league(db):
    return League.objects.create(
        code='EPL',
        name='English Premier League'
    )


@pytest.fixture
def game_week(db):
    return GameWeek.objects.create(
        week_number=1,
        season='2024-2025',
        start_date='2024-08-10',
        end_date='2024-08-11',
        prediction_deadline='2024-08-10T12:00:00Z'
    )


@pytest.fixture
def game(db, game_week, league):
    return Game.objects.create(
        game_week=game_week,
        league=league,
        home_team='Arsenal',
        away_team='Chelsea',
        kickoff_time='2024-08-10T15:00:00Z',
        venue='Emirates Stadium'
    )


@pytest.fixture
def fancam_content(db, user, game):
    # Create a simple test image
    image = SimpleUploadedFile(
        name='test_image.jpg',
        content=b'fake image content',
        content_type='image/jpeg'
    )
    return FanCamContent.objects.create(
        user=user,
        game=game,
        content_type='photo',
        media_file=image,
        caption='Test caption'
    )


@pytest.mark.django_db
class TestFanCamContentUpload:
    """Tests for fan-cam content upload"""

    def test_upload_photo_success(self, api_client, user, game):
        """Test successful photo upload"""
        api_client.force_authenticate(user=user)
        
        # Create a test image
        image = SimpleUploadedFile(
            name='test.jpg',
            content=b'fake image content',
            content_type='image/jpeg'
        )
        
        data = {
            'game': game.id,
            'content_type': 'photo',
            'media_file': image,
            'caption': 'Amazing goal!'
        }
        
        response = api_client.post('/api/fancam/', data, format='multipart')
        
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['caption'] == 'Amazing goal!'
        assert response.data['content_type'] == 'photo'
        assert FanCamContent.objects.count() == 1

    def test_upload_without_authentication(self, api_client, game):
        """Test upload fails without authentication"""
        image = SimpleUploadedFile(
            name='test.jpg',
            content=b'fake image content',
            content_type='image/jpeg'
        )
        
        data = {
            'game': game.id,
            'content_type': 'photo',
            'media_file': image
        }
        
        response = api_client.post('/api/fancam/', data, format='multipart')
        
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_upload_without_game_id(self, api_client, user):
        """Test upload fails without game ID"""
        api_client.force_authenticate(user=user)
        
        image = SimpleUploadedFile(
            name='test.jpg',
            content=b'fake image content',
            content_type='image/jpeg'
        )
        
        data = {
            'content_type': 'photo',
            'media_file': image
        }
        
        response = api_client.post('/api/fancam/', data, format='multipart')
        
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert 'error' in response.data

    def test_upload_without_media_file(self, api_client, user, game):
        """Test upload fails without media file"""
        api_client.force_authenticate(user=user)
        
        data = {
            'game': game.id,
            'content_type': 'photo'
        }
        
        response = api_client.post('/api/fancam/', data, format='multipart')
        
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert 'error' in response.data

    def test_upload_with_invalid_game_id(self, api_client, user):
        """Test upload fails with invalid game ID"""
        api_client.force_authenticate(user=user)
        
        image = SimpleUploadedFile(
            name='test.jpg',
            content=b'fake image content',
            content_type='image/jpeg'
        )
        
        data = {
            'game': 99999,
            'content_type': 'photo',
            'media_file': image
        }
        
        response = api_client.post('/api/fancam/', data, format='multipart')
        
        assert response.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.django_db
class TestFanCamReactions:
    """Tests for fan-cam reactions"""

    def test_add_reaction_success(self, api_client, user, fancam_content):
        """Test successfully adding a reaction"""
        api_client.force_authenticate(user=user)
        
        data = {'reaction_type': 'fire'}
        
        response = api_client.post(
            f'/api/fancam/{fancam_content.id}/react/',
            data
        )
        
        assert response.status_code == status.HTTP_201_CREATED
        assert FanCamReaction.objects.count() == 1
        assert FanCamReaction.objects.first().reaction_type == 'fire'

    def test_toggle_reaction_off(self, api_client, user, fancam_content):
        """Test toggling reaction off (removing it)"""
        api_client.force_authenticate(user=user)
        
        # First add a reaction
        FanCamReaction.objects.create(
            user=user,
            content=fancam_content,
            reaction_type='heart'
        )
        
        data = {'reaction_type': 'heart'}
        
        response = api_client.post(
            f'/api/fancam/{fancam_content.id}/react/',
            data
        )
        
        assert response.status_code == status.HTTP_200_OK
        assert FanCamReaction.objects.count() == 0

    def test_add_multiple_reaction_types(self, api_client, user, fancam_content):
        """Test adding multiple different reaction types"""
        api_client.force_authenticate(user=user)
        
        # Add first reaction
        response1 = api_client.post(
            f'/api/fancam/{fancam_content.id}/react/',
            {'reaction_type': 'fire'}
        )
        
        # Add second reaction
        response2 = api_client.post(
            f'/api/fancam/{fancam_content.id}/react/',
            {'reaction_type': 'heart'}
        )
        
        assert response1.status_code == status.HTTP_201_CREATED
        assert response2.status_code == status.HTTP_201_CREATED
        assert FanCamReaction.objects.count() == 2

    def test_reaction_without_authentication(self, api_client, fancam_content):
        """Test reaction fails without authentication"""
        data = {'reaction_type': 'fire'}
        
        response = api_client.post(
            f'/api/fancam/{fancam_content.id}/react/',
            data
        )
        
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_reaction_without_type(self, api_client, user, fancam_content):
        """Test reaction fails without reaction type"""
        api_client.force_authenticate(user=user)
        
        response = api_client.post(
            f'/api/fancam/{fancam_content.id}/react/',
            {}
        )
        
        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
class TestFanCamRetrieval:
    """Tests for retrieving fan-cam content"""

    def test_get_content_by_game(self, api_client, user, game, fancam_content):
        """Test getting fan-cam content for a specific game"""
        api_client.force_authenticate(user=user)
        
        response = api_client.get(f'/api/fancam/game/{game.id}/')
        
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 1

    def test_get_live_feed(self, api_client, user, fancam_content):
        """Test getting live fan-cam feed"""
        api_client.force_authenticate(user=user)
        
        response = api_client.get('/api/fancam/live/')
        
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) >= 1
