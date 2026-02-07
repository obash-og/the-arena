"""
Tests for core functionality including image upload.
"""
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from io import BytesIO
from PIL import Image
import tempfile

from .models import OptimizedImage

User = get_user_model()


class ImageUploadViewTest(TestCase):
    """Test cases for image upload endpoint."""
    
    def setUp(self):
        """Set up test client and user."""
        self.client = APIClient()
        self.user = User.objects.create_user(
            email='testuser@example.com',
            password='testpass123'
        )
        self.client.force_authenticate(user=self.user)
        self.upload_url = '/api/images/upload/'
    
    def create_test_image(self, format='JPEG', size=(800, 600)):
        """Create a test image file."""
        image = Image.new('RGB', size, color='red')
        image_file = BytesIO()
        image.save(image_file, format=format)
        image_file.seek(0)
        image_file.name = f'test.{format.lower()}'
        return image_file
    
    def test_upload_valid_image(self):
        """Test uploading a valid image."""
        image_file = self.create_test_image()
        
        response = self.client.post(
            self.upload_url,
            {
                'image': image_file,
                'image_type': 'post'
            },
            format='multipart'
        )
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('id', response.data)
        self.assertIn('sizes', response.data)
        self.assertIn('metadata', response.data)
        self.assertEqual(response.data['image_type'], 'post')
        
        # Verify OptimizedImage was created
        self.assertTrue(OptimizedImage.objects.filter(id=response.data['id']).exists())
    
    def test_upload_without_authentication(self):
        """Test that unauthenticated requests are rejected."""
        self.client.force_authenticate(user=None)
        image_file = self.create_test_image()
        
        response = self.client.post(
            self.upload_url,
            {
                'image': image_file,
                'image_type': 'post'
            },
            format='multipart'
        )
        
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
    
    def test_upload_invalid_file_type(self):
        """Test that invalid file types are rejected."""
        # Create a text file instead of an image
        text_file = BytesIO(b'This is not an image')
        text_file.name = 'test.txt'
        
        response = self.client.post(
            self.upload_url,
            {
                'image': text_file,
                'image_type': 'post'
            },
            format='multipart'
        )
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
    
    def test_upload_missing_image_type(self):
        """Test that missing image_type is rejected."""
        image_file = self.create_test_image()
        
        response = self.client.post(
            self.upload_url,
            {
                'image': image_file,
            },
            format='multipart'
        )
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
    
    def test_upload_progress_tracking(self):
        """Test that upload progress can be tracked."""
        image_file = self.create_test_image()
        upload_id = 'test-upload-123'
        
        response = self.client.post(
            self.upload_url,
            {
                'image': image_file,
                'image_type': 'post',
                'upload_id': upload_id
            },
            format='multipart'
        )
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['upload_id'], upload_id)
        
        # Check progress endpoint
        progress_response = self.client.get(
            self.upload_url,
            {'upload_id': upload_id}
        )
        
        self.assertEqual(progress_response.status_code, status.HTTP_200_OK)
        self.assertIn('stage', progress_response.data)
        self.assertIn('percentage', progress_response.data)
        self.assertEqual(progress_response.data['stage'], 'complete')
        self.assertEqual(progress_response.data['percentage'], 100)
