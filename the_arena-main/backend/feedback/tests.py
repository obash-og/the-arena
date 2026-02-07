import pytest
from rest_framework.test import APIClient
from rest_framework import status
from django.contrib.auth import get_user_model
from .models import Feedback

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
def admin_user(db):
    return User.objects.create_user(
        username='admin',
        email='admin@example.com',
        password='adminpass123',
        is_staff=True,
        is_superuser=True
    )


@pytest.fixture
def feedback(db, user):
    return Feedback.objects.create(
        user=user,
        feedback_type='bug',
        subject='Test Bug',
        message='This is a test bug report'
    )


@pytest.mark.django_db
class TestFeedbackSubmission:
    """Tests for feedback submission"""

    def test_submit_feedback_success(self, api_client, user):
        """Test successful feedback submission"""
        api_client.force_authenticate(user=user)
        
        data = {
            'feedback_type': 'feature',
            'subject': 'New Feature Request',
            'message': 'I would like to request a new feature for the platform.'
        }
        
        response = api_client.post('/api/feedback/', data)
        
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['subject'] == 'New Feature Request'
        assert response.data['feedback_type'] == 'feature'
        assert response.data['status'] == 'new'
        assert Feedback.objects.count() == 1

    def test_submit_feedback_without_authentication(self, api_client):
        """Test feedback submission fails without authentication"""
        data = {
            'feedback_type': 'bug',
            'subject': 'Test Bug',
            'message': 'This is a test message'
        }
        
        response = api_client.post('/api/feedback/', data)
        
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_submit_feedback_without_subject(self, api_client, user):
        """Test feedback submission fails without subject"""
        api_client.force_authenticate(user=user)
        
        data = {
            'feedback_type': 'bug',
            'message': 'This is a test message'
        }
        
        response = api_client.post('/api/feedback/', data)
        
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_submit_feedback_without_message(self, api_client, user):
        """Test feedback submission fails without message"""
        api_client.force_authenticate(user=user)
        
        data = {
            'feedback_type': 'bug',
            'subject': 'Test Bug'
        }
        
        response = api_client.post('/api/feedback/', data)
        
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_submit_feedback_with_short_subject(self, api_client, user):
        """Test feedback submission fails with too short subject"""
        api_client.force_authenticate(user=user)
        
        data = {
            'feedback_type': 'bug',
            'subject': 'Bug',
            'message': 'This is a test message'
        }
        
        response = api_client.post('/api/feedback/', data)
        
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_submit_feedback_with_short_message(self, api_client, user):
        """Test feedback submission fails with too short message"""
        api_client.force_authenticate(user=user)
        
        data = {
            'feedback_type': 'bug',
            'subject': 'Test Bug',
            'message': 'Short'
        }
        
        response = api_client.post('/api/feedback/', data)
        
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_submit_feedback_with_invalid_type(self, api_client, user):
        """Test feedback submission fails with invalid feedback type"""
        api_client.force_authenticate(user=user)
        
        data = {
            'feedback_type': 'invalid_type',
            'subject': 'Test Subject',
            'message': 'This is a test message'
        }
        
        response = api_client.post('/api/feedback/', data)
        
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_submit_all_feedback_types(self, api_client, user):
        """Test submitting all valid feedback types"""
        api_client.force_authenticate(user=user)
        
        feedback_types = ['bug', 'feature', 'general', 'complaint']
        
        for feedback_type in feedback_types:
            data = {
                'feedback_type': feedback_type,
                'subject': f'Test {feedback_type}',
                'message': f'This is a test {feedback_type} message'
            }
            
            response = api_client.post('/api/feedback/', data)
            assert response.status_code == status.HTTP_201_CREATED
        
        assert Feedback.objects.count() == 4


