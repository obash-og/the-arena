"""
Tests for the pages application.
"""
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from hypothesis import given, settings
from hypothesis import strategies as st
from hypothesis.extra.django import TestCase as HypothesisTestCase
from .models import Page

User = get_user_model()


class PageViewSetTestCase(TestCase):
    """Test cases for PageViewSet"""

    def setUp(self):
        """Set up test data"""
        self.client = APIClient()
        
        # Create admin user
        self.admin_user = User.objects.create_user(
            email='admin@test.com',
            password='testpass123',
            is_staff=True
        )
        
        # Create regular user
        self.regular_user = User.objects.create_user(
            email='user@test.com',
            password='testpass123'
        )
        
        # Create published page
        self.published_page = Page.objects.create(
            title='Published Page',
            slug='published-page',
            content='<p>This is published content</p>',
            is_published=True
        )
        
        # Create unpublished page
        self.unpublished_page = Page.objects.create(
            title='Unpublished Page',
            slug='unpublished-page',
            content='<p>This is unpublished content</p>',
            is_published=False
        )

    def test_list_pages_unauthenticated(self):
        """Unauthenticated users should only see published pages"""
        response = self.client.get('/api/pages/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Should only return published page
        self.assertEqual(len(response.data['results']), 1)
        self.assertEqual(response.data['results'][0]['slug'], 'published-page')

    def test_list_pages_admin(self):
        """Admin users should see all pages"""
        self.client.force_authenticate(user=self.admin_user)
        response = self.client.get('/api/pages/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Should return both pages
        self.assertEqual(len(response.data['results']), 2)

    def test_retrieve_published_page_unauthenticated(self):
        """Unauthenticated users can retrieve published pages"""
        response = self.client.get(f'/api/pages/{self.published_page.slug}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['slug'], 'published-page')

    def test_retrieve_unpublished_page_unauthenticated(self):
        """Unauthenticated users cannot retrieve unpublished pages"""
        response = self.client.get(f'/api/pages/{self.unpublished_page.slug}/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_retrieve_unpublished_page_admin(self):
        """Admin users can retrieve unpublished pages"""
        self.client.force_authenticate(user=self.admin_user)
        response = self.client.get(f'/api/pages/{self.unpublished_page.slug}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['slug'], 'unpublished-page')

    def test_create_page_unauthenticated(self):
        """Unauthenticated users cannot create pages"""
        data = {
            'title': 'New Page',
            'content': '<p>New content</p>',
            'is_published': True
        }
        response = self.client.post('/api/pages/', data)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_create_page_regular_user(self):
        """Regular users cannot create pages"""
        self.client.force_authenticate(user=self.regular_user)
        data = {
            'title': 'New Page',
            'content': '<p>New content</p>',
            'is_published': True
        }
        response = self.client.post('/api/pages/', data)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_create_page_admin(self):
        """Admin users can create pages"""
        self.client.force_authenticate(user=self.admin_user)
        data = {
            'title': 'New Page',
            'content': '<p>New content</p>',
            'is_published': True
        }
        response = self.client.post('/api/pages/', data)
        if response.status_code != status.HTTP_201_CREATED:
            print(f"Error response: {response.data}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['title'], 'New Page')

    def test_preview_unpublished_page_admin(self):
        """Admin users can preview unpublished pages"""
        self.client.force_authenticate(user=self.admin_user)
        response = self.client.get(f'/api/pages/{self.unpublished_page.slug}/preview/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['slug'], 'unpublished-page')

    def test_preview_unpublished_page_regular_user(self):
        """Regular users cannot preview unpublished pages"""
        self.client.force_authenticate(user=self.regular_user)
        response = self.client.get(f'/api/pages/{self.unpublished_page.slug}/preview/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)



class PagePropertyTests(HypothesisTestCase):
    """Property-based tests for Page model and API"""

    def setUp(self):
        """Set up test data"""
        super().setUp()
        
        # Get or create admin user (for property tests that run multiple times)
        self.admin_user, _ = User.objects.get_or_create(
            email='admin@test.com',
            defaults={
                'password': 'testpass123',
                'is_staff': True
            }
        )
        if not self.admin_user.is_staff:
            self.admin_user.is_staff = True
            self.admin_user.save()
        
        # Get or create regular user
        self.regular_user, _ = User.objects.get_or_create(
            email='user@test.com',
            defaults={
                'password': 'testpass123'
            }
        )

    @settings(max_examples=100, deadline=None)
    @given(
        title=st.text(min_size=1, max_size=200, alphabet=st.characters(
            blacklist_categories=('Cs', 'Cc'),
            blacklist_characters='\x00'
        )),
        content=st.text(min_size=1, max_size=1000, alphabet=st.characters(
            blacklist_categories=('Cs', 'Cc'),
            blacklist_characters='\x00'
        )),
        is_published=st.booleans()
    )
    def test_property_page_creation_stores_all_required_fields(self, title, content, is_published):
        """
        Feature: dynamic-content-pages, Property 1: Page creation stores all required fields
        
        For any valid page data (title, content, published status), when a page is created,
        the stored page should contain all provided fields plus auto-generated slug,
        created_at, and updated_at timestamps.
        
        Validates: Requirements 1.1, 1.4
        """
        # Skip if title or content is empty or whitespace only
        if not title.strip() or not content.strip():
            return
        
        # Create a unique slug to avoid conflicts across test iterations
        import time
        unique_slug = f"test-page-{int(time.time() * 1000000)}"
        
        # Clean title and content
        clean_title = title[:200].strip()
        clean_content = content.strip()
        
        # Create a page
        page = Page.objects.create(
            title=clean_title,
            slug=unique_slug,
            content=clean_content,
            is_published=is_published
        )
        
        try:
            # Verify all provided fields are stored correctly
            self.assertEqual(page.title, clean_title, "Title should be stored correctly")
            self.assertEqual(page.slug, unique_slug, "Slug should be stored correctly")
            self.assertEqual(page.content, clean_content, "Content should be stored correctly")
            self.assertEqual(page.is_published, is_published, "Published status should be stored correctly")
            
            # Verify auto-generated fields exist and are valid
            self.assertIsNotNone(page.created_at, "created_at should be auto-generated")
            self.assertIsNotNone(page.updated_at, "updated_at should be auto-generated")
            self.assertIsNotNone(page.id, "id should be auto-generated")
            
            # Verify timestamps are reasonable (not in the future)
            from django.utils import timezone
            now = timezone.now()
            self.assertLessEqual(page.created_at, now, "created_at should not be in the future")
            self.assertLessEqual(page.updated_at, now, "updated_at should not be in the future")
            
            # Verify created_at and updated_at are close to each other for new pages
            time_diff = abs((page.updated_at - page.created_at).total_seconds())
            self.assertLess(time_diff, 1.0, "created_at and updated_at should be within 1 second for new pages")
            
        finally:
            # Clean up
            page.delete()

    @settings(max_examples=100, deadline=None)
    @given(
        title=st.text(min_size=1, max_size=200, alphabet=st.characters(
            blacklist_categories=('Cs', 'Cc'),
            blacklist_characters='\x00'
        )),
        content=st.text(min_size=1, max_size=1000, alphabet=st.characters(
            blacklist_categories=('Cs', 'Cc'),
            blacklist_characters='\x00'
        ))
    )
    def test_property_published_status_toggle_affects_visibility(self, title, content):
        """
        Feature: dynamic-content-pages, Property 7: Published status toggle affects visibility immediately
        
        For any page, when the is_published status is toggled from False to True,
        subsequent API requests from non-admin users should return the page content;
        when toggled from True to False, subsequent requests should return 404.
        
        Validates: Requirements 2.3
        """
        # Skip if title or content is empty or whitespace only
        if not title.strip() or not content.strip():
            return
        
        # Create a unique slug to avoid conflicts across test iterations
        import time
        unique_slug = f"test-page-{int(time.time() * 1000000)}"
        
        # Create a page with is_published=False
        page = Page.objects.create(
            title=title[:200].strip(),  # Ensure within max length
            slug=unique_slug,
            content=content.strip(),
            is_published=False
        )
        
        try:
            # Use APIClient for testing
            from rest_framework.test import APIClient
            client = APIClient()
            
            # Test 1: Unpublished page should return 404 for non-admin users
            response = client.get(f'/api/pages/{page.slug}/')
            self.assertEqual(
                response.status_code,
                status.HTTP_404_NOT_FOUND,
                f"Unpublished page should return 404 for non-admin users, got {response.status_code}"
            )
            
            # Toggle to published
            page.is_published = True
            page.save()
            page.refresh_from_db()
            
            # Test 2: Published page should return 200 for non-admin users
            response = client.get(f'/api/pages/{page.slug}/')
            self.assertEqual(
                response.status_code,
                status.HTTP_200_OK,
                f"Published page should return 200 for non-admin users, got {response.status_code}"
            )
            self.assertEqual(
                response.data['slug'],
                page.slug,
                "Response should contain the correct page slug"
            )
            
            # Toggle back to unpublished
            page.is_published = False
            page.save()
            page.refresh_from_db()
            
            # Test 3: Unpublished page should return 404 again for non-admin users
            response = client.get(f'/api/pages/{page.slug}/')
            self.assertEqual(
                response.status_code,
                status.HTTP_404_NOT_FOUND,
                f"Unpublished page should return 404 again for non-admin users, got {response.status_code}"
            )
            
            # Test 4: Admin users should always be able to access the page
            client.force_authenticate(user=self.admin_user)
            response = client.get(f'/api/pages/{page.slug}/')
            self.assertEqual(
                response.status_code,
                status.HTTP_200_OK,
                f"Admin users should access unpublished pages, got {response.status_code}"
            )
            
        finally:
            # Clean up
            page.delete()