@pytest.mark.django_db
class TestFeedbackRetrieval:
    """Tests for feedback retrieval"""

    def test_get_my_feedback(self, api_client, user, feedback):
        """Test getting user's own feedback"""
        api_client.force_authenticate(user=user)
        
        response = api_client.get('/api/feedback/my-feedback/')
        
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 1
        assert response.data['results'][0]['subject'] == 'Test Bug'

    def test_get_my_feedback_empty(self, api_client, user):
        """Test getting feedback when user has none"""
        api_client.force_authenticate(user=user)
        
        response = api_client.get('/api/feedback/my-feedback/')
        
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 0

    def test_get_my_feedback_without_authentication(self, api_client):
        """Test getting feedback fails without authentication"""
        response = api_client.get('/api/feedback/my-feedback/')
        
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_user_cannot_see_other_users_feedback(self, api_client, user, other_user):
        """Test user cannot see other users' feedback"""
        api_client.force_authenticate(user=user)
        
        # Create feedback for other user
        Feedback.objects.create(
            user=other_user,
            feedback_type='bug',
            subject='Other User Bug',
            message='This is another user bug'
        )
        
        response = api_client.get('/api/feedback/my-feedback/')
        
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 0


@pytest.mark.django_db
class TestFeedbackAdminOperations:
    """Tests for admin feedback operations"""

    def test_admin_can_list_all_feedback(self, api_client, admin_user, user, feedback):
        """Test admin can list all feedback"""
        api_client.force_authenticate(user=admin_user)
        
        response = api_client.get('/api/feedback/')
        
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) >= 1

    def test_regular_user_cannot_list_all_feedback(self, api_client, user, feedback):
        """Test regular user cannot list all feedback"""
        api_client.force_authenticate(user=user)
        
        response = api_client.get('/api/feedback/')
        
        assert response.status_code == status.HTTP_403_FORBIDDEN

    def test_admin_can_update_feedback_status(self, api_client, admin_user, feedback):
        """Test admin can update feedback status"""
        api_client.force_authenticate(user=admin_user)
        
        data = {
            'status': 'in_review'
        }
        
        response = api_client.patch(f'/api/feedback/{feedback.id}/', data)
        
        assert response.status_code == status.HTTP_200_OK
        assert response.data['status'] == 'in_review'
        
        feedback.refresh_from_db()
        assert feedback.status == 'in_review'

    def test_regular_user_cannot_update_feedback_status(self, api_client, user, feedback):
        """Test regular user cannot update feedback status"""
        api_client.force_authenticate(user=user)
        
        data = {
            'status': 'resolved'
        }
        
        response = api_client.patch(f'/api/feedback/{feedback.id}/', data)
        
        assert response.status_code == status.HTTP_403_FORBIDDEN

    def test_admin_can_respond_to_feedback(self, api_client, admin_user, feedback):
        """Test admin can respond to feedback"""
        api_client.force_authenticate(user=admin_user)
        
        data = {
            'admin_response': 'Thank you for your feedback. We are looking into this.',
            'status': 'in_review'
        }
        
        response = api_client.post(f'/api/feedback/{feedback.id}/respond/', data)
        
        assert response.status_code == status.HTTP_200_OK
        assert response.data['admin_response'] == 'Thank you for your feedback. We are looking into this.'
        assert response.data['status'] == 'in_review'

    def test_admin_respond_without_message(self, api_client, admin_user, feedback):
        """Test admin response fails without message"""
        api_client.force_authenticate(user=admin_user)
        
        data = {
            'status': 'in_review'
        }
        
        response = api_client.post(f'/api/feedback/{feedback.id}/respond/', data)
        
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_regular_user_cannot_respond_to_feedback(self, api_client, user, feedback):
        """Test regular user cannot respond to feedback"""
        api_client.force_authenticate(user=user)
        
        data = {
            'admin_response': 'Test response',
            'status': 'in_review'
        }
        
        response = api_client.post(f'/api/feedback/{feedback.id}/respond/', data)
        
        assert response.status_code == status.HTTP_403_FORBIDDEN


@pytest.fixture
def other_user(db):
    return User.objects.create_user(
        username='otheruser',
        email='other@example.com',
        password='testpass123'
    )
